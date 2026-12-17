import { DOCUMENT, DestroyRef, afterRenderEffect, inject } from '@angular/core';

/**
 * Publishes where the selected item of a track sits, so a theme can slide one
 * indicator from choice to choice instead of repainting the items.
 *
 * Sets `--mk-lens-x`, `--mk-lens-y`, `--mk-lens-w`, `--mk-lens-h` (px, from the
 * track's padding box) and the `data-mk-lens` attribute on the track. The
 * attribute is missing while nothing is selected or the track is not laid out,
 * so a theme can fall back to a static fill. Re-measured when the selection
 * changes, when the track or anything in it resizes (a longer label pushes its
 * neighbours along) and when the page flips between LTR and RTL.
 *
 * Both callbacks run in a reactive context; the track has to be the item's
 * `offsetParent` (give it `position: relative`). Call in an injection context.
 *
 * Used by `mk-button-toggle-group` and `mk-tabs`; the `glass` preset draws the
 * lens.
 */
export function mkSelectionLens(
  track: () => HTMLElement | null | undefined,
  selected: () => HTMLElement | null | undefined,
): void {
  const root = inject(DOCUMENT).documentElement;
  let observer: ResizeObserver | undefined;
  let direction: MutationObserver | undefined;
  let current: readonly [HTMLElement, HTMLElement | null] | undefined;

  const measure = () => {
    if (!current) return;
    const [el, item] = current;
    if (!item || item.offsetWidth === 0) {
      el.removeAttribute('data-mk-lens');
      return;
    }
    // offset*, not getBoundingClientRect: a dialog measures its content while
    // it is still scaling in.
    const { offsetLeft: x, offsetTop: y, offsetWidth: w, offsetHeight: h } = item;
    el.style.setProperty('--mk-lens-x', `${x}px`);
    el.style.setProperty('--mk-lens-y', `${y}px`);
    el.style.setProperty('--mk-lens-w', `${w}px`);
    el.style.setProperty('--mk-lens-h', `${h}px`);
    el.setAttribute('data-mk-lens', '');
  };

  afterRenderEffect(() => {
    const el = track();
    const item = selected() ?? null;
    observer?.disconnect();
    current = el ? [el, item] : undefined;
    measure();
    if (el && typeof ResizeObserver !== 'undefined') {
      observer ??= new ResizeObserver(measure);
      observer.observe(el);
      for (const child of Array.from(el.children)) observer.observe(child);
    }
    if (!direction && typeof MutationObserver !== 'undefined') {
      direction = new MutationObserver(measure);
      direction.observe(root, { attributes: true, attributeFilter: ['dir'] });
    }
  });
  inject(DestroyRef).onDestroy(() => {
    observer?.disconnect();
    direction?.disconnect();
  });
}
