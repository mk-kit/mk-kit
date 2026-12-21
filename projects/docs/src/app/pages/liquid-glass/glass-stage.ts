import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  PLATFORM_ID,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { MkButton, MkIcon, MkSlider, MkSwitch, MkThemeService } from '@mk-kit/ui';
import { MkSelectionLens } from '@mk-kit/ui/directives';
import { GlassTuning } from './glass-tuning';
import { DocsLens, canBend } from './lens';
import { DocsPoster, POSTERS } from './posters';
import { RollingNumber } from './rolling-number';
import { followQuarterSpeed } from './slow-motion';

const PLACES = [
  { name: 'All', icon: 'layout-grid' },
  { name: 'Music', icon: 'headphones' },
  { name: 'Film', icon: 'image' },
  { name: 'Saved', icon: 'heart' },
] as const;
export type Place = (typeof PLACES)[number]['name'];

const LOUPE = 148;

@Component({
  selector: 'docs-glass-stage',
  imports: [DocsLens, DocsPoster, MkButton, MkIcon, MkSelectionLens, MkSlider, MkSwitch, RollingNumber],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './glass-stage.html',
  styleUrl: './glass-stage.css',
})
export class GlassStage {
  protected readonly theme = inject(MkThemeService);
  protected readonly tuning = inject(GlassTuning);
  private readonly injector = inject(Injector);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  protected readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');
  private readonly wall = viewChild.required<ElementRef<HTMLElement>>('wall');
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');
  private readonly finder = viewChild.required<ElementRef<HTMLButtonElement>>('finder');

  protected readonly places = PLACES;
  protected readonly place = signal<Place>('All');
  protected readonly searching = signal(false);
  protected readonly query = signal('');
  protected readonly saved = signal<ReadonlySet<string>>(new Set(['moth', 'tide']));
  protected readonly activeId = signal('swim');
  protected readonly lit = signal(true);

  protected readonly active = computed(() => POSTERS.find((p) => p.id === this.activeId())!);
  protected readonly shown = computed(() => {
    const query = this.query().trim().toLowerCase();
    if (this.searching() && query) return POSTERS.filter((p) => p.title.toLowerCase().includes(query));
    const place = this.place();
    if (place === 'All') return POSTERS;
    if (place === 'Saved') return POSTERS.filter((p) => this.saved().has(p.id));
    return POSTERS.filter((p) => p.kind === place);
  });

  /* --- audio guide ------------------------------------------------------- */
  protected readonly playing = signal(false);
  protected readonly at = signal(0);
  protected readonly clock = computed(() => {
    const seconds = Math.floor(this.at());
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  });

  /* --- loupe ------------------------------------------------------------- */
  protected readonly canBend = this.isBrowser && canBend(window);
  protected readonly loupeOn = signal(true);
  protected readonly loupe = signal({ x: 0.33, y: 0.62 });
  protected readonly held = signal(false);
  protected readonly stretch = signal('1 1');
  private grip?: { dx: number; dy: number; x: number; y: number; t: number; vx: number; vy: number };

  constructor() {
    effect((onCleanup) => {
      if (!this.playing()) return;
      const length = this.active().length;
      const timer = setInterval(() => {
        const next = this.at() + 1;
        this.at.set(Math.min(next, length));
        if (next >= length) this.playing.set(false);
      }, 1000);
      onCleanup(() => clearInterval(timer));
    });

    // Open on the chosen poster, with a neighbour on either side.
    afterNextRender(() => {
      const wall = this.wall().nativeElement;
      if (wall.clientWidth < 700) this.loupe.set({ x: 0.3, y: 0.3 });
      const poster = wall.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (poster) wall.scrollLeft = poster.offsetLeft - (wall.clientWidth - poster.offsetWidth) / 2;
    });

    followQuarterSpeed(this.stage);
    inject(DestroyRef).onDestroy(() => this.playing.set(false));
  }

  show(place: Place): void {
    this.rearrange(() => {
      this.searching.set(false);
      this.query.set('');
      this.place.set(place);
    });
  }

  protected choose(id: string, poster: HTMLElement): void {
    if (this.activeId() !== id) {
      this.activeId.set(id);
      this.at.set(0);
      this.playing.set(false);
    }
    const wall = this.wall().nativeElement;
    wall.scrollTo({
      left: poster.offsetLeft - (wall.clientWidth - poster.offsetWidth) / 2,
      behavior: this.still() ? 'auto' : 'smooth',
    });
  }

  protected toggleSaved(): void {
    const id = this.activeId();
    this.rearrange(() =>
      this.saved.update((old) => {
        const next = new Set(old);
        if (!next.delete(id)) next.add(id);
        return next;
      }),
    );
  }

  protected toggleSearch(): void {
    if (this.searching()) {
      this.closeSearch();
      return;
    }
    this.searching.set(true);
    afterNextRender(() => this.field().nativeElement.focus(), { injector: this.injector });
  }

  protected closeSearch(): void {
    this.show(this.place());
    this.finder().nativeElement.focus();
  }

  protected search(query: string): void {
    this.rearrange(() => this.query.set(query));
  }

  /** Posters that stay glide to their new places; the ones that arrive fade in from CSS. */
  private rearrange(change: () => void): void {
    const wall = this.wall().nativeElement;
    const posters = () => Array.from(wall.querySelectorAll<HTMLElement>('[data-poster]'));
    const before = new Map(posters().map((el) => [el, el.getBoundingClientRect().left]));
    change();
    if (this.still()) return;
    afterNextRender(
      () => {
        const style = getComputedStyle(this.stage().nativeElement);
        const easing = style.getPropertyValue('--mk-glass-flow').trim() || 'ease-out';
        const duration = parseFloat(style.getPropertyValue('--mk-glass-flow-trail')) || 600;
        posters().forEach((el, i) => {
          const from = before.get(el);
          const by = from === undefined ? 0 : from - el.getBoundingClientRect().left;
          if (Math.abs(by) < 1) return;
          el.animate([{ transform: `translateX(${by}px)` }, { transform: 'none' }], {
            duration,
            easing,
            delay: i * 18,
            fill: 'backwards',
          });
        });
      },
      { injector: this.injector },
    );
  }

  private still(): boolean {
    return !this.isBrowser || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  }

  /* --- loupe: dragged, thrown, or moved with the arrow keys ---------------- */
  protected grab(event: PointerEvent): void {
    if (event.button !== 0) return;
    const lens = event.currentTarget as HTMLElement;
    lens.setPointerCapture(event.pointerId);
    const box = this.stage().nativeElement.getBoundingClientRect();
    const { x, y } = this.loupe();
    this.grip = {
      dx: event.clientX - x * box.width,
      dy: event.clientY - y * box.height,
      x: event.clientX,
      y: event.clientY,
      t: event.timeStamp,
      vx: 0,
      vy: 0,
    };
    this.held.set(true);
  }

  protected drag(event: PointerEvent): void {
    const grip = this.grip;
    if (!grip) return;
    const passed = Math.max(event.timeStamp - grip.t, 1);
    // px per ms, smoothed
    grip.vx += ((event.clientX - grip.x) / passed - grip.vx) * 0.35;
    grip.vy += ((event.clientY - grip.y) / passed - grip.vy) * 0.35;
    [grip.x, grip.y, grip.t] = [event.clientX, event.clientY, event.timeStamp];
    const box = this.stage().nativeElement.getBoundingClientRect();
    this.moveLoupe((event.clientX - grip.dx) / box.width, (event.clientY - grip.dy) / box.height);
    if (!this.still()) {
      const pull = Math.max(-0.16, Math.min(0.16, (Math.abs(grip.vx) - Math.abs(grip.vy)) * 0.1));
      this.stretch.set(`${1 + pull} ${1 - pull}`);
    }
  }

  protected drop(event: PointerEvent): void {
    const grip = this.grip;
    if (!grip) return;
    this.grip = undefined;
    this.held.set(false);
    this.stretch.set('1 1');
    // a pause before letting go is a placement, not a throw
    if (this.still() || event.timeStamp - grip.t > 80) return;
    const box = this.stage().nativeElement.getBoundingClientRect();
    const { x, y } = this.loupe();
    this.moveLoupe(x + (grip.vx * 110) / box.width, y + (grip.vy * 110) / box.height);
  }

  protected nudge(event: KeyboardEvent): void {
    const step = event.shiftKey ? 0.1 : 0.03;
    const by = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
    if (!by) return;
    event.preventDefault();
    const { x, y } = this.loupe();
    this.moveLoupe(x + by[0], y + by[1]);
  }

  private moveLoupe(x: number, y: number): void {
    const box = this.stage().nativeElement;
    const [mx, my] = [LOUPE / 2 / box.clientWidth, LOUPE / 2 / box.clientHeight];
    const clamp = (v: number, m: number) => Math.min(Math.max(v, m), 1 - m);
    this.loupe.set({ x: clamp(x, mx), y: clamp(y, my) });
  }
}
