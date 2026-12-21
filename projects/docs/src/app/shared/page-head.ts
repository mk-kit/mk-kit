import { DOCUMENT, Injectable, PendingTasks, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';

const SITE_URL = 'https://mk-kit.dev';

/**
 * Keeps the canonical link, `og:url` and the description in step with the page
 * while the reader moves around. The first page already has them in its HTML
 * (see scripts/gen-blog.mjs). Blog posts set their own.
 */
@Injectable({ providedIn: 'root' })
export class DocsPageHead {
  private readonly router = inject(Router);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);
  private readonly tasks = inject(PendingTasks);

  start(): void {
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => this.tasks.run(() => this.update(pathOf(e.urlAfterRedirects))));
  }

  private async update(path: string): Promise<void> {
    if (path.startsWith('/blog/')) return;
    const url = SITE_URL + path;
    this.document.querySelector('link[rel="canonical"]')?.setAttribute('href', url);
    this.meta.updateTag({ property: 'og:url', content: url });

    const all: Record<string, string> = (await import('../page-descriptions.json')).default;
    // The reader may have moved on while the texts were loading.
    if (all[path] && pathOf(this.router.url) === path) {
      this.meta.updateTag({ name: 'description', content: all[path] });
    }
  }
}

const pathOf = (url: string) => url.split(/[?#]/)[0] || '/';
