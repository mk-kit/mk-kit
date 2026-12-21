/**
 * Moving pictures to put behind glass, one fragment shader each. Written for
 * this page from textbook parts: value noise, domain warping, Voronoi cells.
 */
const HEAD = `
precision highp float;
uniform vec2 size;
uniform vec2 mouse; // 0..1, y up
uniform float t;
uniform float dark;

const vec3 INK = vec3(0.09, 0.08, 0.12);
const vec3 BLUE = vec3(0.15, 0.26, 0.79);
const vec3 SKY = vec3(0.56, 0.78, 0.91);
const vec3 RED = vec3(0.89, 0.27, 0.17);
const vec3 AMBER = vec3(0.91, 0.66, 0.11);
const vec3 GREEN = vec3(0.12, 0.48, 0.35);
const vec3 PINK = vec3(0.94, 0.56, 0.69);
const vec3 CREAM = vec3(0.93, 0.88, 0.78);

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
vec2 hash2(vec2 p) {
  return vec2(hash(p), hash(p + 17.17));
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1, 0)), f.x),
    mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x),
    f.y);
}
float fbm(vec2 p) {
  float sum = 0.0, part = 0.5;
  for (int i = 0; i < 4; i++) {
    sum += part * noise(p);
    p = p * 2.03 + 11.7;
    part *= 0.5;
  }
  return sum;
}
vec2 at() {
  return (gl_FragCoord.xy - 0.5 * size) / min(size.x, size.y);
}
vec2 hand() {
  return (mouse - 0.5) * size / min(size.x, size.y);
}
`;

/** Folds the plane over itself, a little more around the pointer. */
const FOLD = `
vec2 fold(vec2 p, float pace) {
  vec2 d = p - hand() * 1.6;
  p += d * exp(-dot(d, d) * 3.0) * 0.5;
  for (float i = 1.0; i < 6.0; i++) {
    p.x += 0.62 / i * sin(i * 1.7 * p.y + t * pace + i * 1.3);
    p.y += 0.62 / i * cos(i * 1.5 * p.x + t * pace * 0.8 + i * 2.1);
  }
  return p;
}
`;

export const SHADERS = {
  paint: `${HEAD}${FOLD}
void main() {
  vec2 p = fold(at() * 1.5, 0.35);
  float a = sin(p.x * 1.3) * 0.5 + 0.5;
  float b = sin(p.y * 1.7 + 1.0) * 0.5 + 0.5;
  vec3 c = mix(BLUE, PINK, smoothstep(0.25, 0.6, a));
  c = mix(c, AMBER, smoothstep(0.55, 0.8, b));
  c = mix(c, RED, smoothstep(0.75, 0.95, a * b + 0.25 * b));
  c = mix(c, SKY, smoothstep(0.72, 0.98, (1.0 - a) * (1.0 - b) + 0.3 * (1.0 - a)));
  gl_FragColor = vec4(c * mix(1.0, 0.72, dark), 1.0);
}`,

  chrome: `${HEAD}${FOLD}
void main() {
  vec2 p = fold(at() * 1.25, 0.28);
  float h = sin(p.x + p.y) * 0.5 + 0.5;
  float band = sin(h * 9.0 + p.x) * 0.5 + 0.5;
  float light = mix(0.06, 0.78, pow(band, 1.7)) + 0.5 * pow(band, 14.0);
  vec3 c = light * mix(vec3(0.82, 0.88, 1.0), vec3(1.0, 0.95, 0.9), h);
  gl_FragColor = vec4(c * mix(1.0, 0.7, dark), 1.0);
}`,

  cells: `${HEAD}
void main() {
  vec2 p = at() * 3.2;
  vec2 d = p - hand() * 3.2;
  p += d * exp(-dot(d, d) * 0.9) * 0.55;
  vec2 cell = floor(p), f = fract(p), id = vec2(0);
  float first = 9.0, second = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 n = vec2(x, y);
    vec2 seed = hash2(cell + n);
    float r = length(n + 0.5 + 0.42 * sin(t * 0.6 + 6.283 * seed) - f);
    if (r < first) { second = first; first = r; id = seed; }
    else if (r < second) second = r;
  }
  float k = id.x * 6.0;
  vec3 c = k < 1.0 ? BLUE : k < 2.0 ? RED : k < 3.0 ? AMBER : k < 4.0 ? GREEN : k < 5.0 ? PINK : SKY;
  c *= 1.12 - 0.5 * first;
  c = mix(INK, c, smoothstep(0.03, 0.07, second - first));
  gl_FragColor = vec4(c * mix(1.0, 0.75, dark), 1.0);
}`,

  tunnel: `${HEAD}
float ring(float a, float depth, float parts) {
  float x = a * parts, i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(noise(vec2(mod(i, parts) * 7.3, depth)), noise(vec2(mod(i + 1.0, parts) * 7.3, depth)), f);
}
void main() {
  vec2 p = at() - hand() * 0.35;
  float r = length(p) + 0.001;
  float a = atan(p.y, p.x) / 6.28318 + 0.5;
  float depth = 0.55 / r + t * 1.1;
  float rays = pow(ring(a, depth, 56.0), 3.0) * 1.9;
  float wide = ring(a, depth * 0.45 + 9.0, 14.0);
  vec3 c = mix(INK, BLUE, smoothstep(0.2, 0.75, wide));
  c = mix(c, GREEN * 1.3, smoothstep(0.55, 0.9, wide));
  c += rays * mix(SKY, AMBER, ring(a, 3.0, 9.0));
  c *= smoothstep(0.0, 0.32, r);
  gl_FragColor = vec4(c * mix(1.0, 0.8, dark), 1.0);
}`,

  grid: `${HEAD}
void main() {
  vec2 p = at(), d = p - hand();
  p -= d * exp(-dot(d, d) * 9.0) * 0.55;
  p += 0.035 * vec2(sin(p.y * 7.0 + t * 0.7), cos(p.x * 6.0 + t * 0.6));
  vec3 c = mix(BLUE * 0.7, RED, smoothstep(0.35, 0.7, fbm(p * 1.6 + t * 0.06)));
  c = mix(c, AMBER, smoothstep(0.5, 0.8, fbm(p * 1.4 - t * 0.05 + 8.0)));
  vec2 g = abs(fract(p * 11.0) - 0.5);
  float px = 11.0 / min(size.x, size.y);
  float line = smoothstep(0.5 - 2.2 * px, 0.5 - 0.7 * px, max(g.x, g.y));
  c = mix(c, CREAM, line * 0.9);
  gl_FragColor = vec4(c * mix(1.0, 0.75, dark), 1.0);
}`,

  mist: `${HEAD}
void main() {
  vec2 p = at() * 0.9 + (mouse - 0.5) * 0.12;
  float a = fbm(p * 1.5 + vec2(t * 0.05, 0.0));
  float b = fbm(p * 1.8 + a * 1.6 - vec2(0.0, t * 0.04));
  vec3 light = mix(vec3(0.80, 0.86, 0.96), vec3(0.93, 0.87, 0.95), smoothstep(0.3, 0.65, a));
  light = mix(light, vec3(0.98, 0.94, 0.88), smoothstep(0.45, 0.8, b));
  vec3 night = mix(vec3(0.05, 0.07, 0.13), vec3(0.13, 0.11, 0.24), smoothstep(0.3, 0.65, a));
  night = mix(night, vec3(0.06, 0.20, 0.25), smoothstep(0.45, 0.8, b));
  gl_FragColor = vec4(mix(light, night, dark), 1.0);
}`,
} as const;

export const VERTEX = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }';
