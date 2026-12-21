import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export interface Poster {
  readonly id: string;
  readonly title: string;
  readonly kind: 'Music' | 'Film';
  readonly note: string;
  /** The wall behind it while it is chosen. */
  readonly wall: string;
  /** Length of the audio guide, seconds. */
  readonly length: number;
}

/** Invented events; the artwork below is drawn for this page. */
export const POSTERS: readonly Poster[] = [
  { id: 'brass', title: 'Brass Quartet', kind: 'Music', note: 'Four players, one bell each.', wall: '#a8321f', length: 94 },
  { id: 'swim', title: 'Night Swim', kind: 'Film', note: 'A lake, a moon, nobody else.', wall: '#24407f', length: 126 },
  { id: 'moth', title: 'Moth', kind: 'Film', note: 'It only wanted the lamp.', wall: '#7c2b52', length: 81 },
  { id: 'echo', title: 'Echo Room', kind: 'Music', note: 'Every note comes back late.', wall: '#17614c', length: 143 },
  { id: 'tram', title: 'Tram 9', kind: 'Film', note: 'The last ride of the line.', wall: '#8a5a0a', length: 112 },
  { id: 'tide', title: 'Low Tide', kind: 'Music', note: 'Slow songs for a wide beach.', wall: '#235f86', length: 158 },
  { id: 'kite', title: 'Paper Kite', kind: 'Film', note: 'One string and a lot of wind.', wall: '#a53c1c', length: 77 },
  { id: 'organ', title: 'Pipe Dream', kind: 'Music', note: 'An organ heard from inside.', wall: '#3c2f86', length: 131 },
];

/** Flat shapes and hard edges: the more there is to bend, the more glass shows. */
@Component({
  selector: 'docs-poster',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 200 280" aria-hidden="true" focusable="false">
      @switch (art()) {
        @case ('brass') {
          <rect width="200" height="280" fill="#2743c9" />
          @for (r of [150, 120, 90, 60, 30]; track r; let odd = $odd) {
            <circle cx="0" cy="210" [attr.r]="r" [attr.fill]="odd ? '#2743c9' : '#e8a91c'" />
            <circle cx="200" cy="60" [attr.r]="r * 0.62" [attr.fill]="odd ? '#2743c9' : '#e2452b'" />
          }
          <rect y="210" width="200" height="70" fill="#17141f" />
          <text x="14" y="242" fill="#eee0c8">Brass</text>
          <text x="14" y="267" fill="#e8a91c">Quartet</text>
        }
        @case ('swim') {
          <rect width="200" height="280" fill="#17141f" />
          <circle cx="132" cy="74" r="44" fill="#eee0c8" />
          @for (y of [128, 146, 164, 182, 200, 218]; track y; let i = $index) {
            <path
              [attr.d]="'M0 ' + y + 'q25 -14 50 0t50 0t50 0t50 0v10q-25 14 -50 0t-50 0t-50 0t-50 0z'"
              [attr.fill]="i % 2 ? '#2743c9' : '#8fc7e8'"
            />
          }
          <circle cx="62" cy="150" r="9" fill="#e2452b" />
          <text x="14" y="264" fill="#eee0c8">Night Swim</text>
        }
        @case ('moth') {
          <rect width="200" height="280" fill="#f08fb0" />
          <circle cx="100" cy="60" r="30" fill="#e8a91c" />
          <path d="M100 96L10 60L28 178L100 210L172 178L190 60z" fill="#17141f" />
          <path d="M94 116L30 88L42 160L94 188zM106 116L170 88L158 160L106 188z" fill="#e2452b" />
          <circle cx="60" cy="128" r="13" fill="#eee0c8" />
          <circle cx="140" cy="128" r="13" fill="#eee0c8" />
          <circle cx="60" cy="128" r="6" fill="#17141f" />
          <circle cx="140" cy="128" r="6" fill="#17141f" />
          <text x="14" y="262" fill="#17141f">Moth</text>
        }
        @case ('echo') {
          <rect width="200" height="280" fill="#eee0c8" />
          @for (r of [106, 92, 78, 64, 50, 36, 22]; track r; let i = $index) {
            <ellipse
              [attr.cx]="100 + i * 5"
              [attr.cy]="118 + i * 4"
              [attr.rx]="r * 0.88"
              [attr.ry]="r"
              [attr.fill]="i % 2 ? '#eee0c8' : '#1f7a5a'"
            />
          }
          <circle cx="133" cy="146" r="8" fill="#e2452b" />
          <text x="14" y="264" fill="#17141f">Echo Room</text>
        }
        @case ('tram') {
          <rect width="200" height="280" fill="#e8a91c" />
          <path d="M70 280L96 0h8L130 280h-12L103 0h-6L82 280z" fill="#17141f" />
          @for (y of [30, 62, 98, 138, 182, 230]; track y) {
            <rect x="40" [attr.y]="y" width="120" height="7" fill="#b3741a" />
          }
          <circle cx="100" cy="104" r="62" fill="#e2452b" />
          <path d="M100 58a30 30 0 1 0 12 57l-18 38h22l20-46a30 30 0 0 0 -36 -49zm0 18a13 13 0 1 1 0 26a13 13 0 0 1 0 -26z" fill="#eee0c8" />
          <rect y="238" width="200" height="42" fill="#17141f" />
          <text x="14" y="267" fill="#eee0c8">Tram 9</text>
        }
        @case ('tide') {
          <rect width="200" height="280" fill="#8fc7e8" />
          <circle cx="100" cy="138" r="70" fill="#e2452b" />
          <rect y="138" width="200" height="142" fill="#eee0c8" />
          @for (y of [138, 156, 176, 198]; track y; let i = $index) {
            <rect [attr.x]="i * 14" [attr.y]="y" [attr.width]="200 - i * 28" [attr.height]="10 - i" fill="#2743c9" />
          }
          <text x="14" y="262" fill="#17141f">Low Tide</text>
        }
        @case ('kite') {
          <rect width="200" height="280" fill="#1f7a5a" />
          <path d="M120 18L182 92L104 178L52 78z" fill="#eee0c8" />
          <path d="M120 18L104 178L52 78z" fill="#e2452b" />
          <path d="M120 18L182 92L112 98z" fill="#e8a91c" />
          <path d="M104 178q-44 14 -26 40t-54 34" fill="none" stroke="#eee0c8" stroke-width="4" />
          <path d="M70 196l20 4l-12 14zM60 222l22 0l-10 16z" fill="#f08fb0" />
          <text x="14" y="272" fill="#eee0c8">Paper Kite</text>
        }
        @case ('organ') {
          <rect width="200" height="280" fill="#f08fb0" />
          @for (h of [90, 130, 168, 196, 168, 130, 90]; track $index; let i = $index) {
            <rect [attr.x]="14 + i * 25" [attr.y]="212 - h" width="21" [attr.height]="h" [attr.fill]="i % 2 ? '#2743c9' : '#17141f'" />
            <path [attr.d]="'M' + (14 + i * 25) + ' 196h21l-10.5 -26z'" fill="#eee0c8" />
          }
          <rect y="212" width="200" height="68" fill="#e2452b" />
          <text x="14" y="254" fill="#17141f">Pipe Dream</text>
        }
      }
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
    }
    text {
      font: 800 25px/1 var(--mk-font-sans);
      letter-spacing: -0.03em;
    }
  `,
})
export class DocsPoster {
  readonly art = input.required<string>();
}
