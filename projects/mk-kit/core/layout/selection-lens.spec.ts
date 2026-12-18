import { ChangeDetectionStrategy, Component, ElementRef, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { mkSelectionLens } from './selection-lens';

@Component({
  template: `<div #track><button #a>A</button><button #b>B</button></div>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly track = viewChild.required<ElementRef<HTMLElement>>('track');
  readonly a = viewChild.required<ElementRef<HTMLElement>>('a');
  readonly b = viewChild.required<ElementRef<HTMLElement>>('b');
  readonly pick = signal<'a' | 'b' | null>('a');

  constructor() {
    mkSelectionLens(
      () => this.track().nativeElement,
      () => {
        const pick = this.pick();
        return pick && this[pick]().nativeElement;
      },
    );
  }
}

/** jsdom lays nothing out: give an element a box. */
const box = (el: HTMLElement, offsetLeft: number, offsetWidth: number) => {
  for (const [key, value] of Object.entries({ offsetLeft, offsetTop: 3, offsetWidth, offsetHeight: 32 })) {
    Object.defineProperty(el, key, { configurable: true, value });
  }
};

describe('mkSelectionLens', () => {
  const setup = async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges(); // creates the view; effects run in the tick below
    const { a, b, track, pick } = fixture.componentInstance;
    box(a().nativeElement, 3, 40);
    box(b().nativeElement, 43, 64);
    const choose = async (value: 'a' | 'b' | null) => {
      pick.set(value);
      await fixture.whenStable();
    };
    return { track: track().nativeElement, b: b().nativeElement, choose };
  };

  it('publishes the box of the selected item and follows the selection', async () => {
    const { track, choose } = await setup();
    await choose('b');
    expect(track.hasAttribute('data-mk-lens')).toBe(true);
    expect(track.style.getPropertyValue('--mk-lens-x')).toBe('43px');
    expect(track.style.getPropertyValue('--mk-lens-y')).toBe('3px');
    expect(track.style.getPropertyValue('--mk-lens-w')).toBe('64px');
    expect(track.style.getPropertyValue('--mk-lens-h')).toBe('32px');
    await choose('a');
    expect(track.style.getPropertyValue('--mk-lens-x')).toBe('3px');
  });

  it('says which way the lens went, and restarts the beat on every move', async () => {
    const { track, choose } = await setup();
    Object.defineProperty(track, 'clientWidth', { configurable: true, value: 110 });
    await choose('b');
    // it appeared, it did not move
    expect(track.hasAttribute('data-mk-lens-go')).toBe(false);
    expect(track.style.getPropertyValue('--mk-lens-r')).toBe('3px');
    await choose('a');
    expect(track.getAttribute('data-mk-lens-go')).toBe('left');
    expect(track.getAttribute('data-mk-lens-beat')).toBe('a');
    expect(track.style.getPropertyValue('--mk-lens-r')).toBe('67px');
    await choose('b');
    expect(track.getAttribute('data-mk-lens-go')).toBe('right');
    expect(track.getAttribute('data-mk-lens-beat')).toBe('b');
  });

  it('re-measures when the page direction flips', async () => {
    const { track, b, choose } = await setup();
    await choose('b');
    box(b, 3, 64);
    document.documentElement.dir = 'rtl';
    await Promise.resolve(); // mutation observers run as microtasks
    document.documentElement.removeAttribute('dir');
    expect(track.style.getPropertyValue('--mk-lens-x')).toBe('3px');
  });

  it('withdraws the lens when nothing is selected or the item is not laid out', async () => {
    const { track, b, choose } = await setup();
    await choose('b');
    await choose(null);
    expect(track.hasAttribute('data-mk-lens')).toBe(false);
    box(b, 0, 0);
    await choose('b');
    expect(track.hasAttribute('data-mk-lens')).toBe(false);
  });
});
