/**
 * Contrast smoke test over the published theme tokens.
 *
 * jsdom cannot paint, so axe's `color-contrast` rule is disabled in the a11y
 * smoke. This spec covers the token pairs the components and the docs site
 * rely on instead: it reads the compiled theme (`mk-kit.css`, both the light
 * `:root` block and the `[data-theme="dark"]` block) and holds each pair to
 * WCAG AA (4.5:1) with the same maths the heatmap uses at runtime.
 *
 * Add a pair here whenever a component picks a text token for a surface.
 */
import css from './src/styles/mk-kit.css' with { loader: 'text' };
import glassCss from './src/styles/presets/glass.css' with { loader: 'text' };
import embossCss from './src/styles/presets/emboss.css' with { loader: 'text' };
import momentumCss from './src/styles/presets/momentum.css' with { loader: 'text' };
import { type MkRgb, mkContrastRatio, mkParseRgb } from '@mk-kit/ui/data/charts';

const AA = 4.5;

/**
 * The base theme only: everything before the high-contrast preset and the
 * `prefers-contrast` / `forced-colors` blocks, which re-declare the same
 * tokens with deliberately stronger values and would otherwise be read as
 * the "dark" (last) declaration.
 */
const baseCss = (() => {
  const cut = css.search(/\[data-mk-contrast|prefers-contrast|forced-colors/);
  return cut > 0 ? css.slice(0, cut) : css;
})();

/**
 * `--mk-<name>` for the light theme (first declaration) or dark (last), read
 * from `source` — the base theme by default, or a preset stylesheet, which
 * follows the same light-first / dark-last layout.
 */
function token(name: string, theme: 'light' | 'dark', source = baseCss): MkRgb {
  const matches = [...source.matchAll(new RegExp(`--mk-${name}:\\s*(#[0-9a-fA-F]{3,6})\\s*;`, 'g'))];
  expect(matches.length, `token --mk-${name} declared`).toBeGreaterThan(0);
  const raw = theme === 'light' ? matches[0][1] : matches[matches.length - 1][1];
  const rgb = mkParseRgb(raw);
  expect(rgb, `--mk-${name} (${theme}) parses`).not.toBeNull();
  return rgb!;
}

/** Text/background token pairs and where they are used. */
const PAIRS: ReadonlyArray<{ text: string; bg: string; where: string }> = [
  { text: 'text-subtle', bg: 'surface', where: 'mk-calendar outside-month day numbers' },
  { text: 'text-subtle', bg: 'bg', where: 'subtle text on the page background' },
  { text: 'text-subtle', bg: 'surface-2', where: 'subtle text on sunken surfaces' },
  { text: 'text-muted', bg: 'bg', where: 'mk-heatmap legend labels' },
  { text: 'text-muted', bg: 'surface', where: 'mk-heatmap axis labels, muted copy' },
  { text: 'primary-subtle-text', bg: 'primary-subtle', where: 'docs sidebar active link' },
  { text: 'primary-subtle-text', bg: 'code-bg', where: 'keywords in mk-code' },
  { text: 'text', bg: 'surface-2', where: 'mk-heatmap zero-intensity cell values' },
];

describe('theme token contrast (WCAG AA)', () => {
  for (const theme of ['light', 'dark'] as const) {
    for (const { text, bg, where } of PAIRS) {
      it(`${theme}: --mk-${text} on --mk-${bg} ≥ 4.5:1 (${where})`, () => {
        expect(mkContrastRatio(token(text, theme), token(bg, theme))).toBeGreaterThanOrEqual(AA);
      });
    }
  }

  it('documents why the docs nav does not use --mk-primary on --mk-primary-subtle', () => {
    // The pair only clears AA in light mode — dark lands around 3.3:1.
    expect(mkContrastRatio(token('primary', 'light'), token('primary-subtle', 'light'))).toBeGreaterThanOrEqual(AA);
    expect(mkContrastRatio(token('primary', 'dark'), token('primary-subtle', 'dark'))).toBeLessThan(AA);
  });

  it('documents why calendar outside days do not use --mk-text-disabled', () => {
    expect(mkContrastRatio(token('text-disabled', 'light'), token('surface', 'light'))).toBeLessThan(AA);
    expect(mkContrastRatio(token('text-disabled', 'dark'), token('surface', 'dark'))).toBeLessThan(AA);
  });
});

/**
 * Presets re-declare the colour tokens, so they are held to the same pairs.
 * A preset that leaves a token out inherits the base value — `token()` then
 * fails loudly instead of silently testing the wrong colour, which is the
 * point: every pair below must be fully covered by the preset itself.
 */
for (const [preset, presetCss] of [
  ['momentum', momentumCss],
  ['glass', glassCss],
  ['emboss', embossCss],
] as const) {
  describe(`preset "${preset}" token contrast (WCAG AA)`, () => {
    for (const theme of ['light', 'dark'] as const) {
      for (const { text, bg, where } of PAIRS) {
        it(`${theme}: --mk-${text} on --mk-${bg} ≥ 4.5:1 (${where})`, () => {
          expect(
            mkContrastRatio(token(text, theme, presetCss), token(bg, theme, presetCss)),
          ).toBeGreaterThanOrEqual(AA);
        });
      }
      it(`${theme}: --mk-primary-contrast on --mk-primary ≥ 4.5:1 (solid button labels)`, () => {
        expect(
          mkContrastRatio(token('primary-contrast', theme, presetCss), token('primary', theme, presetCss)),
        ).toBeGreaterThanOrEqual(AA);
      });
      for (const tone of ['success', 'warning', 'danger', 'info'] as const) {
        it(`${theme}: --mk-${tone}-subtle-text on --mk-${tone}-subtle ≥ 4.5:1 (soft badges, alerts)`, () => {
          expect(
            mkContrastRatio(token(`${tone}-subtle-text`, theme, presetCss), token(`${tone}-subtle`, theme, presetCss)),
          ).toBeGreaterThanOrEqual(AA);
        });
      }
    }
  });
}

describe('solid buttons keep their label readable while they are hovered and pressed', () => {
  for (const [name, source] of [['glass', glassCss], ['emboss', embossCss]] as const) {
    for (const theme of ['light', 'dark'] as const) {
      for (const [tone, state] of [['primary', 'hover'], ['primary', 'active'], ['danger', 'hover'], ['success', 'hover'], ['warning', 'hover'], ['info', 'hover']]) {
        it(`${name}, ${theme}: ${tone}-${state}`, () => {
          expect(mkContrastRatio(token(`${tone}-contrast`, theme, source), token(`${tone}-${state}`, theme, source))).toBeGreaterThanOrEqual(AA);
        });
      }
    }
  }
});

describe('forced colours', () => {
  // The browser lays a Canvas plate under text, so a filled part must opt out
  // or its label is white on white.
  const forced = css.slice(css.lastIndexOf('@media (forced-colors: active)')).replace(/\/\*[^]*?\*\//g, '');
  for (const part of ['.mk-button--solid', '.mk-button-toggle--selected .mk-button-toggle__btn', '.mk-fab__button', '.mk-event-calendar__pill']) {
    it(`${part} keeps its label`, () => {
      const rule = [...forced.matchAll(/([^{}]+)\{([^}]*)\}/g)].find(
        ([, selector, body]) => selector.split(',').some((s) => s.trim() === part) && body.includes('forced-color-adjust: none'),
      );
      expect(rule?.[2]).toContain('color: HighlightText');
    });
  }
  it('tells empty stars from filled ones without colour', () => {
    expect(forced).toMatch(/\.mk-rating__star:not\(\.mk-rating__star--filled\) svg \{\s*fill: none/);
  });
});

describe('presets and people who turn motion down', () => {
  for (const [name, presetCss] of [['momentum', momentumCss], ['glass', glassCss]] as const) {
    it(`"${name}" sets the durations, so it also zeroes them for reduced motion`, () => {
      // Its selector outranks the `:root` zeros of the base theme.
      const zeroed = presetCss.match(/prefers-reduced-motion: reduce\)\s*\{\s*\[data-mk-preset[^{]*\{[^}]*--mk-duration-slow: 0ms/);
      expect(zeroed).not.toBeNull();
    });
  }
  it('"emboss" leaves the durations to the base theme', () => {
    expect(embossCss).not.toContain('--mk-duration-slow:');
  });
});

describe('a rating shows how many stars there are, not only the filled ones (3:1)', () => {
  for (const theme of ['light', 'dark'] as const) {
    it(`${theme}: outlines, empty and filled`, () => {
      const glass = (name: string) => token(name, theme, glassCss);
      const emboss = (name: string) => token(name, theme, embossCss);
      expect(mkContrastRatio(glass('glass-edge'), glass('surface'))).toBeGreaterThanOrEqual(3);
      expect(mkContrastRatio(glass('warning'), glass('surface'))).toBeGreaterThanOrEqual(3);
      expect(mkContrastRatio(emboss('border-strong'), emboss('surface'))).toBeGreaterThanOrEqual(3);
      expect(mkContrastRatio(emboss('warning'), emboss('surface'))).toBeGreaterThanOrEqual(3);
    });
  }
});

describe('the action of a snackbar, on the bar in the inverse colour', () => {
  for (const [name, source] of [['base', baseCss], ['momentum', momentumCss], ['glass', glassCss], ['emboss', embossCss]] as const) {
    for (const theme of ['light', 'dark'] as const) {
      it(`${name}, ${theme}`, () => {
        // color-mix(in srgb, primary 55%, text-inverse), see snackbar.scss
        const primary = token('primary', theme, source);
        const ink = token('text-inverse', theme, source).map((v, i) => primary[i] * 0.55 + v * 0.45) as unknown as MkRgb;
        expect(mkContrastRatio(ink, token('surface-inverse', theme, source))).toBeGreaterThanOrEqual(AA);
      });
    }
  }
});

describe('preset "emboss": what depth alone must not carry', () => {
  for (const theme of ['light', 'dark'] as const) {
    const at = (name: string) => token(name, theme, embossCss);
    for (const bg of ['surface', 'surface-2', 'emboss-float', 'emboss-thumb']) {
      for (const text of ['text', 'text-muted', 'primary-subtle-text']) {
        it(`${theme}: --mk-${text} on --mk-${bg}`, () => {
          expect(mkContrastRatio(at(text), at(bg))).toBeGreaterThanOrEqual(AA);
        });
      }
    }
    for (const tone of ['success', 'warning', 'danger', 'info']) {
      it(`${theme}: the label of a solid ${tone} button`, () => {
        expect(mkContrastRatio(at(`${tone}-contrast`), at(tone))).toBeGreaterThanOrEqual(AA);
      });
    }
    it(`${theme}: boxes to tick and chosen tracks stand out from the sheet (3:1)`, () => {
      expect(mkContrastRatio(at('border-strong'), at('surface'))).toBeGreaterThanOrEqual(3);
      expect(mkContrastRatio(at('primary'), at('surface-2'))).toBeGreaterThanOrEqual(3);
      expect(mkContrastRatio(at('focus-ring'), at('surface'))).toBeGreaterThanOrEqual(3);
    });
  }
});

/**
 * Text on glass has no fixed background: it is the tint over whatever scrolls
 * underneath. Luminance is extreme at the extremes, so a pair that holds over
 * a pure black AND a pure white backdrop holds over anything between them.
 * The sheen (a white gradient) is added at its strongest point.
 */
describe('preset "glass" text on the material (WCAG AA over any backdrop)', () => {
  const value = (name: string, theme: 'light' | 'dark'): string => {
    const all = [...glassCss.matchAll(new RegExp(`--mk-${name}:\\s*([^;]+);`, 'g'))];
    expect(all.length, `--mk-${name} declared`).toBeGreaterThan(0);
    return (theme === 'light' ? all[0] : all[all.length - 1])[1];
  };
  const over = (top: MkRgb, alpha: number, under: MkRgb): MkRgb => [
    top[0] * alpha + under[0] * (1 - alpha),
    top[1] * alpha + under[1] * (1 - alpha),
    top[2] * alpha + under[2] * (1 - alpha),
  ];
  const BLACK: MkRgb = [0, 0, 0];
  const WHITE: MkRgb = [255, 255, 255];

  it('does not gate the material on a negated prefers-reduced-transparency', () => {
    // Safari and Firefox do not know the feature, so `not (…)` is false there
    // and the whole block would be dropped.
    expect(glassCss).not.toMatch(/not \(prefers-reduced-transparency/);
  });

  it('makes panels solid for prefers-reduced-transparency, and never hides them', () => {
    const block = glassCss.slice(glassCss.lastIndexOf('(prefers-reduced-transparency: reduce)'));
    const rules = [...block.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
    const forMenus = rules.filter(([, selector]) => selector.includes('.mk-menu__panel'));
    expect(forMenus).toHaveLength(1);
    expect(forMenus[0][2]).toContain('background: var(--mk-surface)');
    expect(forMenus[0][2]).not.toContain('display');
  });

  it('keeps the sheen of a filled control out of the band its label sits in', () => {
    // White light over a tone lowers the contrast of a white label.
    const lit = [...value('glass-gel', 'light').matchAll(/rgba\(255, 255, 255, 0\) (\d+)%/g)].map((m) => +m[1]);
    expect(lit).toHaveLength(2);
    expect(lit[0]).toBeLessThanOrEqual(28);
    expect(lit[1]).toBeGreaterThanOrEqual(72);
  });

  for (const theme of ['light', 'dark'] as const) {
    for (const opacity of ['glass-opacity', 'glass-opacity-thick']) {
      for (const text of ['text', 'glass-text-muted', 'glass-danger-text']) {
        it(`${theme}: --mk-${text} at --mk-${opacity}`, () => {
          const alpha = parseFloat(value(opacity, theme)) / 100;
          const sheen = parseFloat(/rgba\(255, 255, 255, ([\d.]+)\)/.exec(value('glass-sheen', theme))![1]);
          const ink = token(text, theme, glassCss);
          for (const backdrop of [BLACK, WHITE]) {
            const glass = over(token('glass-tint', theme, glassCss), alpha, backdrop);
            expect(mkContrastRatio(ink, glass)).toBeGreaterThanOrEqual(AA);
            expect(mkContrastRatio(ink, over(WHITE, sheen, glass))).toBeGreaterThanOrEqual(AA);
          }
        });
      }
    }
    for (const text of ['text', 'glass-text-muted']) {
      it(`${theme}: --mk-${text} in a field recessed into a pane`, () => {
        const [, r, g, b, alpha] = /rgba\((\d+), (\d+), (\d+), ([\d.]+)\)/.exec(value('glass-field', theme))!;
        const fill = [r, g, b].map(Number) as unknown as MkRgb;
        const pane = parseFloat(value('glass-opacity', theme)) / 100;
        for (const backdrop of [BLACK, WHITE]) {
          const glass = over(token('glass-tint', theme, glassCss), pane, backdrop);
          expect(
            mkContrastRatio(token(text, theme, glassCss), over(fill, Number(alpha), glass)),
          ).toBeGreaterThanOrEqual(AA);
        }
      });
    }
    for (const text of ['text', 'glass-text-muted', 'primary-subtle-text', 'info', 'success-subtle-text', 'warning-subtle-text', 'danger-text']) {
      it(`${theme}: --mk-${text} in code on a pane`, () => {
        const [, r, g, b, alpha] = /rgba\((\d+), (\d+), (\d+), ([\d.]+)\)/.exec(value('glass-code', theme))!;
        const fill = [r, g, b].map(Number) as unknown as MkRgb;
        const ink = token(text, theme, glassCss);
        const pane = parseFloat(value('glass-opacity', theme)) / 100;
        for (const backdrop of [BLACK, WHITE]) {
          const glass = over(token('glass-tint', theme, glassCss), pane, backdrop);
          expect(mkContrastRatio(ink, over(fill, Number(alpha), glass))).toBeGreaterThanOrEqual(AA);
        }
      });
    }
    it(`${theme}: --mk-text-inverse on a tooltip and a snackbar`, () => {
      for (const backdrop of [BLACK, WHITE]) {
        const fill = over(token('surface-inverse', theme, glassCss), 0.84, backdrop);
        expect(mkContrastRatio(token('text-inverse', theme, glassCss), fill)).toBeGreaterThanOrEqual(AA);
      }
    });
    const POOLS = ['glass-ambient-1', 'glass-ambient-2', 'glass-ambient-3', 'glass-ambient-4'];
    for (const pool of POOLS) {
      for (const text of ['text-subtle', 'danger-text', 'primary-subtle-text']) {
        it(`${theme}: --mk-${text} on the --mk-${pool} page glow`, () => {
          expect(
            mkContrastRatio(token(text, theme, glassCss), token(pool, theme, glassCss)),
          ).toBeGreaterThanOrEqual(AA);
        });
      }
    }
    for (const tone of ['primary', 'success', 'warning', 'danger', 'info', 'neutral']) {
      it(`${theme}: a soft ${tone} button, translucent over the page, its glow and a card`, () => {
        const alpha = parseFloat(value('glass-control-opacity', theme)) / 100;
        for (const under of ['bg', 'surface', ...POOLS]) {
          const fill = over(token(`${tone}-subtle`, theme, glassCss), alpha, token(under, theme, glassCss));
          expect(
            mkContrastRatio(token(`${tone}-subtle-text`, theme, glassCss), fill),
            `over --mk-${under}`,
          ).toBeGreaterThanOrEqual(AA);
        }
      });
    }
  }
});
