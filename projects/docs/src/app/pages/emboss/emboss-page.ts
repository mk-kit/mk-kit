import { ChangeDetectionStrategy, Component, inject, linkedSignal, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MkButton, MkButtonToggle, MkButtonToggleGroup, MkCode, MkSlider, MkSwitch, MkThemeService } from '@mk-kit/ui';
import { BoxOfficeStage } from '../liquid-glass/box-office';
import { GlassForms } from '../liquid-glass/glass-forms';
import { GlassStage } from '../liquid-glass/glass-stage';
import { Look } from '../liquid-glass/look';
import { Dial } from './dial';
import { EmbossTuning } from './emboss-tuning';

const SCENES = ['wall', 'dashboard', 'forms'] as const;
type Scene = (typeof SCENES)[number];
const isScene = (value: unknown): value is Scene => SCENES.includes(value as Scene);

/** The `emboss` preset at work: the scenes of the liquid glass example, pressed out of one sheet. */
@Component({
  selector: 'docs-emboss-page',
  imports: [
    BoxOfficeStage,
    Dial,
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
  providers: [EmbossTuning, { provide: Look, useExisting: EmbossTuning }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './emboss-page.html',
  styleUrl: './emboss-page.css',
  host: { '(document:keydown.escape)': 'touring.set(false)' },
})
export class EmbossPage {
  protected readonly theme = inject(MkThemeService);
  protected readonly tuning = inject(EmbossTuning);
  protected readonly touring = signal(false);

  private readonly wall = viewChild(GlassStage);
  private readonly office = viewChild(BoxOfficeStage);

  /** `/examples/emboss#dashboard` and `#forms` open on that scene. */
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

  /** Walks the dock or the menu through its places, so both hands are free for the lamp. */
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
