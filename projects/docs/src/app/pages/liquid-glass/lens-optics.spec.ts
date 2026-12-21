import { bend, cornerPixel, loupePixel } from './lens-optics';

describe('lens optics', () => {
  it('bends most near the rim and not at all on the flat top', () => {
    expect(bend(1)).toBe(0);
    expect(bend(0.1)).toBeGreaterThan(bend(0.5));
    expect(bend(0.5)).toBeGreaterThan(bend(0.95));
  });

  it('samples from further inside the pane, along the normal', () => {
    const [x, y] = cornerPixel(1, 90, 40, 20); // the left side, below the corner
    expect(x).toBeGreaterThan(128);
    expect(y).toBe(128);
    const [cx, cy] = cornerPixel(13, 13, 40, 20); // on the corner's diagonal
    expect(cx).toBeGreaterThan(128);
    expect(cx).toBeCloseTo(cy);
  });

  it('leaves pixels outside the rounded corner alone', () => {
    expect(cornerPixel(1, 1, 40, 20)).toEqual([128, 128]);
  });

  it('magnifies towards the centre of the loupe', () => {
    expect(loupePixel(0, 0, 1.5)).toEqual([128, 128]);
    expect(loupePixel(0.5, 0, 1.5)[0]).toBeLessThan(128);
    expect(loupePixel(-0.5, 0, 1.5)[0]).toBeGreaterThan(128);
    for (let x = -1; x <= 1; x += 0.05) {
      const [r] = loupePixel(x, 0, 2);
      expect(r).toBeGreaterThanOrEqual(0);
      expect(r).toBeLessThanOrEqual(255);
    }
  });
});
