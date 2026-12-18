import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { MkSelectionLens } from './selection-lens';

@Component({
  imports: [MkSelectionLens],
  template: `
    <nav mkSelectionLens [mkSelectionLensHover]="hover()">
      <span><a href="#a" [attr.aria-current]="pick() === 'a' ? 'page' : null">A</a></span>
      <span><a href="#b" [attr.aria-current]="pick() === 'b' ? 'page' : null">B</a></span>
    </nav>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly pick = signal<'a' | 'b' | null>('a');
  readonly hover = signal(false);
}

/** jsdom lays nothing out: give an element a box. */
const box = (el: Element, offsetLeft: number, offsetWidth: number) => {
  for (const [key, value] of Object.entries({ offsetLeft, offsetTop: 3, offsetWidth, offsetHeight: 32 })) {
    Object.defineProperty(el, key, { configurable: true, value });
  }
};

describe('MkSelectionLens', () => {
  const setup = async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const track: HTMLElement = fixture.nativeElement.querySelector('nav');
    const [a, b] = Array.from(track.children);
    box(a, 3, 40);
    box(b, 43, 64);
    const settle = async () => {
      fixture.detectChanges();
      await Promise.resolve(); // mutation observers run as microtasks
      await fixture.whenStable();
    };
    return { fixture, track, b, settle };
  };

  it('puts the lens on the direct child that holds the current item', async () => {
    const { fixture, track, settle } = await setup();
    fixture.componentInstance.pick.set('b');
    await settle();
    expect(track.hasAttribute('data-mk-lens')).toBe(true);
    expect(track.style.getPropertyValue('--mk-lens-x')).toBe('43px');
    expect(track.style.getPropertyValue('--mk-lens-w')).toBe('64px');
    fixture.componentInstance.pick.set(null);
    await settle();
    expect(track.hasAttribute('data-mk-lens')).toBe(false);
  });

  it('follows the keyboard focus only when asked to, and comes back', async () => {
    const { fixture, track, b, settle } = await setup();
    fixture.componentInstance.pick.set('b');
    await settle();
    fixture.componentInstance.pick.set('a');
    await settle();
    const link = b.querySelector('a')!;
    link.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    await settle();
    expect(track.style.getPropertyValue('--mk-lens-x')).toBe('3px');

    fixture.componentInstance.hover.set(true);
    await settle();
    link.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    await settle();
    expect(track.style.getPropertyValue('--mk-lens-x')).toBe('43px');
    link.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await settle();
    expect(track.style.getPropertyValue('--mk-lens-x')).toBe('3px');
  });
});
