import {
  DOCUMENT,
  DestroyRef,
  PLATFORM_ID,
  inject,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
  type EnvironmentProviders,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

/** Controls whose rim the `glass` preset lights up. */
const LIT = '.mk-button, .mk-chip--selectable';

/**
 * Pointer light for the `glass` preset: the rim of a button or a selectable
 * chip brightens on the side the pointer is on. Purely decorative; without it
 * the light rests at the top edge.
 *
 * One passive `pointermove` listener on the document, at most one style write
 * per frame, and nothing at all while another preset (or none) is active, for
 * touch, or for people who prefer reduced motion. It writes `--mk-glass-x` and
 * `--mk-glass-y` (px, from the control's top-left corner) on the control under
 * the pointer. A press writes the same two properties at once, for touch too:
 * with `data-mk-press="ink"` next to the preset, a button fills from the point
 * that was pressed.
 *
 * ```ts
 * bootstrapApplication(App, { providers: [provideMkGlassLight()] });
 * ```
 */
export function provideMkGlassLight(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideEnvironmentInitializer(() => {
      if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
      const document = inject(DOCUMENT);
      const view = document.defaultView;
      if (!view) return;

      const still = view.matchMedia?.('(prefers-reduced-motion: reduce)');
      let frame = 0;
      let last: PointerEvent | null = null;

      const paint = () => {
        frame = 0;
        const target = last?.target;
        if (!last || !(target instanceof view.Element)) return;
        const control = target.closest<HTMLElement>(LIT);
        if (!control?.closest('[data-mk-preset="glass"]')) return;
        const rect = control.getBoundingClientRect();
        control.style.setProperty('--mk-glass-x', `${Math.round(last.clientX - rect.left)}px`);
        control.style.setProperty('--mk-glass-y', `${Math.round(last.clientY - rect.top)}px`);
      };
      const onMove = (event: PointerEvent) => {
        if (event.pointerType === 'touch' || still?.matches) return;
        last = event;
        frame ||= view.requestAnimationFrame(paint);
      };
      // A press, a finger's included, is written at once: `data-mk-press="ink"`
      // fills the button from that point.
      const onDown = (event: PointerEvent) => {
        last = event;
        paint();
      };

      document.addEventListener('pointermove', onMove, { passive: true });
      document.addEventListener('pointerdown', onDown, { passive: true });
      inject(DestroyRef).onDestroy(() => {
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerdown', onDown);
        view.cancelAnimationFrame(frame);
      });
    }),
  ]);
}
