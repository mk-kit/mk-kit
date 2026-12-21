import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformServer } from '@angular/common';
import { type ActivatedRouteSnapshot, type ResolveFn, Router } from '@angular/router';

/**
 * Files a page shows but does not bundle: the changelog, the API reference,
 * the cost table, the blog posts. Each is fetched once per visit.
 */
@Injectable({ providedIn: 'root' })
export class DocsData {
  private readonly files = new Map<string, string>();

  /** The file, if it is already here. */
  peek(url: string): string | undefined {
    return this.files.get(url);
  }

  async load(url: string): Promise<string> {
    const known = this.files.get(url);
    if (known !== undefined) return known;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
    const text = await res.text();
    this.files.set(url, text);
    return text;
  }
}

/**
 * Has the file ready before the first page is rendered: at build time, so the
 * text is in the HTML, and in the browser, so the page that takes over that
 * HTML starts with the same text instead of a spinner. Later navigations do
 * not wait; the page shows its own loading state.
 */
export function withFile(url: string | ((route: ActivatedRouteSnapshot) => string)): ResolveFn<boolean> {
  return async (route) => {
    const data = inject(DocsData);
    if (inject(Router).navigated) return false;
    const onServer = isPlatformServer(inject(PLATFORM_ID));
    try {
      await data.load(typeof url === 'string' ? url : url(route));
      return true;
    } catch (error) {
      // A page without its text must not be published; a reader gets the page's own message.
      if (onServer) throw error;
      return false;
    }
  };
}
