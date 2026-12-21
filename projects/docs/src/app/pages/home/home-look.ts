import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import {
  MkButton,
  MkButtonToggle,
  MkButtonToggleGroup,
  MkIcon,
  MkInput,
  MkRating,
  MkSlider,
  MkSwitch,
  MkThemeService,
} from '@mk-kit/ui';
import { Dial } from '../emboss/dial';
import { lampTokens } from '../emboss/emboss-tuning';
import { BackdropPicker } from '../liquid-glass/backdrop-picker';
import { type Backdrop, GlassBackdrop } from '../liquid-glass/glass-backdrop';
import { DocsPoster, POSTERS } from '../liquid-glass/posters';

/** A preset on the home page: glass over a picture that moves, or a sheet under a lamp. Loaded when scrolled to. */
@Component({
  selector: 'docs-home-look',
  imports: [
    BackdropPicker,
    Dial,
    DocsPoster,
    GlassBackdrop,
    MkButton,
    MkButtonToggle,
    MkButtonToggleGroup,
    MkIcon,
    MkInput,
    MkRating,
    MkSlider,
    MkSwitch,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="stage" role="group" [attr.aria-label]="look() + ' demo'" [attr.data-mk-preset]="theme.isHighContrast() ? null : look()" [style]="lit()">
      @if (look() === 'glass') {
        <docs-glass-backdrop [kind]="kind()" [playing]="playing()" />
      }
      <div class="pane ticket" [class]="panel()">
        <docs-poster class="art" [art]="poster().id" />
        <div class="about">
          <p class="name">{{ poster().title }}</p>
          <p class="note">{{ poster().note }}</p>
          <mk-rating [(value)]="stars" aria-label="Your rating" />
          <div class="row">
            <button mkButton iconOnly variant="soft" tone="neutral" aria-label="Previous poster" (click)="turn(-1)"><mk-icon name="chevron-left" /></button>
            <button mkButton iconOnly variant="soft" tone="neutral" aria-label="Next poster" (click)="turn(1)"><mk-icon name="chevron-right" /></button>
            <button mkButton [tone]="saved() ? 'success' : 'primary'" [attr.aria-pressed]="saved()" (click)="saved.set(!saved())">
              <mk-icon [name]="saved() ? 'check' : 'heart'" size="sm" /> {{ saved() ? 'Saved' : 'Save' }}
            </button>
          </div>
        </div>
      </div>
      <div class="pane controls" [class]="panel()">
        <mk-button-toggle-group aria-label="Hall" [(value)]="hall">
          <mk-button-toggle value="small">Small</mk-button-toggle>
          <mk-button-toggle value="main">Main</mk-button-toggle>
          <mk-button-toggle value="roof">Roof</mk-button-toggle>
        </mk-button-toggle-group>
        <input mkInput aria-label="Name on the ticket" placeholder="Name on the ticket" autocomplete="off" />
        <label class="line"><span>Volume</span><mk-slider aria-label="Volume" [(value)]="volume" /></label>
        <mk-switch [(checked)]="remind">Remind me an hour before</mk-switch>
        <mk-switch [(checked)]="quiet">Quiet carriage home</mk-switch>
      </div>
      @if (look() === 'glass') {
        <docs-backdrop-picker class="mk-glass pane picker" [(kind)]="kind" [(playing)]="playing" />
      } @else {
        <div class="lamp">
          <docs-dial label="Lamp" [(value)]="lamp" />
          <p class="note">Turn the lamp: light comes from where the dot is.</p>
        </div>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .stage {
      position: relative;
      display: grid;
      grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
      align-content: center;
      align-items: center;
      gap: var(--mk-space-5);
      min-height: 34rem;
      box-sizing: border-box;
      padding: var(--mk-space-8);
      border-radius: 32px;
      overflow: clip;
      color: var(--mk-text);
      font-family: var(--mk-font-sans);
    }
    .pane {
      position: relative;
      min-width: 0;
      box-sizing: border-box;
      padding: var(--mk-space-5);
      border-radius: 28px;
    }
    .ticket {
      display: grid;
      grid-template-columns: 9rem minmax(0, 1fr);
      align-items: center;
      gap: var(--mk-space-5);
    }
    .art {
      border-radius: 14px;
      overflow: hidden;
    }
    .about,
    .controls {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--mk-space-4);
    }
    .name,
    .note {
      margin: 0;
    }
    .name {
      font-size: var(--mk-font-size-2xl);
      font-weight: var(--mk-font-weight-bold);
      letter-spacing: var(--mk-letter-spacing-tight);
      line-height: 1.15;
    }
    .note {
      margin-top: calc(-1 * var(--mk-space-3));
      min-height: 2.8em;
      color: var(--mk-text-muted);
      line-height: 1.4;
    }
    .row {
      display: flex;
      flex-wrap: wrap;
      gap: var(--mk-space-2);
    }
    .line {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      align-items: center;
      gap: var(--mk-space-4);
    }
    .stage[data-mk-preset='emboss'] {
      background: var(--mk-surface);
      gap: var(--mk-space-8);
    }
    .lamp {
      grid-column: 1 / -1;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: var(--mk-space-3) var(--mk-space-6);
    }
    .lamp .note {
      min-height: 0;
      margin: 0;
    }
    .picker {
      grid-column: 1 / -1;
      justify-self: center;
      justify-content: center;
      padding: 0.625rem;
    }
    @media (max-width: 860px) {
      .stage {
        grid-template-columns: minmax(0, 1fr);
        padding: var(--mk-space-4);
      }
      .ticket {
        grid-template-columns: 6rem minmax(0, 1fr);
        gap: var(--mk-space-4);
      }
    }
  `,
})
export class HomeLook {
  readonly look = input.required<'glass' | 'emboss'>();
  protected readonly panel = computed(() => (this.look() === 'glass' ? 'mk-glass' : 'mk-emboss'));
  protected readonly lamp = signal(315);
  protected readonly lit = computed(() => (this.look() === 'glass' ? {} : lampTokens(this.lamp())));
  protected readonly theme = inject(MkThemeService);
  protected readonly kind = signal<Backdrop>('paint');
  protected readonly playing = signal(true);
  private readonly at = signal(3);
  protected readonly poster = computed(() => POSTERS[this.at()]);
  protected readonly stars = signal(4);
  protected readonly saved = signal(false);
  protected readonly hall = signal<unknown>('main');
  protected readonly volume = signal(60);
  protected readonly remind = signal(true);
  protected readonly quiet = signal(false);

  protected turn(by: number): void {
    this.at.update((at) => (at + by + POSTERS.length) % POSTERS.length);
    this.saved.set(false);
  }
}
