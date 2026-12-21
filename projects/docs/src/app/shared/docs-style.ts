import { DOCUMENT, Injectable, computed, inject, signal } from '@angular/core';

/** Keep in sync with the pre-paint script in index.html. */
export const DOCS_STYLE_STORAGE_KEY = 'mk-kit-docs-style';
export const DOCS_AMBIENT_STORAGE_KEY = 'mk-kit-docs-ambient';
const PRESET_ATTR = 'data-mk-preset';
const AMBIENT_ATTR = 'data-mk-ambient';

/** `default` is the library without a preset, "Classic" on the page. */
export type DocsStyle = 'default' | 'glass' | 'emboss';
export type DocsAmbient = 'drift' | 'still';

/**
 * Which theme preset the docs site itself wears: glass, unless the reader
 * chose the classic look. Docs-only: an app normally ships with one preset,
 * written straight into its index.html.
 */
@Injectable({ providedIn: 'root' })
export class DocsStyleService {
  private readonly root = inject(DOCUMENT).documentElement;
  private readonly _style = signal<DocsStyle>(this.read());

  private readonly _ambient = signal<DocsAmbient>(this.readAmbient());

  readonly style = this._style.asReadonly();
  /** Whether the page glow behind the glass moves. */
  readonly ambient = this._ambient.asReadonly();
  readonly isGlass = computed(() => this._style() === 'glass');

  constructor() {
    this.apply();
  }

  set(style: DocsStyle): void {
    this._style.set(style);
    this.apply();
    this.store(DOCS_STYLE_STORAGE_KEY, style);
  }

  setAmbient(ambient: DocsAmbient): void {
    this._ambient.set(ambient);
    this.apply();
    this.store(DOCS_AMBIENT_STORAGE_KEY, ambient);
  }

  private store(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* storage may be unavailable (private mode) */
    }
  }

  private apply(): void {
    const style = this._style();
    const glass = style === 'glass';
    if (style === 'default') this.root.removeAttribute(PRESET_ATTR);
    else this.root.setAttribute(PRESET_ATTR, style);
    if (glass && this._ambient() === 'drift') this.root.setAttribute(AMBIENT_ATTR, 'drift');
    else this.root.removeAttribute(AMBIENT_ATTR);
  }

  private readAmbient(): DocsAmbient {
    try {
      return localStorage.getItem(DOCS_AMBIENT_STORAGE_KEY) === 'still' ? 'still' : 'drift';
    } catch {
      return 'drift';
    }
  }

  private read(): DocsStyle {
    try {
      const stored = localStorage.getItem(DOCS_STYLE_STORAGE_KEY);
      return stored === 'default' || stored === 'emboss' ? stored : 'glass';
    } catch {
      return 'glass';
    }
  }
}
