import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MkLineChart } from './line-chart';

describe('MkLineChart category labels', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] }),
  );

  function shown(categories: string[], width: number): { text: string; x: number }[] {
    const f = TestBed.createComponent(MkLineChart);
    f.componentRef.setInput('categories', categories);
    f.componentRef.setInput('series', [{ name: 'S', data: categories.map((_, i) => i) }]);
    f.componentRef.setInput('width', width);
    f.componentRef.setInput('responsive', false);
    f.detectChanges();
    return Array.from<Element>(f.nativeElement.querySelectorAll('.mk-chart__axis-label--x'))
      .map((el) => ({ text: el.textContent!.trim(), x: Number(el.getAttribute('x')) }))
      .filter((label) => label.text);
  }

  it('keeps every label while they fit', () => {
    expect(shown(['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], 480).length).toBe(5);
  });

  it('thins the labels of a month of days instead of overlapping them', () => {
    const labels = shown(Array.from({ length: 30 }, (_, i) => `Dec ${i + 1}`), 480);
    expect(labels.length).toBeGreaterThan(3);
    for (let i = 1; i < labels.length; i++) {
      expect(labels[i].x - labels[i - 1].x).toBeGreaterThan(labels[i].text.length * 6);
    }
  });
});
