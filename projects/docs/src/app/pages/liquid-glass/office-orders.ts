import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal, signal } from '@angular/core';
import {
  MkAvatar,
  MkButton,
  MkChip,
  MkDateRangePicker,
  type MkDateRange,
  MkEmptyState,
  MkIcon,
  MkInput,
  MkMenu,
  MkMenuItem,
  MkMenuTrigger,
  MkPagination,
  MkSelect,
  type MkSortChange,
  MkTable,
  MkTableCell,
  type MkTableColumn,
  MkTag,
  mkExportCsv,
  MkCard,
} from '@mk-kit/ui';
import type { Order, OrderStatus } from './box-office-data';
import { BoxOffice, euro, shortDay } from './box-office-store';
import { DocsPoster, POSTERS } from './posters';
import { RollingNumber } from './rolling-number';
import { DocsPane } from './look';

const PAGE = 8;
const TONES = { Paid: 'success', Pending: 'warning', Refunded: 'neutral' } as const;

@Component({
  selector: 'docs-office-orders',
  imports: [
    DocsPane,
    DocsPoster,
    MkAvatar,
    MkButton,
    MkChip,
    MkDateRangePicker,
    MkEmptyState,
    MkIcon,
    MkInput,
    MkMenu,
    MkMenuItem,
    MkMenuTrigger,
    MkPagination,
    MkSelect,
    MkTable,
    MkTableCell,
    MkTag,
    RollingNumber,
    MkCard,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <mk-card role="region" docsPane class="card card--in" aria-label="Filters">
      <div class="filters">
      <input mkInput type="search" placeholder="Guest or order number" aria-label="Guest or order number" [value]="query()" (input)="query.set($any($event.target).value)" />
      <mk-select aria-label="Event" [options]="events" [(value)]="event" />
      <mk-date-range-picker aria-label="Order date" placeholder="Any date" clearable [firstDayOfWeek]="1" [(value)]="dates" />
      <div class="filters__chips" role="group" aria-label="Status">
        @for (s of statuses; track s) {
          <mk-chip selectable [selected]="status() === s" (selectedChange)="status.set($event ? s : null)">{{ s }}</mk-chip>
        }
      </div>
      </div>
    </mk-card>

    <mk-card role="region" docsPane class="card card--in" padding="sm" style="--i: 1" aria-label="Orders">
      @if (found().length) {
        <mk-table
          selectable
          clickableRows
          trackKey="id"
          [stackAt]="560"
          [columns]="columns"
          [data]="rows()"
          [(selected)]="selected"
          (sortChange)="sort.set($event)"
          (rowClick)="office.opened.set($event)"
        >
          <ng-template mkTableCell="guest" let-row="row">
            <span class="cell">
              <mk-avatar size="sm" aria-hidden="true" [name]="row.guest" />
              <span>{{ row.guest }}<br /><span class="quiet">{{ row.id }}</span></span>
            </span>
          </ng-template>
          <ng-template mkTableCell="event" let-row="row">
            <span class="cell"><docs-poster class="thumb" [art]="row.posterId" /> {{ row.event }}</span>
          </ng-template>
          <ng-template mkTableCell="status" let-row="row">
            <mk-tag size="sm" [tone]="tones[$any(row).status]">{{ row.status }}</mk-tag>
          </ng-template>
          <ng-template mkTableCell="menu" let-row="row">
            <button
              mkButton
              iconOnly
              size="sm"
              variant="ghost"
              tone="neutral"
              [attr.aria-label]="'Actions for ' + row.id"
              [mkMenuTriggerFor]="menu"
              (click)="$event.stopPropagation()"
              (keydown)="$event.stopPropagation()"
            >
              <mk-icon name="ellipsis" size="sm" />
            </button>
            <mk-menu #menu>
              <mk-menu-item (action)="office.opened.set(row)"><mk-icon mkMenuItemIcon name="eye" /> Open</mk-menu-item>
              <mk-menu-item (action)="office.send([row])"><mk-icon mkMenuItemIcon name="mail" /> Send tickets</mk-menu-item>
              <mk-menu-item danger [disabled]="row.status === 'Refunded'" (action)="refund([row])"><mk-icon mkMenuItemIcon name="undo" /> Refund</mk-menu-item>
            </mk-menu>
          </ng-template>
        </mk-table>
        <div class="list__foot">
          <span class="quiet" role="status">{{ found().length }} orders</span>
          <mk-pagination label="Pages of orders" [total]="found().length" [pageSize]="pageSize" [(page)]="page" />
          <button mkButton size="sm" variant="ghost" tone="neutral" (click)="download()">
            <mk-icon name="download" size="sm" /> CSV
          </button>
        </div>
      } @else {
        <mk-empty-state icon="search" title="No orders match" description="Try another name, or clear the filters.">
          <button mkEmptyStateActions mkButton variant="soft" (click)="clear()">Clear filters</button>
        </mk-empty-state>
      }
    </mk-card>

    <div class="tray">
      @if (selected().length) {
        <div docsPane="float" class="tray__bar" role="group" aria-label="Chosen orders" animate.enter="tray__bar--in" animate.leave="tray__bar--out">
          <span class="tray__text"><docs-rolling-number [value]="'' + selected().length" /> chosen</span>
          <button mkButton size="sm" (click)="sendChosen()">Send tickets</button>
          <button mkButton size="sm" variant="soft" tone="danger" (click)="refund(selected())">Refund</button>
          <button mkButton iconOnly size="sm" variant="ghost" tone="neutral" aria-label="Clear the choice" (click)="selected.set([])">
            <mk-icon name="close" size="sm" />
          </button>
        </div>
      }
    </div>
  `,
  styleUrl: './office-view.css',
  styles: `
    .filters {
      display: grid;
      grid-template-columns: 1.3fr 1fr 1.3fr;
      gap: var(--mk-space-3);
    }
    .filters__chips {
      display: flex;
      flex-wrap: wrap;
      grid-column: 1 / -1;
      gap: var(--mk-space-2);
    }
    .cell {
      display: inline-flex;
      align-items: center;
      gap: var(--mk-space-3);
      text-align: start;
    }
    .list__foot {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--mk-space-3);
      padding: var(--mk-space-4) var(--mk-space-2) var(--mk-space-1);
    }
    @container page (max-width: 40rem) {
      .filters {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class OfficeOrders {
  protected readonly office = inject(BoxOffice);
  protected readonly statuses: readonly OrderStatus[] = ['Paid', 'Pending', 'Refunded'];
  protected readonly tones: Record<string, (typeof TONES)[OrderStatus]> = TONES;
  protected readonly events = [
    { label: 'All events', value: null },
    ...POSTERS.map((p) => ({ label: p.title, value: p.id })),
  ];
  protected readonly columns: MkTableColumn<Order>[] = [
    { key: 'guest', header: 'Guest', sortable: true, stack: 'title' },
    { key: 'event', header: 'Event', sortable: true },
    { key: 'date', header: 'Date', sortable: true, format: (v) => shortDay(v as Date), compare: (a, b) => +a.date - +b.date },
    { key: 'total', header: 'Total', sortable: true, align: 'end', format: (v) => euro(v as number) },
    { key: 'status', header: 'Status', sortable: true },
    { key: 'menu', header: 'Actions', align: 'end', stack: 'footer' },
  ];
  protected readonly pageSize = PAGE;

  protected readonly query = signal('');
  protected readonly event = signal<unknown>(null);
  protected readonly status = signal<OrderStatus | null>(null);
  protected readonly dates = signal<MkDateRange>({ start: null, end: null });
  protected readonly sort = signal<MkSortChange | null>(null);
  protected readonly selected = signal<Order[]>([]);

  protected readonly found = computed(() => {
    const query = this.query().trim().toLowerCase();
    const { start, end } = this.dates();
    return this.office.orders().filter(
      (o) =>
        (!query || o.guest.toLowerCase().includes(query) || o.id.toLowerCase().includes(query)) &&
        (!this.event() || o.posterId === this.event()) &&
        (!this.status() || o.status === this.status()) &&
        (!start || o.date >= start) &&
        (!end || o.date <= end),
    );
  });
  /** The table sorts what it is given; with pages, the whole list has to be sorted first. */
  private readonly sorted = computed(() => {
    const sort = this.sort();
    if (!sort || sort.direction === 'none') return this.found();
    const by = sort.direction === 'desc' ? -1 : 1;
    const key = sort.key as keyof Order;
    return [...this.found()].sort((a, b) => {
      const [x, y] = [a[key], b[key]];
      return by * (typeof x === 'string' ? x.localeCompare(y as string) : +x - +y);
    });
  });
  /** Back to the first page when the list changes under it. */
  protected readonly page = linkedSignal({
    source: () => [this.query(), this.event(), this.status(), this.dates(), this.sort()],
    computation: () => 1,
  });
  protected readonly rows = computed(() => this.sorted().slice((this.page() - 1) * PAGE, this.page() * PAGE));

  protected async refund(orders: readonly Order[]): Promise<void> {
    if (await this.office.refund(orders)) this.selected.set([]);
  }

  protected sendChosen(): void {
    this.office.send(this.selected());
    this.selected.set([]);
  }

  protected clear(): void {
    this.query.set('');
    this.event.set(null);
    this.status.set(null);
    this.dates.set({ start: null, end: null });
  }

  protected download(): void {
    mkExportCsv(
      this.sorted().map((o) => ({ ...o, date: o.date.toLocaleDateString('sv') })),
      (['id', 'guest', 'email', 'event', 'seats', 'total', 'date', 'status'] as const).map((key) => ({ key })),
      { filename: 'orders.csv' },
    );
  }
}
