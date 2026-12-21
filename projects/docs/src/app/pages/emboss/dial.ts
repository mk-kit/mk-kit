import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, model } from '@angular/core';

/** A round knob for a direction, in degrees clockwise from the top. Drag it, or use the arrow keys. */
@Component({
  selector: 'docs-dial',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'slider',
    tabindex: '0',
    'aria-valuemin': '0',
    'aria-valuemax': '359',
    '[attr.aria-label]': 'label()',
    '[attr.aria-valuenow]': 'value()',
    '[attr.aria-valuetext]': 'text()',
    '(pointerdown)': 'grab($event)',
    '(pointermove)': 'turn($event)',
    '(keydown)': 'key($event)',
  },
  template: `<span class="knob" [style.rotate.deg]="value()"><span class="mark"></span></span>`,
  styles: `
    :host {
      display: grid;
      width: 9rem;
      aspect-ratio: 1;
      padding: 0.875rem;
      box-sizing: border-box;
      border-radius: 50%;
      background: var(--mk-surface-2);
      box-shadow: var(--mk-emboss-press-2);
      cursor: grab;
      touch-action: none;
    }
    :host(:active) {
      cursor: grabbing;
    }
    :host(:focus-visible) {
      outline: var(--mk-focus-ring-width) solid var(--mk-focus-ring);
      outline-offset: 3px;
    }
    /* The knob turns; its shadow must not, so that sits on the layer behind. */
    :host::before {
      content: '';
      grid-area: 1 / 1;
      border-radius: 50%;
      background: var(--mk-surface);
      box-shadow: var(--mk-emboss-raise-2);
    }
    .knob {
      grid-area: 1 / 1;
      display: grid;
      justify-items: center;
      padding-top: 0.625rem;
    }
    .mark {
      width: 0.75rem;
      height: 0.75rem;
      border-radius: 50%;
      background: var(--mk-primary);
    }
    @media (forced-colors: active) {
      :host {
        border: 1px solid;
      }
      .mark {
        background: Highlight;
      }
    }
  `,
})
export class Dial {
  readonly label = input.required<string>();
  readonly value = model(0);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly text = computed(() => {
    const names = ['top', 'top right', 'right', 'bottom right', 'bottom', 'bottom left', 'left', 'top left'];
    return `from the ${names[Math.round(this.value() / 45) % 8]}`;
  });

  protected grab(event: PointerEvent): void {
    this.host.nativeElement.setPointerCapture(event.pointerId);
    this.turn(event);
  }

  protected turn(event: PointerEvent): void {
    if (!event.buttons) return;
    const box = this.host.nativeElement.getBoundingClientRect();
    const x = event.clientX - box.left - box.width / 2;
    const y = event.clientY - box.top - box.height / 2;
    this.set((Math.atan2(x, -y) * 180) / Math.PI);
  }

  protected key(event: KeyboardEvent): void {
    const step = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 45, PageDown: -45 }[event.key];
    if (event.key === 'Home') this.set(0);
    else if (event.key === 'End') this.set(355);
    else if (step) this.set(this.value() + step);
    else return;
    event.preventDefault();
  }

  private set(degrees: number): void {
    this.value.set(((Math.round(degrees) % 360) + 360) % 360);
  }
}
