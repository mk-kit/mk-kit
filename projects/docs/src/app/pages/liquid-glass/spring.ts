/**
 * A spring as a CSS `linear()` easing. `bounce` 0 settles without overshoot;
 * 0.6 rings a few times. The curve always rests at 1 when the time is up.
 */
export function springEasing(bounce: number, steps = 32): string {
  const damping = 1 - Math.min(Math.max(bounce, 0), 0.6);
  // the envelope is down to about 0.4% at the end
  const omega = 5.5 / damping;
  const points: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let value: number;
    if (damping >= 0.999) {
      value = 1 - Math.exp(-omega * 1.4 * t) * (1 + omega * 1.4 * t);
    } else {
      const ringing = omega * Math.sqrt(1 - damping * damping);
      value =
        1 -
        Math.exp(-damping * omega * t) *
          (Math.cos(ringing * t) + ((damping * omega) / ringing) * Math.sin(ringing * t));
    }
    points.push(String(i === steps ? 1 : Math.round(value * 1000) / 1000));
  }
  return `linear(${points.join(', ')})`;
}
