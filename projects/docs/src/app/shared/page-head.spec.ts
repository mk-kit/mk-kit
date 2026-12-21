import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { routes } from '../app.routes';
import descriptions from '../page-descriptions.json';
import { DocsPageHead } from './page-head';

@Component({ template: '' })
class Blank {}

const publicPaths = routes
  .map((r) => `/${r.path}`)
  .filter((p) => p !== '/**' && !p.includes(':') && !p.startsWith('/pro/'));

describe('page descriptions', () => {
  it('cover every public page and nothing else', () => {
    expect(Object.keys(descriptions).sort()).toEqual([...publicPaths].sort());
  });

  it('are unique and fit in a search result', () => {
    const texts = Object.values(descriptions);
    expect(new Set(texts).size).toBe(texts.length);
    expect(texts.filter((t) => t.length < 70 || t.length > 160)).toEqual([]);
  });
});

describe('DocsPageHead', () => {
  const canonical = () => document.querySelector('link[rel="canonical"]')?.getAttribute('href');
  const description = () =>
    document.querySelector('meta[name="description"]')?.getAttribute('content');
  let link: HTMLLinkElement;

  beforeEach(() => {
    link = document.createElement('link');
    link.rel = 'canonical';
    link.href = 'https://mk-kit.dev/';
    document.head.append(link);
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([{ path: '**', component: Blank }]),
      ],
    });
    TestBed.inject(DocsPageHead).start();
  });
  afterEach(() => link.remove());

  it('follows the page, without the query and the fragment', async () => {
    await TestBed.inject(Router).navigateByUrl('/theming?x=1#presets');
    expect(canonical()).toBe('https://mk-kit.dev/theming');
    await vi.waitFor(() => expect(description()).toBe(descriptions['/theming']));

    await TestBed.inject(Router).navigateByUrl('/');
    expect(canonical()).toBe('https://mk-kit.dev/');
    await vi.waitFor(() => expect(description()).toBe(descriptions['/']));
  });

  it('leaves blog posts to the post page', async () => {
    link.href = 'https://mk-kit.dev/blog/a-post';
    await TestBed.inject(Router).navigateByUrl('/blog/a-post');
    expect(canonical()).toBe('https://mk-kit.dev/blog/a-post');
  });
});
