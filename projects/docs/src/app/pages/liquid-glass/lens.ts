import { isPlatformBrowser } from '@angular/common';
import {
  DOCUMENT,
  DestroyRef,
  Directive,
  ElementRef,
  PLATFORM_ID,
  afterRenderEffect,
  inject,
  input,
  signal,
} from '@angular/core';
import { cornerPixel, loupePixel, type Pixel } from './lens-optics';

const SVG = 'http://www.w3.org/2000/svg';
/** Map pixels per CSS pixel. */
const DENSITY = 2;
let serial = 0;

export interface LensOptions {
  /** The furthest a pixel moves, px. 0 switches the lens off. */
  readonly depth: number;
  /** Width of the bent edge, px. */
  readonly bezel: number;
  /** How far the colours split at the edge, 0 to 1. */
  readonly split: number;
  /** Blur of what is behind, px. */
  readonly blur: number;
  /** A round magnifier instead of a pane. */
  readonly zoom?: number;
}

/** Whether this browser draws the bend, and the person wants see-through panes at all. */
export function canBend(view: Window): boolean {
  if (!/(Chrome|Chromium|Edg)\//.test(view.navigator.userAgent)) return false;
  const solid = ['(prefers-reduced-transparency: reduce)', '(prefers-contrast: more)', '(forced-colors: active)'];
  return !solid.some((query) => view.matchMedia?.(query).matches);
}

/**
 * EXPERIMENT, lives in the docs only: a pane that bends the live page behind
 * it, through an SVG filter in `backdrop-filter`. Only Chromium draws that;
 * elsewhere the directive does nothing and the pane keeps the look the preset
 * gives it.
 *
 * The displacement map is cut in nine, like a border image: four corners and
 * four edges that stretch. Resizing the pane moves the pieces and never
 * computes a new map, so a pane can morph at full speed.
 */
@Directive({ selector: '[docsLens]' })
export class DocsLens {
  readonly docsLens = input.required<LensOptions | null>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private readonly size = signal({ w: 0, h: 0 }, { equal: (a, b) => a.w === b.w && a.h === b.h });
  private readonly maps = new Map<string, string>();
  private svg?: SVGSVGElement;

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    const view = this.document.defaultView;
    if (!view || !canBend(view) || typeof ResizeObserver === 'undefined') return;

    const measure = () => this.size.set({ w: this.host.offsetWidth, h: this.host.offsetHeight });
    const observer = new ResizeObserver(measure);
    observer.observe(this.host);
    afterRenderEffect(() => this.draw(this.docsLens(), this.size()));
    inject(DestroyRef).onDestroy(() => {
      observer.disconnect();
      this.svg?.remove();
    });
  }

  private draw(options: LensOptions | null, { w, h }: { w: number; h: number }): void {
    const { style } = this.host;
    if (!options || !(options.depth > 0) || w < 8 || h < 8) {
      style.removeProperty('backdrop-filter');
      this.svg?.remove();
      this.svg = undefined;
      return;
    }
    // A new id each time: engines cache a filter's output by its id.
    const id = `docs-lens-${++serial}`;
    const filter = this.el('filter', {
      id,
      filterUnits: 'userSpaceOnUse',
      primitiveUnits: 'userSpaceOnUse',
      'color-interpolation-filters': 'sRGB',
      x: 0,
      y: 0,
      width: w,
      height: h,
    });
    const pieces = options.zoom ? this.loupe(w, h, options.zoom) : this.pane(w, h, options.bezel);
    filter.append(this.el('feFlood', { 'flood-color': 'rgb(128,128,128)', result: 'p' }));
    const merge = this.el('feMerge', { result: 'map' });
    merge.append(this.el('feMergeNode', { in: 'p' }));
    pieces.forEach(([href, x, y, width, height], i) => {
      if (width <= 0 || height <= 0) return;
      filter.append(this.el('feImage', { href, x, y, width, height, preserveAspectRatio: 'none', result: `p${i}` }));
      merge.append(this.el('feMergeNode', { in: `p${i}` }));
    });
    filter.append(merge);
    this.displace(filter, options);

    const svg = this.el('svg', { width: 0, height: 0, 'aria-hidden': 'true' });
    svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
    svg.append(filter);
    this.document.body.append(svg);
    style.setProperty('backdrop-filter', `url(#${id}) blur(${options.blur}px) saturate(140%)`);
    this.svg?.remove();
    this.svg = svg;
  }

  /** One pass, or three with the colours pulled apart. */
  private displace(filter: SVGFilterElement, { depth, split }: LensOptions): void {
    const pass = (scale: number, result: string) =>
      this.el('feDisplacementMap', {
        in: 'SourceGraphic',
        in2: 'map',
        // the map reaches half the scale to either side
        scale: scale * 2,
        xChannelSelector: 'R',
        yChannelSelector: 'G',
        result,
      });
    if (split <= 0) {
      filter.append(pass(depth, 'bent'));
      return;
    }
    const channels = [
      ['r', 1 + split * 0.3, '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0'],
      ['g', 1, '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0'],
      ['b', 1 - split * 0.3, '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0'],
    ] as const;
    for (const [name, factor, values] of channels) {
      filter.append(
        pass(depth * factor, `${name}-bent`),
        this.el('feColorMatrix', { in: `${name}-bent`, type: 'matrix', values, result: name }),
      );
    }
    filter.append(
      this.el('feBlend', { in: 'r', in2: 'g', mode: 'screen', result: 'rg' }),
      this.el('feBlend', { in: 'rg', in2: 'b', mode: 'screen' }),
    );
  }

  private pane(w: number, h: number, wantedBezel: number): Piece[] {
    const most = Math.floor(Math.min(w, h) / 2);
    const css = parseFloat(getComputedStyle(this.host).borderTopLeftRadius) || 0;
    const radius = Math.min(css, most);
    const bezel = Math.min(wantedBezel, most);
    const c = Math.max(1, Math.ceil(Math.max(radius, bezel)));
    const n = c * DENSITY;
    const at = (x: number, y: number) => cornerPixel((x + 0.5) / DENSITY, (y + 0.5) / DENSITY, radius, bezel);
    const flip = ([r, g]: Pixel, x: boolean, y: boolean): Pixel => [x ? 256 - r : r, y ? 256 - g : g];
    const corner = (right: boolean, bottom: boolean) =>
      this.image(`c${+right}${+bottom}r${radius}b${bezel}`, n, n, (x, y) =>
        flip(at(right ? n - 1 - x : x, bottom ? n - 1 - y : y), right, bottom),
      );
    // An edge is the corner's far side, one pixel deep, stretched along the pane.
    const side = (right: boolean) =>
      this.image(`x${+right}b${bezel}c${c}`, n, 1, (x) =>
        flip(cornerPixel(((right ? n - 1 - x : x) + 0.5) / DENSITY, 1e4, 0, bezel), right, false),
      );
    const lid = (bottom: boolean) =>
      this.image(`y${+bottom}b${bezel}c${c}`, 1, n, (_, y) =>
        flip(cornerPixel(1e4, ((bottom ? n - 1 - y : y) + 0.5) / DENSITY, 0, bezel), false, bottom),
      );
    return [
      [side(false), 0, c, c, h - 2 * c],
      [side(true), w - c, c, c, h - 2 * c],
      [lid(false), c, 0, w - 2 * c, c],
      [lid(true), c, h - c, w - 2 * c, c],
      [corner(false, false), 0, 0, c, c],
      [corner(true, false), w - c, 0, c, c],
      [corner(false, true), 0, h - c, c, c],
      [corner(true, true), w - c, h - c, c, c],
    ];
  }

  private loupe(w: number, h: number, zoom: number): Piece[] {
    const [nw, nh] = [w * DENSITY, h * DENSITY];
    const href = this.image(`z${zoom}w${w}h${h}`, nw, nh, (x, y) =>
      loupePixel((2 * (x + 0.5)) / nw - 1, (2 * (y + 0.5)) / nh - 1, zoom),
    );
    return [[href, 0, 0, w, h]];
  }

  private image(key: string, w: number, h: number, pixel: (x: number, y: number) => Pixel): string {
    const known = this.maps.get(key);
    if (known) return known;
    const canvas = this.document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const context = canvas.getContext('2d')!;
    const image = context.createImageData(w, h);
    for (let y = 0, i = 0; y < h; y++) {
      for (let x = 0; x < w; x++, i += 4) {
        const [r, g] = pixel(x, y);
        image.data[i] = r;
        image.data[i + 1] = g;
        image.data[i + 2] = 128;
        image.data[i + 3] = 255;
      }
    }
    context.putImageData(image, 0, 0);
    if (this.maps.size > 64) this.maps.clear();
    const url = canvas.toDataURL();
    this.maps.set(key, url);
    return url;
  }

  private el<K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number>) {
    const node = this.document.createElementNS(SVG, name) as SVGElementTagNameMap[K];
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
    return node;
  }
}

/** Image, x, y, width, height. */
type Piece = readonly [string, number, number, number, number];
