import { DOCUMENT, Injectable, computed, inject, signal } from '@angular/core';

/** Keep in sync with the pre-paint script in index.html. */
export const DOCS_STYLE_STORAGE_KEY = 'mk-kit-docs-style';
const PRESET_ATTR = 'data-mk-preset';

export type DocsStyle = 'default' | 'glass';

/**
 * Which theme preset the docs site itself wears. Docs-only: an app normally
 * ships with one preset, written straight into its index.html.
 */
@Injectable({ providedIn: 'root' })
export class DocsStyleService {
  private readonly root = inject(DOCUMENT).documentElement;
  private readonly _style = signal<DocsStyle>(this.read());

  readonly style = this._style.asReadonly();
  readonly isGlass = computed(() => this._style() === 'glass');

  constructor() {
    this.apply(this._style());
  }

  set(style: DocsStyle): void {
    this._style.set(style);
    this.apply(style);
    try {
      localStorage.setItem(DOCS_STYLE_STORAGE_KEY, style);
    } catch {
      /* storage may be unavailable (private mode) */
    }
  }

  private apply(style: DocsStyle): void {
    if (style === 'glass') this.root.setAttribute(PRESET_ATTR, style);
    else this.root.removeAttribute(PRESET_ATTR);
  }

  private read(): DocsStyle {
    try {
      return localStorage.getItem(DOCS_STYLE_STORAGE_KEY) === 'glass' ? 'glass' : 'default';
    } catch {
      return 'default';
    }
  }
}
