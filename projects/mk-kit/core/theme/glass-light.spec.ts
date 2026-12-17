import { EnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { provideMkGlassLight } from './glass-light';

const frame = () => new Promise((resolve) => requestAnimationFrame(() => resolve(null)));

describe('provideMkGlassLight', () => {
  let button: HTMLButtonElement;
  let label: HTMLSpanElement;

  beforeEach(() => {
    document.documentElement.setAttribute('data-mk-preset', 'glass');
    button = document.createElement('button');
    button.className = 'mk-button';
    label = button.appendChild(document.createElement('span'));
    document.body.append(button);
    button.getBoundingClientRect = () => new DOMRect(100, 50, 80, 38);
    TestBed.configureTestingModule({ providers: [provideMkGlassLight()] });
    TestBed.inject(EnvironmentInjector); // runs the initializer
  });
  afterEach(() => {
    document.documentElement.removeAttribute('data-mk-preset');
    button.remove();
  });

  const move = async (target: Element, pointerType = 'mouse') => {
    target.dispatchEvent(
      new PointerEvent('pointermove', { bubbles: true, clientX: 120, clientY: 60, pointerType }),
    );
    await frame();
  };

  it('writes the pointer position, relative to the control under it', async () => {
    await move(label);
    expect(button.style.getPropertyValue('--mk-glass-x')).toBe('20px');
    expect(button.style.getPropertyValue('--mk-glass-y')).toBe('10px');
  });

  it('does nothing without the glass preset, or for touch', async () => {
    await move(label, 'touch');
    document.documentElement.removeAttribute('data-mk-preset');
    await move(label);
    expect(button.getAttribute('style')).toBeNull();
  });

  it('stops listening when the injector is destroyed', async () => {
    TestBed.resetTestingModule();
    await move(label);
    expect(button.getAttribute('style')).toBeNull();
  });
});
