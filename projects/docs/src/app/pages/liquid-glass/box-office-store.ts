import { Injectable, computed, inject, signal } from '@angular/core';
import { MkDialogService, type MkNotification, MkToastService } from '@mk-kit/ui';
import { DAYS, ORDERS, type Order, type OrderStatus, PRICE, SALES, TICKET_TYPES, dayBack } from './box-office-data';
import { POSTERS } from './posters';

export type View = 'Overview' | 'Orders' | 'Calendar' | 'Settings';
export type Range = 7 | 30 | 90;

const sum = (values: readonly number[]): number => values.reduce((a, b) => a + b, 0);
const money = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
export const euro = (value: number): string => `€${money.format(value)}`;
export const count = (value: number): string => money.format(value);
export const shortDay = (date: Date): string =>
  date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/** The state the four views share. Every figure is added up from the same daily sales. */
@Injectable()
export class BoxOffice {
  private readonly toast = inject(MkToastService);
  private readonly dialog = inject(MkDialogService);

  readonly view = signal<View>('Overview');
  readonly range = signal<Range>(30);
  readonly orders = signal<readonly Order[]>(ORDERS);
  readonly opened = signal<Order | null>(null);
  readonly loading = signal(false);
  readonly pending = computed(() => this.orders().filter((o) => o.status === 'Pending').length);
  readonly notifications = signal<MkNotification[]>([
    { id: 1, title: 'Tram 9 is almost sold out', body: '6 seats left for tonight at 18:00.', time: '5 min ago' },
    { id: 2, title: 'Payment is waiting', body: 'A group order for Echo Room is not paid yet.', time: '1 h ago' },
    { id: 3, title: 'Weekly report is ready', body: 'Music sold more than film again.', time: 'Yesterday', read: true },
  ]);

  private soldHere = 0;
  /** Tickets sold since the page was opened: what "Refresh" brings in. */
  private readonly fresh = signal<Readonly<Record<string, number>>>({});

  private sold(posterId: string, from: number, to: number): number[] {
    const days = SALES.get(posterId)!.slice(DAYS - from, DAYS - to);
    if (to === 0) days[days.length - 1] += this.fresh()[posterId] ?? 0;
    return days;
  }

  readonly sales = computed(() => {
    const range = this.range();
    const events = POSTERS.map((poster) => {
      const days = this.sold(poster.id, range, 0);
      const tickets = sum(days);
      const before = sum(this.sold(poster.id, range * 2, range));
      return { poster, days, tickets, before, revenue: tickets * PRICE[poster.kind] };
    });
    const daily = (kind: 'Music' | 'Film') =>
      Array.from({ length: range }, (_, day) =>
        sum(events.filter((e) => e.poster.kind === kind).map((e) => e.days[day])),
      );
    const [music, film] = [daily('Music'), daily('Film')];
    const tickets = sum(music) + sum(film);
    const revenue = sum(events.map((e) => e.revenue));
    const ticketsBefore = sum(events.map((e) => e.before));
    const revenueBefore = sum(events.map((e) => e.before * PRICE[e.poster.kind]));
    return { range, events, music, film, tickets, revenue, ticketsBefore, revenueBefore };
  });

  readonly tiles = computed(() => {
    const s = this.sales();
    const perDay = s.music.map((m, i) => m + s.film[i]);
    const revenue = s.music.map((m, i) => m * PRICE.Music + s.film[i] * PRICE.Film);
    const tile = (label: string, value: string, now: number, before: number, trend: number[]) => {
      const change = (now / before - 1) * 100;
      return { label, value, trend, up: change >= 0, change: `${Math.abs(change).toFixed(1)}%` };
    };
    return [
      tile('Revenue', euro(s.revenue), s.revenue, s.revenueBefore, revenue),
      tile('Tickets sold', count(s.tickets), s.tickets, s.ticketsBefore, perDay),
      tile(
        'Average ticket',
        `€${(s.revenue / s.tickets).toFixed(2)}`,
        s.revenue / s.tickets,
        s.revenueBefore / s.ticketsBefore,
        revenue.map((r, i) => r / Math.max(perDay[i], 1)),
      ),
    ];
  });

  readonly chart = computed(() => {
    const { music, film, range } = this.sales();
    return {
      categories: Array.from({ length: range }, (_, i) => shortDay(dayBack(range - 1 - i))),
      series: [
        { name: 'Music', data: music, color: 'var(--music)' },
        { name: 'Film', data: film, color: 'var(--film)' },
      ],
    };
  });

  readonly types = computed(() => {
    const total = this.sales().tickets;
    const rest = TICKET_TYPES.slice(1).map((t) => ({ name: t.name, value: Math.round(total * t.share) }));
    return [{ name: TICKET_TYPES[0].name, value: total - sum(rest.map((t) => t.value)) }, ...rest];
  });

  readonly best = computed(() => {
    const top = [...this.sales().events].sort((a, b) => b.revenue - a.revenue).slice(0, 5);
    return top.map((e) => ({ ...e, part: (e.revenue / top[0].revenue) * 100 }));
  });

  async refresh(): Promise<void> {
    if (this.loading()) return;
    this.loading.set(true);
    await new Promise((done) => setTimeout(done, 1100));
    this.fresh.update((old) => {
      const next = { ...old };
      for (const { id } of POSTERS) next[id] = (next[id] ?? 0) + 2 + Math.floor(Math.random() * 9);
      return next;
    });
    this.loading.set(false);
  }

  async refund(orders: readonly Order[]): Promise<boolean> {
    const ids = new Set(orders.filter((o) => o.status !== 'Refunded').map((o) => o.id));
    if (!ids.size) {
      this.toast.info('These orders are refunded already.');
      return false;
    }
    const back = sum(orders.filter((o) => ids.has(o.id)).map((o) => o.total));
    const what = ids.size === 1 ? `order ${[...ids][0]}` : `${ids.size} orders`;
    const sure = await this.dialog.confirm({
      title: `Refund ${what}?`,
      message: `${euro(back)} goes back to the guests and the seats are free again.`,
      confirmText: 'Refund',
      tone: 'danger',
    });
    if (!sure) return false;
    const was = new Map(this.orders().map((o) => [o.id, o.status]));
    const mark = (status: (id: string) => OrderStatus) =>
      this.replace(this.orders().map((o) => (ids.has(o.id) ? { ...o, status: status(o.id) } : o)));
    mark(() => 'Refunded');
    this.toast.success(`Refunded ${what}, ${euro(back)}.`, {
      action: { label: 'Undo', handler: () => mark((id) => was.get(id)!) },
    });
    return true;
  }

  price(posterId: unknown, seats: number): number {
    const poster = POSTERS.find((p) => p.id === posterId);
    return poster ? PRICE[poster.kind] * seats : 0;
  }

  /** A sale at the door: every figure of today moves with it. */
  sell(posterId: unknown, seats: number): void {
    const poster = POSTERS.find((p) => p.id === posterId);
    if (!poster) return;
    const add = (by: number) =>
      this.fresh.update((old) => ({ ...old, [poster.id]: (old[poster.id] ?? 0) + by }));
    const id = `BO-${2165 + this.soldHere++}`;
    add(seats);
    this.orders.update((all) => [
      {
        id,
        guest: 'Guest at the door',
        email: 'none',
        posterId: poster.id,
        event: poster.title,
        seats,
        total: PRICE[poster.kind] * seats,
        date: dayBack(0),
        status: 'Paid',
      },
      ...all,
    ]);
    this.toast.success(`Sold ${seats} × ${poster.title}.`, {
      action: {
        label: 'Undo',
        handler: () => {
          add(-seats);
          this.orders.update((all) => all.filter((o) => o.id !== id));
        },
      },
    });
  }

  show(view: View): void {
    this.view.set(view);
  }

  send(orders: readonly Order[]): void {
    this.toast.success(
      orders.length === 1 ? `Tickets sent to ${orders[0].guest}.` : `Tickets sent for ${orders.length} orders.`,
    );
  }

  say(message: string): void {
    this.toast.info(message);
  }

  private replace(orders: readonly Order[]): void {
    this.orders.set(orders);
    const opened = this.opened();
    if (opened) this.opened.set(orders.find((o) => o.id === opened.id) ?? null);
  }
}
