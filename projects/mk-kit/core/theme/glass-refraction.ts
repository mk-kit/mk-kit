import {
  DOCUMENT,
  DestroyRef,
  PLATFORM_ID,
  inject,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
  type EnvironmentProviders,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

/** Tracks whose lens bends what it passes over. In-flow controls only: a filter on a floating bar would cut its shadow and its backdrop. */
const TRACKS = '.mk-segmented, .mk-button-toggle-group, .mk-tabs__list';
const SVG = 'http://www.w3.org/2000/svg';
/** Room around the track for shadows and focus rings, which the filter would cut off otherwise. */
const MARGIN = 24;
/** A move is over when the lens has stood still for this many frames; no move lasts longer than the limit. */
const STILL_FRAMES = 4;
const LIMIT_MS = 4000;

/**
 * The displacement map of one lens: neutral grey in the flat middle, and in the
 * bezel a shift towards the middle that grows to the rim, as a convex edge of
 * glass bends what is under it. Red carries x, green carries y.
 *
 * Exported for tests; not part of the public API.
 */
export function mkLensMap(
  width: number,
  height: number,
  radius: number,
  bezel: number,
  edge = 1.5,
): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4);
  const hx = width / 2;
  const hy = height / 2;
  const r = Math.min(radius, hx, hy);
  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      // a rounded rectangle's signed distance, from the pixel's centre
      const x = px + 0.5 - hx;
      const y = py + 0.5 - hy;
      const qx = Math.abs(x) - (hx - r);
      const qy = Math.abs(y) - (hy - r);
      const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
      const inside = -(outside + Math.min(Math.max(qx, qy), 0) - r);
      let dx = 0;
      let dy = 0;
      if (inside >= 0 && inside < bezel) {
        // the outward normal: along the corner's radius, or straight out of the nearer side
        let nx: number;
        let ny: number;
        if (qx > 0 && qy > 0) {
          nx = (qx / outside) * Math.sign(x);
          ny = (qy / outside) * Math.sign(y);
        } else if (qx > qy) {
          nx = Math.sign(x);
          ny = 0;
        } else {
          nx = 0;
          ny = Math.sign(y);
        }
        // steep at the rim, flat where the bezel meets the top of the glass; the outline itself
        // (its last `edge` pixels) stays where it is, or its anti-aliasing would turn into steps
        const t = 1 - inside / bezel;
        const hold = Math.min(inside / edge, 1);
        const bend = t * t * hold * hold * (3 - 2 * hold);
        dx = -nx * bend;
        dy = -ny * bend;
      }
      const i = (py * width + px) * 4;
      data[i] = 128 + dx * 127;
      data[i + 1] = 128 + dy * 127;
      data[i + 2] = 128;
      data[i + 3] = 255;
    }
  }
  return data;
}

export interface MkGlassRefractionOptions {
  /**
   * Run in every engine. By default only Chromium-based browsers get the
   * effect: it is the one engine it has been checked in. WebKit and Gecko
   * render the same filter by the book, but until that is confirmed on real
   * devices they keep the plain lens.
   */
  everywhere?: boolean;
}

/**
 * Refraction for the `glass` preset: while the lens of a segmented control or
 * of pill tabs travels, the labels it passes over bend at its rim, as under a
 * drop of glass. Purely decorative.
 *
 * The filter is on the control only while its lens moves, so text at rest is
 * drawn as sharply as ever and nothing costs anything until someone chooses
 * another segment. It bends the control's own pixels (an SVG displacement map
 * through `filter`); no `backdrop-filter` is involved. Chromium only unless
 * you pass `{ everywhere: true }`. Nothing happens without the preset, in high contrast, or for
 * people who prefer reduced motion.
 *
 * ```ts
 * bootstrapApplication(App, { providers: [provideMkGlassRefraction()] });
 * ```
 */
export function provideMkGlassRefraction(options: MkGlassRefractionOptions = {}): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideEnvironmentInitializer(() => {
      if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
      const document = inject(DOCUMENT);
      const view = document.defaultView;
      if (!view || typeof MutationObserver === 'undefined' || !view.requestAnimationFrame) return;

      if (!options.everywhere && !/(Chrome|Chromium|Edg)\//.test(view.navigator.userAgent)) return;

      const still = view.matchMedia?.('(prefers-reduced-motion: reduce)');
      const maps = new Map<string, string>();
      const running = new Map<HTMLElement, () => void>();
      let defs: SVGDefsElement | undefined;
      let serial = 0;

      const mapUrl = (cssW: number, cssH: number, cssRadius: number, cssBezel: number): string | null => {
        // in device pixels, or the bend would show the steps of a coarser grid
        const k = Math.min(Math.max(view.devicePixelRatio || 1, 1), 3);
        const [w, h, radius, bezel] = [cssW, cssH, cssRadius, cssBezel].map((v) => Math.round(v * k));
        const key = `${w}x${h}r${radius}b${bezel}`;
        let url = maps.get(key);
        if (url === undefined) {
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const context = canvas.getContext('2d');
          if (!context) return null;
          const image = context.createImageData(w, h);
          image.data.set(mkLensMap(w, h, radius, bezel, 1.5 * k));
          context.putImageData(image, 0, 0);
          url = canvas.toDataURL();
          if (maps.size > 24) maps.clear();
          maps.set(key, url);
        }
        return url;
      };

      const el = <K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number>) => {
        const node = document.createElementNS(SVG, name) as SVGElementTagNameMap[K];
        for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
        return node;
      };

      const refract = (track: HTMLElement) => {
        if (running.has(track)) return; // the loop already follows the lens
        if (still?.matches || !track.matches(TRACKS)) return;
        if (!track.closest('[data-mk-preset="glass"]') || track.closest('[data-mk-contrast="high"]')) return;

        const lens = view.getComputedStyle(track, '::before');
        const box = () => {
          const left = parseFloat(lens.left);
          const top = parseFloat(lens.top);
          const width = track.clientWidth - left - parseFloat(lens.right);
          const height = track.clientHeight - top - parseFloat(lens.bottom);
          // The lens is pinched on its way. A map of its full box would bend the
          // outline of the lens itself.
          const [sx, sy = sx] = lens.scale === 'none' || !lens.scale ? [1] : lens.scale.split(' ').map(Number);
          return {
            x: left + track.clientLeft + (width * (1 - sx)) / 2,
            y: top + track.clientTop + (height * (1 - sy)) / 2,
            width: width * sx,
            height: height * sy,
          };
        };
        const first = box();
        if (!(first.width > 0 && first.height > 0) || lens.content === 'none') return;

        // The map is made for the lens at rest (its size in the published
        // variables); on the way it is stretched with the lens.
        const restW = Math.round(parseFloat(track.style.getPropertyValue('--mk-lens-w')) || first.width);
        const restH = Math.round(parseFloat(track.style.getPropertyValue('--mk-lens-h')) || first.height);
        const radius = Math.min(parseFloat(lens.borderTopLeftRadius) || 0, restH / 2, restW / 2);
        const bezel = Math.max(4, Math.min(restH * 0.42, 16));
        const url = mapUrl(restW, restH, Math.round(radius), Math.round(bezel));
        if (!url) return;

        if (!defs) {
          const svg = el('svg', { width: 0, height: 0, 'aria-hidden': 'true', focusable: 'false' });
          svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
          defs = svg.appendChild(el('defs', {}));
          document.body.appendChild(svg);
        }
        const region = {
          x: -MARGIN,
          y: -MARGIN,
          width: track.offsetWidth + 2 * MARGIN,
          height: track.offsetHeight + 2 * MARGIN,
        };
        let filter: SVGFilterElement | undefined;
        let image: SVGFEImageElement | undefined;
        // A new filter for every frame: WebKit keeps the output of a filter it
        // has already drawn, so moving the map inside one would not show.
        const draw = (at: { x: number; y: number; width: number; height: number }) => {
          const next = el('filter', {
            id: `mk-glass-lens-${++serial}`,
            filterUnits: 'userSpaceOnUse',
            primitiveUnits: 'userSpaceOnUse',
            'color-interpolation-filters': 'sRGB',
            ...region,
          });
          next.appendChild(el('feFlood', { 'flood-color': 'rgb(128,128,128)', result: 'flat' }));
          image = next.appendChild(
            el('feImage', { ...at, preserveAspectRatio: 'none', result: 'lens' }),
          );
          image.setAttribute('href', url);
          const merge = next.appendChild(el('feMerge', { result: 'map' }));
          merge.appendChild(el('feMergeNode', { in: 'flat' }));
          merge.appendChild(el('feMergeNode', { in: 'lens' }));
          next.appendChild(
            el('feDisplacementMap', {
              in: 'SourceGraphic',
              in2: 'map',
              scale: bezel,
              xChannelSelector: 'R',
              yChannelSelector: 'G',
              result: 'bent',
            }),
          );
          // The map moves whole pixels. A hair of blur, under the lens only,
          // takes the steps off the bent strokes.
          next.appendChild(el('feGaussianBlur', { in: 'bent', stdDeviation: 0.4, ...at, result: 'soft' }));
          const out = next.appendChild(el('feMerge', {}));
          out.appendChild(el('feMergeNode', { in: 'bent' }));
          out.appendChild(el('feMergeNode', { in: 'soft' }));
          defs!.appendChild(next);
          track.style.filter = `url(#${next.id})`;
          filter?.remove();
          filter = next;
        };

        let frame = 0;
        let last = first;
        let stillFor = 0;
        const started = view.performance.now();
        const stop = () => {
          view.cancelAnimationFrame(frame);
          track.style.removeProperty('filter');
          filter?.remove();
          running.delete(track);
        };
        const tick = () => {
          if (!track.isConnected) return stop();
          const at = box();
          const moved =
            Math.abs(at.x - last.x) + Math.abs(at.y - last.y) + Math.abs(at.width - last.width) + Math.abs(at.height - last.height) > 0.05;
          stillFor = moved ? 0 : stillFor + 1;
          if (stillFor >= STILL_FRAMES || view.performance.now() - started > LIMIT_MS) return stop();
          if (moved || !filter) draw(at);
          last = at;
          frame = view.requestAnimationFrame(tick);
        };
        running.set(track, stop);
        draw(first);
        frame = view.requestAnimationFrame(tick);
      };

      const observer = new MutationObserver((records) => {
        for (const record of records) {
          if (record.target instanceof view.HTMLElement) refract(record.target);
        }
      });
      observer.observe(document.documentElement, {
        subtree: true,
        attributes: true,
        attributeFilter: ['data-mk-lens-beat'],
      });

      inject(DestroyRef).onDestroy(() => {
        observer.disconnect();
        for (const stop of Array.from(running.values())) stop();
        defs?.ownerSVGElement?.remove();
      });
    }),
  ]);
}
