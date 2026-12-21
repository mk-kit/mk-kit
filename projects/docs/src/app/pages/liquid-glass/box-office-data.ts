import type { MkCalendarEvent } from '@mk-kit/ui';
import { POSTERS, type Poster } from './posters';

/** Everything here is invented. The dates are fixed, so the page renders the same everywhere. */
export const TODAY = new Date(2026, 11, 21);
export const DAYS = 180;

export type OrderStatus = 'Paid' | 'Pending' | 'Refunded';

export interface Order {
  readonly id: string;
  readonly guest: string;
  readonly email: string;
  readonly posterId: string;
  readonly event: string;
  readonly seats: number;
  readonly total: number;
  readonly date: Date;
  readonly status: OrderStatus;
}

export const PRICE: Record<Poster['kind'], number> = { Music: 28, Film: 14 };

/** A small repeatable random source (mulberry32). */
function dice(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const dayBack = (days: number): Date =>
  new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() - days);

/** Weekends sell better. Sunday first, like `Date.getDay()`. */
const WEEK = [1.25, 0.6, 0.7, 0.8, 1, 1.5, 1.75];

/** Tickets sold per event and day; the last entry is today. */
export const SALES: ReadonlyMap<string, readonly number[]> = new Map(
  POSTERS.map((poster, i) => {
    const roll = dice(40 + i * 7);
    const size = 10 + ((i * 5) % 8);
    const trend = [1.5, 0.9, 0.1, 1.3, 0.5, 0.3, 0.9, 1.2][i];
    return [
      poster.id,
      Array.from({ length: DAYS }, (_, day) => {
        const wave = 1 + 0.35 * Math.sin(day / 9 + i * 1.7);
        const growth = 1 + trend * (day / DAYS - 0.5);
        const weekday = WEEK[dayBack(DAYS - 1 - day).getDay()];
        return Math.round(size * wave * growth * weekday * (0.8 + roll() * 0.4));
      }),
    ];
  }),
);

const GUESTS = [
  'Ada Lindqvist', 'Tomás Rivera', 'Nora Whitfield', 'Kofi Mensah', 'Iga Zawada', 'Yuki Tanabe',
  'Lars Holm', 'Priya Nair', 'Elio Conti', 'Maren Vogt', 'Samir Haddad', 'Chloe Martel',
  'Jonas Brandt', 'Wanda Kruk', 'Femi Adeyemi', 'Rosa Pinto',
];

const slug = (name: string): string =>
  name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '.');

const roll = dice(2026);
export const ORDERS: readonly Order[] = Array.from({ length: 64 }, (_, i) => {
  const poster = POSTERS[Math.floor(roll() * POSTERS.length)];
  const guest = GUESTS[Math.floor(roll() * GUESTS.length)];
  const seats = 1 + Math.floor(roll() * 5);
  const chance = roll();
  return {
    id: `BO-${2164 - i}`,
    guest,
    email: `${slug(guest)}@example.com`,
    posterId: poster.id,
    event: poster.title,
    seats,
    total: seats * PRICE[poster.kind],
    date: dayBack(Math.floor(i / 3)),
    status: chance < 0.74 ? 'Paid' : chance < 0.9 ? 'Pending' : 'Refunded',
  };
});

export const HOURS = ['10', '12', '14', '16', '18', '20', '22'];
export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
/** Tickets sold per weekday and two-hour slot, an average week. */
export const RUSH: readonly (readonly number[])[] = WEEKDAYS.map((_, day) => {
  const share = [0.05, 0.13, 0.1, 0.15, 0.27, 0.22, 0.08];
  return share.map((s, hour) => Math.round(160 * s * WEEK[(day + 1) % 7] * (0.85 + dice(day * 10 + hour)() * 0.3)));
});

export const TICKET_TYPES = [
  { name: 'Full price', share: 0.52 },
  { name: 'Reduced', share: 0.24 },
  { name: 'Members', share: 0.15 },
  { name: 'Groups', share: 0.09 },
];

export const TONIGHT = [
  { posterId: 'tram', room: 'Room 2', time: '18:00', sold: 114, seats: 120 },
  { posterId: 'echo', room: 'Main hall', time: '19:30', sold: 226, seats: 320 },
  { posterId: 'moth', room: 'Room 1', time: '20:15', sold: 41, seats: 90 },
].map((show) => ({ ...show, poster: POSTERS.find((p) => p.id === show.posterId)! }));

export const CREW = ['Iga Zawada', 'Lars Holm', 'Priya Nair'];

export const SCREENINGS: readonly MkCalendarEvent[] = Array.from({ length: 26 }, (_, i) => {
  const poster = POSTERS[(i * 3) % POSTERS.length];
  const day = 1 + Math.floor(i * 1.18);
  const hour = [18, 20, 19][i % 3];
  const start = new Date(2026, 11, day, hour, i % 2 ? 30 : 0);
  return {
    id: i,
    title: poster.title,
    date: start,
    start,
    end: new Date(start.getTime() + 105 * 60_000),
    color: poster.kind === 'Music' ? 'var(--music-ink)' : 'var(--film-ink)',
  };
});
