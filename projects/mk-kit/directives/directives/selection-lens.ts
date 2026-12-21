import {
  Directive,
  ElementRef,
  PLATFORM_ID,
  booleanAttribute,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { mkSelectionLens } from '@mk-kit/ui/core';

/** What counts as the chosen item of a track. */
const CHOSEN =
  '[aria-current]:not([aria-current="false"]), [aria-pressed="true"], [aria-selected="true"], [aria-checked="true"]';

/**
 * The sliding lens for your own markup: a menu of links, a segmented switch
 * made of buttons. Put it on the positioned parent of the items; the chosen
 * item is the one with `aria-current`, `aria-pressed="true"`,
 * `aria-selected="true"` or `aria-checked="true"`, so the lens follows what
 * assistive technology hears. It only measures (see `mkSelectionLens`); the
 * `glass` preset draws the lens for `.mk-segmented` and `.mk-lens-track`.
 *
 * With `mkSelectionLensHover` the lens also goes to the item under the mouse
 * or with the keyboard focus, and comes back when they leave.
 *
 * ```html
 * <nav class="mk-segmented" mkSelectionLens aria-label="Level">
 *   <a class="mk-segmented__item" routerLink="basic" ariaCurrentWhenActive="page">Basic</a>
 *   <a class="mk-segmented__item" routerLink="extended" ariaCurrentWhenActive="page">Extended</a>
 * </nav>
 * ```
 */
@Directive({
  selector: '[mkSelectionLens]',
  exportAs: 'mkSelectionLens',
})
export class MkSelectionLens {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  /** Follow the mouse and the keyboard focus too. */
  readonly hover = input(false, { alias: 'mkSelectionLensHover', transform: booleanAttribute });

  /** Bumped when the items or their ARIA state change. */
  private readonly changed = signal(0);
  private readonly over = signal<HTMLElement | null>(null);

  constructor() {
    mkSelectionLens(
      () => (this.isBrowser ? this.host : null),
      () => {
        this.changed();
        return this.child(this.over() ?? this.host.querySelector<HTMLElement>(CHOSEN));
      },
    );

    effect((onCleanup) => {
      if (!this.isBrowser || typeof MutationObserver === 'undefined') return;
      const observer = new MutationObserver(() => this.changed.update((n) => n + 1));
      observer.observe(this.host, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['aria-current', 'aria-pressed', 'aria-selected', 'aria-checked'],
      });
      onCleanup(() => observer.disconnect());
    });

    effect((onCleanup) => {
      if (!this.isBrowser || !this.hover()) return;
      const host = this.host;
      const follow = (event: Event) => {
        if (typeof PointerEvent !== 'undefined' && event instanceof PointerEvent && event.pointerType !== 'mouse') return;
        const item = (event.target as Element | null)?.closest<HTMLElement>('a, button, [role="tab"], [role="radio"]');
        if (item && host.contains(item)) this.over.set(item);
      };
      const leave = (event: Event) => {
        if (event instanceof FocusEvent && host.contains(event.relatedTarget as Node | null)) return;
        this.over.set(null);
      };
      host.addEventListener('pointerover', follow);
      host.addEventListener('focusin', follow);
      host.addEventListener('pointerleave', leave);
      host.addEventListener('focusout', leave);
      onCleanup(() => {
        host.removeEventListener('pointerover', follow);
        host.removeEventListener('focusin', follow);
        host.removeEventListener('pointerleave', leave);
        host.removeEventListener('focusout', leave);
        this.over.set(null);
      });
    });
  }

  /** The direct child of the track that holds `item`: the lens takes its box. */
  private child(item: HTMLElement | null): HTMLElement | null {
    let el = item;
    while (el && el.parentElement !== this.host) el = el.parentElement;
    return el;
  }
}
