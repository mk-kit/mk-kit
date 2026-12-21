import { isPlatformBrowser } from '@angular/common';
import { ElementRef, PLATFORM_ID, type Signal, effect, inject } from '@angular/core';
import { Look } from './look';

/** Quarter speed: whatever runs inside the element, started by CSS or by script. */
export function followQuarterSpeed(root: Signal<ElementRef<HTMLElement>>): void {
  const look = inject(Look);
  const isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  effect((onCleanup) => {
    if (!isBrowser || !look.slow()) return;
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
