import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  MkBadge,
  MkButton,
  MkButtonToggle,
  MkButtonToggleGroup,
  MkCard,
  MkCheckbox,
  MkChip,
  MkCode,
  MkFormField,
  MkIcon,
  MkInput,
  MkProgressBar,
  MkSelect,
  MkSlider,
  MkSwitch,
  MkTable,
  type MkTableColumn,
  MkThemeService,
  MkTimePicker,
  MkToastService,
} from '@mk-kit/ui';
import { DocsStyleService } from '../../shared/docs-style';
import { PresetOverlays } from '../../shared/preset-overlays';
import { Dial } from './dial';

interface Cue {
  readonly no: number;
  readonly name: string;
  readonly at: string;
  readonly levels: readonly number[];
}

const LAMPS = ['Front', 'Side', 'Back', 'House'] as const;

/** Invented: the lighting desk of a small hall. */
const CUES: Cue[] = [
  { no: 1, name: 'Doors', at: '18:30', levels: [20, 10, 0, 80] },
  { no: 2, name: 'Speech', at: '19:05', levels: [85, 30, 20, 25] },
  { no: 3, name: 'Echo Room', at: '19:15', levels: [40, 75, 90, 0] },
  { no: 4, name: 'Interval', at: '20:10', levels: [15, 10, 10, 70] },
];

/** The `emboss` preset: a lighting desk pressed out of one sheet, and the lamp that lights it. */
@Component({
  selector: 'docs-emboss-page',
  imports: [
    Dial,
    MkBadge,
    MkButton,
    MkButtonToggle,
    MkButtonToggleGroup,
    MkCard,
    MkCheckbox,
    MkChip,
    MkCode,
    MkFormField,
    MkIcon,
    MkInput,
    MkProgressBar,
    MkSelect,
    MkSlider,
    MkSwitch,
    MkTable,
    MkTimePicker,
    RouterLink,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './emboss-page.html',
  styleUrl: './emboss-page.css',
})
export class EmbossPage {
  protected readonly theme = inject(MkThemeService);
  protected readonly docsStyle = inject(DocsStyleService);
  private readonly toast = inject(MkToastService);

  /** Where the lamp stands, clockwise from the top. */
  protected readonly lamp = signal(315);
  protected readonly depth = signal(100);
  protected readonly tokens = computed<Record<string, string>>(() => {
    const angle = (this.lamp() * Math.PI) / 180;
    // Shadows fall away from the lamp. √2, so the corners are the full -1 to 1.
    const side = (value: number) => `${Math.max(-1, Math.min(1, value * Math.SQRT2)).toFixed(2)}`;
    return {
      '--mk-emboss-x': side(-Math.sin(angle)),
      '--mk-emboss-y': side(Math.cos(angle)),
      '--mk-emboss-depth': `${this.depth() / 100}`,
    };
  });
  protected readonly css = computed(() => {
    const lines = Object.entries(this.tokens()).map(([name, value]) => `  ${name}: ${value};`);
    return `[data-mk-preset='emboss'] {\n${lines.join('\n')}\n}`;
  });

  protected readonly usage = `<!-- styles.css: @import '@mk-kit/ui/presets/emboss.css'; -->
<html data-mk-preset="emboss">`;

  protected readonly lamps = LAMPS;
  protected readonly cues = CUES;
  protected readonly cue = signal(3);
  protected readonly levels = signal<readonly number[]>(CUES[2].levels);
  protected readonly load = computed(() => Math.round(this.levels().reduce((sum, level) => sum + level, 0) / LAMPS.length));
  protected readonly haze = signal(true);
  protected readonly blackout = signal(false);

  protected readonly columns: MkTableColumn<Cue>[] = [
    { key: 'no', header: 'Cue', width: '4rem' },
    { key: 'name', header: 'Name' },
    { key: 'at', header: 'At', align: 'end' },
  ];
  protected readonly colours = ['Amber', 'Rose', 'Steel', 'Open white'];
  protected readonly gels = signal<ReadonlySet<string>>(new Set(['Rose', 'Steel']));
  protected readonly fades = [
    { label: 'Cut', value: 0 },
    { label: '3 seconds', value: 3 },
    { label: '10 seconds', value: 10 },
  ];

  constructor() {
    const overlays = inject(PresetOverlays);
    effect(() => overlays.dress(this.theme.isHighContrast() ? null : 'emboss', this.tokens()));
  }

  protected go(no: unknown): void {
    const cue = CUES.find((one) => one.no === no);
    if (!cue) return;
    this.cue.set(cue.no);
    this.levels.set(cue.levels);
    this.blackout.set(false);
  }

  protected next(): void {
    this.go((this.cue() % CUES.length) + 1);
  }

  protected setLevel(at: number, level: number): void {
    this.levels.update((levels) => levels.map((old, i) => (i === at ? level : old)));
  }

  protected gel(name: string, on: boolean): void {
    this.gels.update((old) => {
      const next = new Set(old);
      if (on) next.add(name);
      else next.delete(name);
      return next;
    });
  }

  protected save(event: Event): void {
    event.preventDefault();
    this.toast.success('Cue saved');
  }
}
