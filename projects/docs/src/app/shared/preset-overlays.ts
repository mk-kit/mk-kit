import { DOCUMENT, Injectable, type Provider, inject } from '@angular/core';
import {
  MK_OVERLAY_ROOT,
  MkDialogService,
  MkOverlayService,
  MkToastService,
} from '@mk-kit/ui';

/**
 * Menus, dialogs and toasts leave the component tree for the end of `<body>`,
 * where a preset set on a subtree does not reach them. This gives them a home
 * there that wears the preset too, whatever style the site itself is in.
 */
@Injectable()
export class PresetOverlays {
  private readonly document = inject(DOCUMENT);
  private host?: HTMLElement;
  private dressed: string[] = [];

  root(): HTMLElement {
    if (!this.host) {
      this.host = this.document.createElement('div');
      this.document.body.appendChild(this.host);
    }
    return this.host;
  }

  dress(preset: 'glass' | 'emboss' | null, tokens: Record<string, string>): void {
    const host = this.root();
    if (preset) host.setAttribute('data-mk-preset', preset);
    else host.removeAttribute('data-mk-preset');
    for (const name of this.dressed) host.style.removeProperty(name);
    for (const [name, value] of Object.entries(tokens)) host.style.setProperty(name, value);
    this.dressed = Object.keys(tokens);
  }
}

/** For a route: its own overlay, dialog and toast services, mounted in that home. */
export const providePresetOverlays = (): Provider[] => [
  PresetOverlays,
  {
    provide: MK_OVERLAY_ROOT,
    useFactory: () => {
      const overlays = inject(PresetOverlays);
      return () => overlays.root();
    },
  },
  MkOverlayService,
  MkDialogService,
  MkToastService,
];
