import { Directive, type Signal, computed, inject, input, type WritableSignal } from '@angular/core';
import type { Backdrop } from './glass-backdrop';
import type { LensOptions } from './lens';

/**
 * What the shared scenes (poster wall, box office, forms) need to know about
 * the preset they are shown in. `GlassTuning` and `EmbossTuning` provide it.
 */
export abstract class Look {
  abstract readonly preset: 'glass' | 'emboss';
  /** The class of a panel that belongs to the page, and of one that floats over it. */
  abstract readonly panel: string;
  abstract readonly float: string;
  abstract readonly tokens: Signal<Record<string, string>>;
  abstract readonly slow: WritableSignal<boolean>;
  abstract readonly ink: Signal<boolean>;
  /** The moving picture behind the panels; `null` for a material that needs none. */
  abstract readonly backdrop: Signal<Backdrop | null>;
  abstract readonly playing: Signal<boolean>;
  /** How panes and the loupe bend what is behind them; `null` when they do not. */
  abstract readonly pane: Signal<LensOptions | null>;
  abstract readonly loupe: Signal<LensOptions | null>;
}

/** `docsPane`: a panel in the material of the current look. `docsPane="float"`: one that floats. */
@Directive({ selector: '[docsPane]', host: { '[class]': 'material()' } })
export class DocsPane {
  readonly docsPane = input<'' | 'float'>('');
  private readonly look = inject(Look);
  protected readonly material = computed(() => (this.docsPane() ? this.look.float : this.look.panel));
}
