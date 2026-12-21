/**
 * How far glass bends what is under it, as a share of the maximum: 1 at the
 * rim, 0 where the bezel meets the flat top. Snell's law for one refraction,
 * air to glass (n = 1.5), on a squircle-shaped edge.
 */
export function bend(t: number): number {
  if (t >= 1) return 0;
  const at = Math.max(t, 0.004);
  const rest = 1 - at;
  const height = Math.pow(1 - rest ** 4, 0.25);
  const slope = rest ** 3 / height ** 3;
  const incoming = Math.atan(slope);
  const refracted = Math.asin(Math.sin(incoming) / 1.5);
  // the ray travels through the glass that is under this point
  return height * Math.tan(incoming - refracted);
}

const PEAK = Math.max(...Array.from({ length: 200 }, (_, i) => bend(i / 200)));

/** Red carries x, green carries y, 128 is "stay where you are". */
export type Pixel = readonly [number, number];
const encode = (x: number, y: number): Pixel => [128 + x * 127, 128 + y * 127];

/** The top-left corner of a pane, `x` and `y` in px from its outer corner. */
export function cornerPixel(x: number, y: number, radius: number, bezel: number): Pixel {
  if (x < radius && y < radius) {
    const [dx, dy] = [radius - x, radius - y];
    const distance = Math.hypot(dx, dy);
    const inside = radius - distance;
    if (inside < 0 || distance === 0) return encode(0, 0);
    const amount = bend(inside / bezel) / PEAK;
    return encode((dx / distance) * amount, (dy / distance) * amount);
  }
  return x < y ? encode(bend(x / bezel) / PEAK, 0) : encode(0, bend(y / bezel) / PEAK);
}

/** A round magnifier; `x` and `y` run from -1 to 1. Returns shares of `loupeReach`. */
export function loupePixel(x: number, y: number, zoom: number): Pixel {
  const distance = Math.hypot(x, y);
  if (distance >= 1 || distance === 0) return encode(0, 0);
  // an even zoom in the middle that lets go near the rim, where the edge bends hard
  const pull = (1 - 1 / zoom) * (1 - distance ** 6) + 0.55 * Math.max(0, (distance - 0.84) / 0.16) ** 2;
  return encode(-x * pull, -y * pull);
}
