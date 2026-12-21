import { RenderMode, type ServerRoute } from '@angular/ssr';
import { BLOG_POSTS } from './pages/blog/blog';

/** Every page is written to HTML at build time; there is no server. */
export const serverRoutes: ServerRoute[] = [
  {
    path: 'blog/:slug',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => BLOG_POSTS.map(({ slug }) => ({ slug })),
  },
  { path: '**', renderMode: RenderMode.Prerender },
];
