import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MkButton } from '@mk-kit/ui';

export type Sending = 'idle' | 'busy' | 'done';

/** A submit button that works for a moment, then draws its own tick. */
@Component({
  selector: 'docs-send-button',
  imports: [MkButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button mkButton fullWidth type="submit" [tone]="state() === 'done' ? 'success' : 'primary'" [loading]="state() === 'busy'">
      @if (state() === 'done') {
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path pathLength="1" d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        <span class="word">{{ done() }}</span>
      } @else {
        <ng-content />
      }
    </button>
    <span class="mk-visually-hidden" role="status">{{ state() === 'done' ? done() : '' }}</span>
  `,
  styles: `
    :host {
      display: block;
    }
    path {
      fill: none;
      stroke: currentColor;
      stroke-width: 2.5;
      stroke-linecap: round;
      stroke-linejoin: round;
      stroke-dasharray: 1;
      animation: tick 0.45s 0.1s var(--mk-ease-standard) backwards;
    }
    @keyframes tick {
      from {
        stroke-dashoffset: 1;
      }
    }
    .word {
      animation: word var(--mk-duration-slow) var(--mk-glass-spring, ease-out);
    }
    @keyframes word {
      from {
        opacity: 0;
        translate: 0 0.6em;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      path,
      .word {
        animation: none;
      }
    }
  `,
})
export class SendButton {
  readonly state = input<Sending>('idle');
  readonly done = input('Sent');
}
