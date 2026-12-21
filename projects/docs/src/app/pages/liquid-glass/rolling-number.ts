import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Digits that roll to their new value like a counter. Screen readers get plain text. */
@Component({
  selector: 'docs-rolling-number',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="plain">{{ value() }}</span>
    <span class="wheels" aria-hidden="true">
      @for (sign of signs(); track $index) {
        @if (sign.digit === null) {
          <span>{{ sign.char }}</span>
        } @else {
          <span class="wheel"><span class="strip" [style.translate]="'0 ' + -sign.digit + 'em'">0123456789</span></span>
        }
      }
    </span>
  `,
  styles: `
    :host {
      position: relative;
      display: inline-block;
      font-variant-numeric: tabular-nums;
    }
    .plain {
      position: absolute;
      inset: 0;
      overflow: hidden;
      opacity: 0;
    }
    .wheels {
      display: inline-flex;
      line-height: 1;
    }
    .wheel {
      width: 1ch;
      height: 1em;
      overflow: clip;
    }
    /* one digit per line */
    .strip {
      display: block;
      width: 1ch;
      white-space: normal;
      word-break: break-all;
      transition: translate var(--mk-duration-slow) var(--mk-glass-spring, ease-out);
    }
    @media (prefers-reduced-motion: reduce) {
      .strip {
        transition: none;
      }
    }
  `,
})
export class RollingNumber {
  readonly value = input.required<string>();
  protected readonly signs = computed(() =>
    Array.from(this.value(), (char) => ({ char, digit: /\d/.test(char) ? Number(char) : null })),
  );
}
