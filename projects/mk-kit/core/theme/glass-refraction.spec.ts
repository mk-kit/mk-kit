import { describe, expect, it } from 'vitest';
import { mkLensMap } from './glass-refraction';

describe('mkLensMap', () => {
  const W = 80;
  const H = 32;
  const map = mkLensMap(W, H, 16, 10);
  const at = (x: number, y: number) => {
    const i = (y * W + x) * 4;
    return { dx: map[i] - 128, dy: map[i + 1] - 128, a: map[i + 3] };
  };

  it('leaves the flat middle alone', () => {
    expect(at(40, 16)).toEqual({ dx: 0, dy: 0, a: 255 });
  });

  it('bends the bezel towards the middle, most just inside the rim', () => {
    // top side: sample from further down
    expect(at(40, 2).dy).toBeGreaterThan(60);
    expect(at(40, 2).dx).toBe(0);
    expect(at(40, 6).dy).toBeLessThan(at(40, 2).dy);
    // the outline itself stays put, so its anti-aliasing survives
    expect(at(40, 0).dy).toBeLessThan(at(40, 2).dy / 2);
    // bottom side mirrors it
    expect(at(40, H - 3).dy).toBe(-at(40, 2).dy);
    // the caps push inwards
    expect(at(2, 16).dx).toBeGreaterThan(60);
    expect(at(W - 3, 15).dx).toBeLessThan(-60);
  });

  it('is neutral outside the rounded corners', () => {
    expect(at(0, 0)).toEqual({ dx: 0, dy: 0, a: 255 });
  });
});
