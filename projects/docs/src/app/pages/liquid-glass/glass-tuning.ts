import { Injectable, computed, signal, type WritableSignal } from '@angular/core';
import type { Backdrop } from './glass-backdrop';
import type { LensOptions } from './lens';
import { Look } from './look';
import { springEasing } from './spring';

export type Character = 'preset' | 'calm' | 'lively' | 'own';

export interface Knob {
  readonly label: string;
  readonly unit: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly value: WritableSignal<number>;
}

const knob = (label: string, start: number, min: number, max: number, step = 1, unit = ''): Knob => ({
  label,
  unit,
  min,
  max,
  step,
  value: signal(start),
});

const CHARACTERS = {
  preset: { bounce: 25, time: 280 },
  calm: { bounce: 0, time: 380 },
  lively: { bounce: 48, time: 420 },
} as const;

/** What the workbench below the stage changes, and the tokens that come out of it. */
@Injectable()
export class GlassTuning extends Look {
  readonly preset = 'glass';
  readonly panel = 'mk-glass';
  readonly float = 'mk-glass';
  readonly character = signal<Character>('preset');
  /** What lies under the dashboard and the forms. */
  readonly backdrop = signal<Backdrop>('paint');
  readonly playing = signal(true);
  readonly slow = signal(false);
  readonly ink = signal(false);

  private readonly bounce = knob('Bounce', CHARACTERS.preset.bounce, 0, 60, 1, '%');
  private readonly time = knob('Length', CHARACTERS.preset.time, 120, 800, 20, ' ms');
  readonly motion = [this.bounce, this.time];

  private readonly blur = knob('Blur', 22, 4, 40, 1, ' px');
  private readonly frost = knob('Frost', 0, 0, 100, 5, '%');
  private readonly dim = knob('Dimming of clear glass', 58, 30, 80, 1, '%');
  readonly material = [this.blur, this.frost, this.dim];

  private readonly depth = knob('Depth', 26, 0, 60, 1, ' px');
  private readonly bezel = knob('Edge width', 20, 4, 40, 1, ' px');
  private readonly split = knob('Colour split', 30, 0, 100, 5, '%');
  readonly optics = [this.depth, this.bezel, this.split];

  readonly pane = computed<LensOptions>(() => ({
    depth: this.depth.value(),
    bezel: this.bezel.value(),
    split: this.split.value() / 100,
    blur: 2,
  }));
  readonly loupe = computed<LensOptions>(() => ({
    depth: this.depth.value() === 0 ? 0 : 72,
    bezel: 0,
    split: this.split.value() / 500,
    // the filter picks whole pixels; this takes the steps off
    blur: 0.5,
    zoom: 1.6,
  }));

  /** Only what differs from the preset. */
  readonly tokens = computed<Record<string, string>>(() => {
    const tokens: Record<string, string> = {};
    if (this.character() !== 'preset') {
      const bounce = this.bounce.value() / 100;
      const time = this.time.value();
      tokens['--mk-glass-spring'] = springEasing(bounce);
      tokens['--mk-glass-flow'] = springEasing(bounce * 0.6);
      tokens['--mk-glass-jelly'] = springEasing(bounce * 1.3);
      tokens['--mk-duration-normal'] = `${time}ms`;
      tokens['--mk-duration-slow'] = `${Math.round(time * 1.5)}ms`;
      tokens['--mk-glass-flow-lead'] = `${Math.round(time * 1.1)}ms`;
      tokens['--mk-glass-flow-trail'] = `${Math.round(time * 2.1)}ms`;
    }
    if (this.blur.value() !== 22) tokens['--mk-glass-blur'] = `${this.blur.value()}px`;
    if (this.frost.value() !== 0) tokens['--mk-glass-frost'] = `${this.frost.value() / 100}`;
    tokens['--mk-glass-dim'] = `${this.dim.value()}%`;
    return tokens;
  });

  readonly css = computed(() => {
    const lines = Object.entries(this.tokens()).map(([name, value]) => `  ${name}: ${value};`);
    const ink = this.ink() ? '/* <html data-mk-preset="glass" data-mk-press="ink"> */\n' : '';
    return `${ink}[data-mk-preset='glass'] {\n${lines.join('\n')}\n}`;
  });

  pick(value: unknown): void {
    if (value !== 'preset' && value !== 'calm' && value !== 'lively') return;
    this.character.set(value);
    this.bounce.value.set(CHARACTERS[value].bounce);
    this.time.value.set(CHARACTERS[value].time);
  }

  setMotion(changed: Knob, value: number): void {
    if (changed.value() === value) return;
    changed.value.set(value);
    this.character.set('own');
  }
}
