import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { DOCS_AMBIENT_STORAGE_KEY, DOCS_STYLE_STORAGE_KEY } from './shared/docs-style';

describe('App', () => {
  beforeEach(async () => {
    // The theme service reads matchMedia, which the test DOM doesn't implement.
    globalThis.matchMedia ??= ((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof globalThis.matchMedia;

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideZonelessChangeDetection(), provideRouter([])],
    }).compileComponents();
  });

  it('creates the docs shell', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders the mk-kit brand and the version badge', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('.docs-brand__name')?.textContent).toContain('mk-kit');
    // Reads the published version straight from the library's package.json.
    expect(el.querySelector('.docs-brand__ver')?.textContent).toMatch(/^v\d+\.\d+\.\d+/);
  });

  it('renders the sidebar navigation as a labelled landmark with grouped links', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    const nav = el.querySelector('nav.docs-nav');
    expect(nav).toBeTruthy();
    expect(nav?.getAttribute('aria-label')).toBe('Documentation');

    // Flat text nav (the docs IA overhaul replaced the earlier mk-nav-list):
    // one heading per section, one anchor per page.
    expect(nav!.querySelectorAll('.docs-nav__heading').length).toBeGreaterThan(0);
    const links = nav!.querySelectorAll<HTMLAnchorElement>('a.docs-nav__link');
    expect(links.length).toBeGreaterThan(0);
    expect([...links].every((a) => !!a.getAttribute('href'))).toBe(true);
  });

  it('opens the appearance popover with theme, style, contrast and density groups', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const trigger = fixture.nativeElement.querySelector('.docs-appearance-btn') as HTMLButtonElement;
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.getAttribute('aria-label')).toMatch(/^Appearance: /);

    trigger.click();
    await fixture.whenStable();
    const panel = document.querySelector('.mk-popover__panel') as HTMLElement;
    expect(panel).not.toBeNull();
    const groups = [...panel.querySelectorAll('mk-button-toggle-group')].map((g) =>
      g.getAttribute('aria-label'),
    );
    expect(groups).toEqual(['Theme', 'Style', 'Backdrop', 'Contrast', 'Density']);

    // Picking a value applies it through the theme service.
    const dark = [...panel.querySelectorAll('mk-button-toggle button')].find(
      (b) => b.textContent?.trim() === 'Dark',
    ) as HTMLButtonElement;
    dark.click();
    await fixture.whenStable();
    expect(document.documentElement.getAttribute('data-mk-theme')).toBe('dark');
  });

  describe('glass style', () => {
    const root = document.documentElement;
    const reset = () => {
      localStorage.removeItem(DOCS_STYLE_STORAGE_KEY);
      localStorage.removeItem(DOCS_AMBIENT_STORAGE_KEY);
      root.removeAttribute('data-mk-preset');
      root.removeAttribute('data-mk-ambient');
    };
    beforeEach(reset);
    afterEach(reset);

    it('is applied from the appearance popover, remembered, and can be undone', async () => {
      const fixture = TestBed.createComponent(App);
      await fixture.whenStable();
      (fixture.nativeElement.querySelector('.docs-appearance-btn') as HTMLButtonElement).click();
      await fixture.whenStable();
      const pick = async (label: string) => {
        const group = document.querySelector('mk-button-toggle-group[aria-label="Style"]')!;
        const button = [...group.querySelectorAll('button')].find((b) => b.textContent?.trim() === label)!;
        button.click();
        await fixture.whenStable();
      };

      expect(root.getAttribute('data-mk-preset')).toBe('glass');

      await pick('Emboss');
      expect(root.getAttribute('data-mk-preset')).toBe('emboss');
      expect(root.hasAttribute('data-mk-ambient')).toBe(false);

      await pick('Classic');
      expect(root.hasAttribute('data-mk-preset')).toBe(false);
      expect(localStorage.getItem(DOCS_STYLE_STORAGE_KEY)).toBe('default');

      await pick('Glass');
      expect(root.getAttribute('data-mk-preset')).toBe('glass');
      expect(localStorage.getItem(DOCS_STYLE_STORAGE_KEY)).toBe('glass');
    });

    it('offers a moving or still backdrop only with glass, and remembers it', async () => {
      localStorage.setItem(DOCS_STYLE_STORAGE_KEY, 'glass');
      const fixture = TestBed.createComponent(App);
      await fixture.whenStable();
      expect(root.getAttribute('data-mk-ambient')).toBe('drift');

      (fixture.nativeElement.querySelector('.docs-appearance-btn') as HTMLButtonElement).click();
      await fixture.whenStable();
      const still = [...document.querySelectorAll('mk-button-toggle-group[aria-label="Backdrop"] button')].find(
        (b) => b.textContent?.trim() === 'Still',
      ) as HTMLButtonElement;
      still.click();
      await fixture.whenStable();
      expect(root.hasAttribute('data-mk-ambient')).toBe(false);
      expect(localStorage.getItem(DOCS_AMBIENT_STORAGE_KEY)).toBe('still');
    });

    it('restores the remembered style on load', async () => {
      localStorage.setItem(DOCS_STYLE_STORAGE_KEY, 'default');
      const fixture = TestBed.createComponent(App);
      await fixture.whenStable();
      expect(root.hasAttribute('data-mk-preset')).toBe(false);
    });
  });
});
