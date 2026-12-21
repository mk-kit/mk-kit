import { springEasing } from './spring';

const values = (css: string) => css.slice('linear('.length, -1).split(', ').map(Number);

describe('springEasing', () => {
  it('starts at 0 and rests at 1', () => {
    for (const bounce of [0, 0.2, 0.6, 5]) {
      const v = values(springEasing(bounce));
      expect(v[0]).toBe(0);
      expect(v.at(-1)).toBe(1);
      expect(Math.abs(v.at(-2)! - 1)).toBeLessThan(0.02);
      expect(v.every(Number.isFinite)).toBe(true);
    }
  });

  it('overshoots only when it bounces, and more the more it does', () => {
    const peak = (bounce: number) => Math.max(...values(springEasing(bounce)));
    expect(peak(0)).toBeLessThanOrEqual(1);
    expect(peak(0.35)).toBeGreaterThan(1.02);
    expect(peak(0.6)).toBeGreaterThan(peak(0.35));
  });
});
