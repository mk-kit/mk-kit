import { ChangeDetectionStrategy, Component, model } from '@angular/core';
import { MkButton, MkChip, MkIcon } from '@mk-kit/ui';
import { BACKDROPS, type Backdrop } from './glass-backdrop';

/** Chooses the moving picture behind the glass, and stops it. */
@Component({
  selector: 'docs-backdrop-picker',
  imports: [MkButton, MkChip, MkIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'group', 'aria-label': 'Background' },
  template: `
    <button
      mkButton
      iconOnly
      size="sm"
      variant="soft"
      tone="neutral"
      [disabled]="kind() === 'shapes'"
      [attr.aria-label]="playing() ? 'Stop the background' : 'Move the background'"
      (click)="playing.set(!playing())"
    >
      <mk-icon [name]="playing() ? 'pause' : 'play'" size="sm" />
    </button>
    @for (option of options; track option.id) {
      <mk-chip selectable [selected]="kind() === option.id" (selectedChange)="kind.set(option.id)">{{ option.name }}</mk-chip>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--mk-space-2);
    }
  `,
})
export class BackdropPicker {
  readonly kind = model.required<Backdrop>();
  readonly playing = model(true);
  protected readonly options = BACKDROPS;
}
