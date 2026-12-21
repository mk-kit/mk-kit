import { isPlatformBrowser } from '@angular/common';
import { ElementRef, PLATFORM_ID, type Signal, effect, inject } from '@angular/core';
import { GlassTuning } from './glass-tuning';

/** Quarter speed: whatever runs inside the element, started by CSS or by script. */
export function followQuarterSpeed(root: Signal<ElementRef<HTMLElement>>): void {
  const tuning = inject(GlassTuning);
  const isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  effect((onCleanup) => {
    if (!isBrowser || !tuning.slow()) return;
    const el = root().nativeElement;
    let frame = 0;
    const slowDown = () => {
      for (const animation of el.getAnimations({ subtree: true })) {
        if (animation.timeline === document.timeline && animation.playbackRate === 1) {
          animation.playbackRate = 0.25;
        }
      }
      frame = requestAnimationFrame(slowDown);
    };
    slowDown();
    onCleanup(() => cancelAnimationFrame(frame));
  });
}
