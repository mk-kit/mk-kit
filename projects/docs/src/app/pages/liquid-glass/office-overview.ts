import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, inject, signal } from '@angular/core';
import {
  MkAlert,
  MkAvatar,
  MkButton,
  MkButtonToggle,
  MkButtonToggleGroup,
  MkDonutChart,
  MkFormField,
  MkHeatmap,
  MkIcon,
  MkLineChart,
  MkNumberInput,
  MkProgressBar,
  MkProgressRing,
  MkSelect,
  MkSkeleton,
  MkSparkline,
  MkTimeline,
  MkTimelineItem,
  MkTooltip,
  MkCard,
  mkExportCsv,
} from '@mk-kit/ui';
import { CREW, HOURS, RUSH, TONIGHT, WEEKDAYS } from './box-office-data';
import { BoxOffice, type Range, count, euro } from './box-office-store';
import { DocsPoster, POSTERS } from './posters';
import { RollingNumber } from './rolling-number';
import { DocsPane } from './look';

@Component({
  selector: 'docs-office-overview',
  imports: [
    DocsPane,
    DocsPoster,
    MkAlert,
    MkAvatar,
      MkButton,
    MkButtonToggle,
    MkButtonToggleGroup,
    MkDonutChart,
    MkFormField,
    MkHeatmap,
    MkIcon,
    MkLineChart,
    MkNumberInput,
    MkProgressBar,
    MkProgressRing,
    MkSelect,
    MkSkeleton,
    MkSparkline,
    MkTimeline,
    MkTimelineItem,
    MkTooltip,
    RollingNumber,
    MkCard,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div docsPane class="head">
      <mk-button-toggle-group aria-label="Period" [value]="office.range()" (valueChange)="pick($event)">
        <mk-button-toggle [value]="7">7 days</mk-button-toggle>
        <mk-button-toggle [value]="30">30 days</mk-button-toggle>
        <mk-button-toggle [value]="90">90 days</mk-button-toggle>
      </mk-button-toggle-group>
      <div class="head__tools">
        <button mkButton iconOnly variant="soft" tone="neutral" aria-label="Load new sales" mkTooltip="Load new sales" [loading]="office.loading()" (click)="refresh()">
          <mk-icon name="refresh" size="sm" />
        </button>
        <button mkButton iconOnly variant="soft" tone="neutral" aria-label="Download the report" mkTooltip="Download the report" (click)="download()">
          <mk-icon name="download" size="sm" />
        </button>
        <button mkButton (click)="office.show('Orders')"><mk-icon name="ticket" size="sm" /> All orders</button>
      </div>
    </div>

    @if (warned()) {
      <mk-alert tone="warning" title="Tram 9 is almost sold out" dismissible (dismissed)="warned.set(false)">
        <mk-icon mkAlertIcon name="ticket" size="sm" />
        6 of 120 seats are left for tonight at 18:00.
      </mk-alert>
    }

    <div class="grid">
      @for (tile of office.tiles(); track tile.label) {
        <mk-card role="region" docsPane class="card card--third card--in" [style.--i]="$index" [attr.aria-label]="tile.label">
          <div class="tile">
          <p class="quiet">{{ tile.label }}</p>
          <docs-rolling-number class="tile__value" [value]="tile.value" />
          <div class="tile__foot">
            <span class="tile__change" [class.tile__change--down]="!tile.up" mkTooltip="Compared with the period before">
              <mk-icon [name]="tile.up ? 'trending-up' : 'trending-down'" size="sm" />
              <span class="mk-visually-hidden">{{ tile.up ? 'Up' : 'Down' }}</span>
              {{ tile.change }}
            </span>
            <mk-sparkline class="tile__trend" type="area" [data]="tile.trend" [width]="96" [height]="32" />
          </div>
          </div>
        </mk-card>
      }

      <mk-card role="region" aria-label="Tickets per day" docsPane class="card card--two-thirds card--in" style="--i: 3">
        <h3 class="title">Tickets per day</h3>
        @if (office.loading()) {
          <mk-skeleton shape="rect" height="236px" />
        } @else {
          @for (range of [office.range()]; track range) {
            <mk-line-chart
              class="sweep"
              area
              label="Tickets sold per day, music and film"
              [categories]="office.chart().categories"
              [series]="office.chart().series"
              [height]="210"
            />
          }
        }
      </mk-card>

      <mk-card role="region" aria-label="Tonight" docsPane class="card card--third card--in" style="--i: 4">
        <h3 class="title">Tonight</h3>
        <ul class="shows">
          @for (show of tonight; track show.posterId) {
            <li class="show">
              <mk-progress-ring
                showLabel
                [size]="52"
                [thickness]="5"
                [value]="show.sold"
                [max]="show.seats"
                [tone]="show.sold / show.seats > 0.9 ? 'warning' : 'primary'"
                [label]="show.poster.title + ', seats sold'"
              />
              <div>
                <p class="show__name">{{ show.poster.title }}</p>
                <p class="quiet">{{ show.time }}, {{ show.room }}</p>
              </div>
            </li>
          }
        </ul>
        <div class="crew">
          @for (name of crew; track name) {
            <mk-avatar size="sm" [name]="name" [mkTooltip]="name" />
          }
          <span class="quiet">on shift</span>
        </div>
      </mk-card>

      <mk-card role="region" aria-label="Sell at the door" docsPane class="card card--third card--in" style="--i: 5">
        <h3 class="title">Sell at the door</h3>
        <div class="sell">
          <mk-form-field label="Event">
            <mk-select [options]="events" [(value)]="event" />
          </mk-form-field>
          <mk-form-field label="Seats">
            <mk-number-input [min]="1" [max]="8" [(value)]="seats" />
          </mk-form-field>
          <button mkButton [disabled]="!seats()" (click)="sell()">
            <mk-icon name="ticket" size="sm" /> Sell for <docs-rolling-number [value]="euro(office.price(event(), seats() ?? 0))" />
          </button>
        </div>
      </mk-card>

      <mk-card role="region" aria-label="Best sellers" docsPane class="card card--third card--in" style="--i: 6">
        <h3 class="title">Best sellers</h3>
        <ol class="best">
          @for (row of office.best(); track row.poster.id) {
            <li class="best__row" data-best>
              <docs-poster class="thumb" [art]="row.poster.id" />
              <div class="best__body">
                <div class="best__line">
                  <span>{{ row.poster.title }}</span>
                  <docs-rolling-number [value]="euro(row.revenue)" />
                </div>
                <div aria-hidden="true"><mk-progress-bar size="sm" [value]="row.part" /></div>
              </div>
            </li>
          }
        </ol>
      </mk-card>

      <mk-card role="region" aria-label="Today" docsPane class="card card--third card--in" style="--i: 7">
        <h3 class="title">Today</h3>
        <mk-timeline>
          <mk-timeline-item tone="success" heading="Doors open for Tram 9" time="17:30" />
          <mk-timeline-item tone="warning" heading="Group order not paid" time="16:10" />
          <mk-timeline-item tone="primary" heading="Low Tide goes on sale" time="12:00" />
          <mk-timeline-item tone="neutral" heading="Till counted" time="09:15" />
        </mk-timeline>
      </mk-card>

      <mk-card role="region" aria-label="Ticket types" docsPane class="card card--third card--in" style="--i: 8">
        <h3 class="title">Ticket types</h3>
        @if (office.loading()) {
          <mk-skeleton shape="rect" height="236px" />
        } @else {
          <mk-donut-chart
            label="Tickets sold by type"
            centerSublabel="tickets"
            [slices]="office.types()"
            [centerLabel]="count(office.sales().tickets)"
            [size]="180"
            [thickness]="26"
          />
        }
      </mk-card>

      <mk-card role="region" aria-label="When people buy" docsPane class="card card--two-thirds card--in" style="--i: 9">
        <h3 class="title">When people buy</h3>
        <mk-heatmap label="Tickets sold by weekday and hour" accent="var(--film)" [xLabels]="hours" [yLabels]="weekdays" [data]="rush" />
      </mk-card>
    </div>
    <p class="mk-visually-hidden" role="status">{{ office.loading() ? 'Loading new sales' : '' }}</p>
  `,
  styleUrl: './office-view.css',
  styles: `
    .tile {
      display: grid;
      gap: var(--mk-space-2);
    }
    .tile__value {
      justify-self: start;
      color: var(--mk-text);
      font-size: var(--mk-font-size-3xl);
      font-weight: var(--mk-font-weight-bold);
      letter-spacing: var(--mk-letter-spacing-tight);
    }
    .tile__foot {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: var(--mk-space-3);
    }
    .tile__change {
      display: inline-flex;
      align-items: center;
      gap: var(--mk-space-1);
      color: var(--mk-success-subtle-text);
      font-size: var(--mk-font-size-sm);
      font-weight: var(--mk-font-weight-semibold);
      font-variant-numeric: tabular-nums;
    }
    .tile__change--down {
      color: var(--mk-danger-text);
    }
    .tile__trend {
      flex: 0 1 6rem;
      min-width: 0;
    }
    .sweep {
      animation: sweep 0.9s var(--mk-ease-emphasized) backwards;
    }
    @keyframes sweep {
      from {
        clip-path: inset(-1rem 100% -1rem -1rem);
      }
      to {
        clip-path: inset(-1rem -1rem -1rem -1rem);
      }
    }
    .sell {
      display: grid;
      gap: var(--mk-space-4);
    }
    .shows,
    .best {
      display: grid;
      gap: var(--mk-space-4);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .show {
      display: flex;
      align-items: center;
      gap: var(--mk-space-3);
    }
    .show__name {
      margin: 0;
      color: var(--mk-text);
      font-weight: var(--mk-font-weight-medium);
      line-height: 1.3;
    }
    .crew {
      display: flex;
      align-items: center;
      gap: var(--mk-space-2);
      margin-top: var(--mk-space-5);
    }
    .best__row {
      display: flex;
      align-items: center;
      gap: var(--mk-space-3);
    }
    .best__body {
      display: grid;
      flex: 1;
      gap: var(--mk-space-2);
      min-width: 0;
    }
    .best__line {
      display: flex;
      align-items: center;
      justify-content: space-between;
      color: var(--mk-text);
      font-size: var(--mk-font-size-sm);
    }
    @media (prefers-reduced-motion: reduce) {
      .sweep {
        animation: none;
      }
    }
  `,
})
export class OfficeOverview {
  protected readonly office = inject(BoxOffice);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  protected readonly tonight = TONIGHT;
  protected readonly crew = CREW;
  protected readonly hours = HOURS.map((h) => `${h}:00`);
  protected readonly weekdays = WEEKDAYS;
  protected readonly rush = RUSH;
  protected readonly warned = signal(true);
  protected readonly events = POSTERS.map((p) => ({ label: p.title, value: p.id }));
  protected readonly event = signal<unknown>('echo');
  protected readonly seats = signal<number | null>(2);
  protected readonly euro = euro;
  protected readonly count = count;

  protected pick(value: unknown): void {
    if (value === 7 || value === 30 || value === 90) this.glide(() => this.office.range.set(value as Range));
  }

  protected refresh(): void {
    void this.office.refresh();
  }

  protected sell(): void {
    const seats = this.seats();
    if (seats) this.glide(() => this.office.sell(this.event(), seats));
  }

  protected download(): void {
    const { categories, series } = this.office.chart();
    mkExportCsv(
      categories.map((day, i) => ({ day, music: series[0].data[i], film: series[1].data[i] })),
      [{ key: 'day' }, { key: 'music' }, { key: 'film' }],
      { filename: 'tickets-per-day.csv' },
    );
  }

  /** Best sellers that change places slide past each other. */
  private glide(change: () => void): void {
    const rows = () => Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('[data-best]'));
    const before = new Map(rows().map((el) => [el, el.getBoundingClientRect().top]));
    const list = rows()[0]?.parentElement?.getBoundingClientRect().top ?? 0;
    change();
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    afterNextRender(
      () => {
        const style = getComputedStyle(this.host.nativeElement);
        const easing = style.getPropertyValue('--mk-glass-flow').trim() || 'ease-out';
        const duration = parseFloat(style.getPropertyValue('--mk-glass-flow-trail')) || 600;
        const now = rows();
        const moved = (now[0]?.parentElement?.getBoundingClientRect().top ?? 0) - list;
        for (const el of now) {
          const from = before.get(el);
          if (from === undefined) {
            el.animate([{ opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1 }], { duration, easing });
            continue;
          }
          const by = from + moved - el.getBoundingClientRect().top;
          if (Math.abs(by) < 1) continue;
          el.animate([{ transform: `translateY(${by}px)` }, { transform: 'none' }], { duration, easing });
        }
      },
      { injector: this.injector },
    );
  }
}
