import { Injectable, computed, signal } from '@angular/core';
import { Look } from '../liquid-glass/look';

/** The lamp at an angle, clockwise from the top. 315 (the top left) is where the preset has it. */
export function lampTokens(degrees: number): Record<string, string> {
  if (degrees === 315) return {};
  const angle = (degrees * Math.PI) / 180;
  // Shadows fall away from the lamp. √2, so the corners are the full -1 to 1.
  const side = (value: number) => `${+Math.max(-1, Math.min(1, value * Math.SQRT2)).toFixed(2)}`;
  return { '--mk-emboss-x': side(-Math.sin(angle)), '--mk-emboss-y': side(Math.cos(angle)) };
}

/** The lamp, the relief and the pace of the emboss example, and the tokens that come out of it. */
@Injectable()
export class EmbossTuning extends Look {
  readonly preset = 'emboss';
  readonly panel = 'mk-emboss';
  readonly float = 'docs-lifted';
  readonly slow = signal(false);
  readonly ink = signal(false).asReadonly();
  /** One plain sheet: relief does not read on a picture. */
  readonly backdrop = signal(null).asReadonly();
  readonly playing = signal(false).asReadonly();
  readonly pane = signal(null).asReadonly();
  readonly loupe = signal(null).asReadonly();

  /** Where the lamp stands, clockwise from the top. */
  readonly lamp = signal(315);
  readonly depth = signal(100);
  readonly time = signal(220);

  /** Only what differs from the preset. */
  readonly tokens = computed(() => {
    const tokens = lampTokens(this.lamp());
    if (this.depth() !== 100) tokens['--mk-emboss-depth'] = `${this.depth() / 100}`;
    if (this.time() !== 220) {
      tokens['--mk-duration-fast'] = `${Math.round(this.time() * 0.55)}ms`;
      tokens['--mk-duration-normal'] = `${this.time()}ms`;
      tokens['--mk-duration-slow'] = `${Math.round(this.time() * 1.6)}ms`;
    }
    return tokens;
  });

  readonly css = computed(() => {
    const lines = Object.entries(this.tokens()).map(([name, value]) => `  ${name}: ${value};`);
    return lines.length
      ? `[data-mk-preset='emboss'] {\n${lines.join('\n')}\n}`
      : `/* As shipped, nothing to add. */\n<html data-mk-preset="emboss">`;
  });

  reset(): void {
    this.lamp.set(315);
    this.depth.set(100);
    this.time.set(220);
  }
}
