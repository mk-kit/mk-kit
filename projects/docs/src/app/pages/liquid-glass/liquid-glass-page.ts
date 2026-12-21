import { ChangeDetectionStrategy, Component, inject, linkedSignal, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MkButton, MkButtonToggle, MkButtonToggleGroup, MkCode, MkSlider, MkSwitch } from '@mk-kit/ui';
import { BackdropPicker } from './backdrop-picker';
import { BoxOfficeStage } from './box-office';
import { GlassForms } from './glass-forms';
import { GlassStage } from './glass-stage';
import { GlassTuning } from './glass-tuning';
import { Look } from './look';

const SCENES = ['wall', 'dashboard', 'forms'] as const;
type Scene = (typeof SCENES)[number];
const isScene = (value: unknown): value is Scene => SCENES.includes(value as Scene);

/**
 * The `glass` preset at work: an app made of posters under floating controls,
 * and below it the knobs its motion and material are tuned with.
 */
@Component({
  selector: 'docs-liquid-glass-page',
  imports: [
    BackdropPicker,
    BoxOfficeStage,
    GlassForms,
    GlassStage,
    MkButton,
    MkButtonToggle,
    MkButtonToggleGroup,
    MkCode,
    MkSlider,
    MkSwitch,
    RouterLink,
  ],
  providers: [GlassTuning, { provide: Look, useExisting: GlassTuning }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="docs-page docs-container">
      <h1>Liquid glass</h1>
      <p class="docs-lead">
        A poster wall, the dashboard of its box office and a set of forms, all on glass. They are built
        with the <a routerLink="/theming" fragment="presets"><code class="docs-inline">glass</code> preset</a>
        and stock mk-kit controls. Try them, then change how it all moves.
      </p>

      <h2 class="mk-visually-hidden">Try it</h2>
      <div class="scenes">
      <mk-button-toggle-group aria-label="Scene" [value]="scene()" (valueChange)="pickScene($event)">
        <mk-button-toggle value="wall">Poster wall</mk-button-toggle>
        <mk-button-toggle value="dashboard">Dashboard</mk-button-toggle>
        <mk-button-toggle value="forms">Forms</mk-button-toggle>
      </mk-button-toggle-group>
      @if (scene() !== 'wall') {
        <docs-backdrop-picker [(kind)]="tuning.backdrop" [(playing)]="tuning.playing" />
      }
      </div>

      @if (scene() === 'wall') {
        <docs-glass-stage />
      } @else if (scene() === 'forms') {
        <docs-glass-forms />
      } @else {
        <docs-box-office />
      }

      <section class="tune" aria-labelledby="tune-title">
        <h2 id="tune-title">Tune it</h2>
        <div class="tune__row">
          <mk-button-toggle-group
            aria-label="Character of the motion"
            [value]="tuning.character()"
            (valueChange)="tuning.pick($event)"
          >
            <mk-button-toggle value="preset">As shipped</mk-button-toggle>
            <mk-button-toggle value="calm">Calm</mk-button-toggle>
            <mk-button-toggle value="lively">Lively</mk-button-toggle>
          </mk-button-toggle-group>
          @if (scene() !== 'forms') {
          <button mkButton variant="outline" tone="neutral" [disabled]="touring()" (click)="tour()">
            Play the {{ scene() === 'wall' ? 'dock' : 'menu' }}
          </button>
          }
          <mk-switch [(checked)]="tuning.slow">Quarter speed</mk-switch>
          <mk-switch [(checked)]="tuning.ink">Ink press</mk-switch>
        </div>

        <div class="tune__grid">
          <fieldset>
            <legend>Motion</legend>
            @for (knob of tuning.motion; track knob.label) {
              <div class="knob">
                <span>{{ knob.label }}</span>
                <output>{{ knob.value() }}{{ knob.unit }}</output>
                <mk-slider
                  [aria-label]="knob.label"
                  [min]="knob.min"
                  [max]="knob.max"
                  [step]="knob.step"
                  [value]="knob.value()"
                  (valueChange)="tuning.setMotion(knob, $event)"
                />
              </div>
            }
          </fieldset>
          <fieldset>
            <legend>Material</legend>
            @for (knob of tuning.material; track knob.label) {
              <div class="knob">
                <span>{{ knob.label }}</span>
                <output>{{ knob.value() }}{{ knob.unit }}</output>
                <mk-slider
                  [aria-label]="knob.label"
                  [min]="knob.min"
                  [max]="knob.max"
                  [step]="knob.step"
                  [value]="knob.value()"
                  (valueChange)="knob.value.set($event)"
                />
              </div>
            }
          </fieldset>
          <fieldset>
            <legend>Refraction (experiment)</legend>
            @for (knob of tuning.optics; track knob.label) {
              <div class="knob">
                <span>{{ knob.label }}</span>
                <output>{{ knob.value() }}{{ knob.unit }}</output>
                <mk-slider
                  [aria-label]="knob.label"
                  [min]="knob.min"
                  [max]="knob.max"
                  [step]="knob.step"
                  [value]="knob.value()"
                  (valueChange)="knob.value.set($event)"
                />
              </div>
            }
          </fieldset>
        </div>

        <h3>Take it with you</h3>
        <p>These tokens give your app the motion and the material you see above.</p>
        <mk-code [code]="tuning.css()" wrap />
      </section>

      <h2>What is in the preset, and what is not yet</h2>
      <p>
        The material, the springs, the travelling lens and the ink press ship with the preset. The
        bending of the page behind a pane is an experiment that lives on this page: it runs an SVG
        filter inside <code class="docs-inline">backdrop-filter</code>, which only Chromium-based
        browsers draw. In Safari and Firefox the same panes are blurred glass without the bend, and
        the loupe is hidden.
      </p>
      <p>
        With reduced motion on, nothing here travels or springs. With reduced transparency or high
        contrast on, the panes are solid.
      </p>
    </div>
  `,
  styles: `
    .scenes {
      display: grid;
      justify-items: start;
      gap: var(--mk-space-4);
    }
    .tune__row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--mk-space-3) var(--mk-space-5);
    }
    .tune__grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
      gap: var(--mk-space-8);
      margin-block: var(--mk-space-6);
    }
    fieldset {
      display: grid;
      align-content: start;
      gap: var(--mk-space-4);
      min-width: 0;
      margin: 0;
      padding: 0;
      border: 0;
    }
    legend {
      margin-bottom: var(--mk-space-3);
      padding: 0;
      font-weight: var(--mk-font-weight-semibold);
    }
    .knob {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: var(--mk-space-1) var(--mk-space-3);
      color: var(--mk-text-muted);
      font-size: var(--mk-font-size-sm);
    }
    .knob mk-slider {
      grid-column: 1 / -1;
    }
    output {
      color: var(--mk-text);
      font-variant-numeric: tabular-nums;
    }
  `,
  host: { '(document:keydown.escape)': 'touring.set(false)' },
})
export class LiquidGlassPage {
  protected readonly tuning = inject(GlassTuning);
  protected readonly touring = signal(false);

  private readonly wall = viewChild(GlassStage);
  private readonly office = viewChild(BoxOfficeStage);

  /** `/examples/liquid-glass#dashboard` and `#forms` open on that scene. */
  private readonly fragment = toSignal(inject(ActivatedRoute).fragment);
  protected readonly scene = linkedSignal<Scene>(() => {
    const fragment = this.fragment();
    return isScene(fragment) ? fragment : 'wall';
  });

  protected pickScene(value: unknown): void {
    if (!isScene(value)) return;
    this.touring.set(false);
    this.scene.set(value);
  }

  /** Walks the dock or the menu through its places, so both hands are free for the knobs. */
  protected async tour(): Promise<void> {
    const [wall, office] = [this.wall(), this.office()];
    const steps = wall
      ? (['Music', 'Film', 'All'] as const).map((place) => () => wall.show(place))
      : (['Orders', 'Calendar', 'Settings', 'Overview'] as const).map((view) => () => office?.show(view));
    this.touring.set(true);
    const beat = this.tuning.slow() ? 2800 : 1000;
    for (const step of steps) {
      if (!this.touring()) break;
      step();
      await new Promise((done) => setTimeout(done, beat));
    }
    this.touring.set(false);
  }
}
