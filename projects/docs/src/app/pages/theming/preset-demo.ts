import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import {
  MkAvatar,
  MkBadge,
  MkButton,
  MkButtonToggle,
  MkButtonToggleGroup,
  MkCheckbox,
  MkChip,
  MkIcon,
  MkMenu,
  MkMenuItem,
  MkMenuTrigger,
  MkProgressBar,
  MkRating,
  MkSlider,
  MkSpinner,
  MkSwitch,
  MkTab,
  MkTabs,
  MkThemeService,
} from '@mk-kit/ui';

/**
 * A preset at work: glass over something worth looking through, emboss on its sheet. Wears the preset on
 * its own subtree, so it shows the material whichever style the site is in.
 */
@Component({
  selector: 'docs-preset-demo',
  imports: [
    MkAvatar,
    MkBadge,
    MkButton,
    MkButtonToggle,
    MkButtonToggleGroup,
    MkCheckbox,
    MkChip,
    MkIcon,
    MkMenu,
    MkMenuItem,
    MkMenuTrigger,
    MkProgressBar,
    MkRating,
    MkSlider,
    MkSpinner,
    MkSwitch,
    MkTab,
    MkTabs,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="stage"
      role="group"
      [attr.aria-label]="preset() + ' preset demo'"
      [attr.data-mk-preset]="theme.isHighContrast() ? null : preset()"
    >
      @if (preset() === 'glass') {
        <div class="scene" aria-hidden="true"></div>
      }

      <div class="bar" [class]="panel()">
        <mk-button-toggle-group size="sm" aria-label="Range" [(value)]="range">
          <mk-button-toggle value="day">Day</mk-button-toggle>
          <mk-button-toggle value="week">Week</mk-button-toggle>
          <mk-button-toggle value="month">Month</mk-button-toggle>
        </mk-button-toggle-group>
        <span class="bar__end">
          <button mkButton size="sm" variant="soft" tone="neutral" [mkMenuTriggerFor]="more">More</button>
          <mk-menu #more>
            <mk-menu-item>Rename</mk-menu-item>
            <mk-menu-item>Duplicate</mk-menu-item>
            <mk-menu-item>Move to…</mk-menu-item>
          </mk-menu>
          <button mkButton size="sm"><mk-icon name="plus" size="sm" /> New</button>
        </span>
      </div>

      <div class="panes">
        <div class="pane" [class]="panel()">
          <p class="pane__title">Living room</p>
          <div class="pane__row">
            <mk-switch [(checked)]="lights">Lights</mk-switch>
            <output class="pane__value">{{ lights() ? level() + '%' : 'Off' }}</output>
          </div>
          <mk-slider aria-label="Brightness" [disabled]="!lights()" [(value)]="level" />
          <mk-checkbox [(checked)]="sunset">Dim at sunset</mk-checkbox>
          <div class="pane__chips">
            @for (scene of scenes; track scene) {
              <mk-chip selectable [selected]="scene === active()" (selectedChange)="active.set(scene)">{{ scene }}</mk-chip>
            }
          </div>
        </div>

        <div class="pane" [class]="panel()">
          <mk-tabs variant="pill" [(selectedIndex)]="tab">
            <mk-tab label="Buttons">
              <div class="pane__buttons">
                <button mkButton>Solid</button>
                <button mkButton variant="soft">Soft</button>
                <button mkButton variant="outline" tone="neutral">Outline</button>
                <button mkButton variant="ghost" tone="neutral">Ghost</button>
              </div>
            </mk-tab>
            <mk-tab label="Tones">
              <div class="pane__buttons">
                <button mkButton tone="success">Success</button>
                <button mkButton tone="warning">Warning</button>
                <button mkButton tone="danger">Danger</button>
                <button mkButton tone="info">Info</button>
              </div>
            </mk-tab>
            <mk-tab label="Details">
              <div class="pane__buttons">
                <mk-avatar name="Ada Lovelace" status="online" size="sm" />
                <mk-badge tone="success">Active</mk-badge>
                <mk-badge tone="warning">Pending</mk-badge>
                <mk-badge tone="danger" variant="solid">3</mk-badge>
                <mk-spinner size="sm" />
                <mk-rating ariaLabel="Rate the room" [(value)]="stars" />
              </div>
              <mk-progress-bar label="Stars given" [value]="stars() * 20" />
            </mk-tab>
          </mk-tabs>
        </div>
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
      margin: var(--mk-space-4) 0;
    }
    .stage {
      position: relative;
      isolation: isolate;
      display: grid;
      gap: var(--mk-space-5);
      padding: var(--mk-space-5);
      border-radius: 32px;
      overflow: clip;
      color: var(--mk-text);
      font-family: var(--mk-font-sans);
    }
    .stage[data-mk-preset='emboss'] {
      background: var(--mk-surface);
    }
    /* Crisp shapes, not a soft gradient: blur only shows over an edge. */
    .scene {
      position: absolute;
      inset: 0;
      z-index: -1;
      background:
        radial-gradient(circle at 78% 24%, #ffe27a 0 5.5rem, transparent 5.6rem),
        radial-gradient(circle at 12% 112%, #0f7c86 0 17rem, transparent 17.1rem),
        radial-gradient(circle at 46% 128%, #1b4fa8 0 18rem, transparent 18.1rem),
        radial-gradient(circle at 92% 122%, #5a2a8f 0 17rem, transparent 17.1rem),
        linear-gradient(180deg, #ff7a59, #ffb36b 45%, #f9a8c4);
    }
    .bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--mk-space-3);
      padding: var(--mk-space-2);
      border-radius: 28px;
    }
    .bar__end {
      display: inline-flex;
      gap: var(--mk-space-2);
    }
    .panes {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
      gap: var(--mk-space-5);
    }
    .pane {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      align-content: start;
      gap: var(--mk-space-4);
      min-width: 0;
      padding: var(--mk-space-5);
    }
    .pane__title {
      margin: 0;
      color: var(--mk-text);
      font-weight: var(--mk-font-weight-semibold);
    }
    .pane__row {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .pane__value {
      color: var(--mk-text-muted);
      font-variant-numeric: tabular-nums;
    }
    .pane__chips,
    .pane__buttons {
      display: flex;
      flex-wrap: wrap;
      gap: var(--mk-space-2);
    }
  `,
})
export class PresetDemo {
  readonly preset = input.required<'glass' | 'emboss'>();
  protected readonly stars = signal(4);
  protected readonly panel = computed(() => (this.preset() === 'glass' ? 'mk-glass' : 'mk-emboss'));
  protected readonly theme = inject(MkThemeService);
  protected readonly range = signal<unknown>('week');
  protected readonly lights = signal(true);
  protected readonly level = signal(64);
  protected readonly sunset = signal(true);
  protected readonly tab = signal(0);
  protected readonly scenes = ['Evening', 'Reading', 'Film'];
  protected readonly active = signal('Evening');
}
