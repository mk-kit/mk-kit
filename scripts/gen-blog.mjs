#!/usr/bin/env node
/**
 * Post-build step for the docs site (runs after `ng build docs`):
 *
 * 1. `sitemap.xml` — every static route in `app.routes.ts` plus one entry per
 *    blog post (robots.txt already points at it). `lastmod` is the day the
 *    content last changed (`page-dates.json`, see gen-page-dates.mjs).
 * 2. `blog/feed.xml` — RSS 2.0 of the posts.
 * 3. `<page>.html` and `blog/<slug>.html` — a copy of the built `index.html`
 *    with the title, description, Open Graph and canonical tags swapped for the
 *    page. The site is a SPA with no prerender; Cloudflare Pages serves
 *    `/theming` from `theming.html` when it exists (before the SPA fallback), so
 *    crawlers and link previews that do not run JavaScript still see the right
 *    metadata. The app then boots normally and renders the page.
 *
 * Reads `projects/docs/src/app/pages/blog/posts.json` (the same registry the
 * app imports) and the post bodies from `projects/docs/public/blog/*.md`.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { docsRoutes } from './docs-routes.mjs';

const root = resolve(new URL('..', import.meta.url).pathname);
const dist = join(root, 'dist/docs/browser');
const SITE = 'https://mk-kit.dev';

if (!existsSync(join(dist, 'index.html'))) {
  console.error(`gen-blog: ${dist}/index.html not found — run \`ng build docs\` first.`);
  process.exit(1);
}

const posts = JSON.parse(readFileSync(join(root, 'projects/docs/src/app/pages/blog/posts.json'), 'utf8'))
  .sort((a, b) => b.date.localeCompare(a.date));

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---- 1. sitemap ------------------------------------------------------------
const read = (file) => readFileSync(join(root, file), 'utf8');
const pages = docsRoutes();
const descriptions = JSON.parse(read('projects/docs/src/app/page-descriptions.json'));
const pageDates = JSON.parse(read('projects/docs/page-dates.json'));
const released = Object.fromEntries(
  [...read('CHANGELOG.md').matchAll(/^## \[(\d[^\]]*)\] — (\d{4}-\d\d-\d\d)/gm)].map((m) => [m[1], m[2]]),
);
const releaseOf = (file) => released[JSON.parse(read(`projects/docs/public/${file}`)).version];
/** Pages that also change with the data they show. */
const dataDates = {
  '/changelog': Object.values(released)[0],
  '/api': releaseOf('api.json'),
  '/cost': releaseOf('cost.json'),
  '/blog': posts[0]?.date,
};
const lastmodOf = (path) => {
  const dates = [pageDates[path]?.updated, dataDates[path]].filter(Boolean).sort();
  if (!dates.length || !descriptions[path]) {
    console.error(`gen-blog: ${path} has no date or description — run \`npm run gen:page-dates\` and see page-descriptions.json.`);
    process.exit(1);
  }
  return dates.at(-1);
};
const urls = [
  ...pages.map(({ path }) => ({ path, lastmod: lastmodOf(path), priority: path === '/' ? '1.0' : '0.6' })),
  ...posts.map((p) => ({ path: `/blog/${p.slug}`, lastmod: p.date, priority: '0.8' })),
];
const sitemap =
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls
    .map(
      (u) =>
        `  <url><loc>${SITE}${u.path}</loc><lastmod>${u.lastmod}</lastmod><priority>${u.priority}</priority></url>`,
    )
    .join('\n') +
  `\n</urlset>\n`;
writeFileSync(join(dist, 'sitemap.xml'), sitemap);

// ---- 2. RSS feed -----------------------------------------------------------
const rfc822 = (iso) => new Date(`${iso}T09:00:00Z`).toUTCString();
const feed =
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
  `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n<channel>\n` +
  `  <title>mk-kit blog</title>\n  <link>${SITE}/blog</link>\n` +
  `  <description>Migration guides, licensing notes and release write-ups for the mk-kit Angular component library.</description>\n` +
  `  <language>en</language>\n  <atom:link href="${SITE}/blog/feed.xml" rel="self" type="application/rss+xml"/>\n` +
  posts
    .map(
      (p) =>
        `  <item>\n    <title>${esc(p.title)}</title>\n    <link>${SITE}/blog/${p.slug}</link>\n` +
        `    <guid isPermaLink="true">${SITE}/blog/${p.slug}</guid>\n    <pubDate>${rfc822(p.date)}</pubDate>\n` +
        `    <description>${esc(p.summary)}</description>\n` +
        p.tags.map((t) => `    <category>${esc(t)}</category>`).join('\n') +
        `\n  </item>`,
    )
    .join('\n') +
  `\n</channel>\n</rss>\n`;
mkdirSync(join(dist, 'blog'), { recursive: true });
writeFileSync(join(dist, 'blog/feed.xml'), feed);

// ---- 3. per-page HTML with swapped head tags --------------------------------
const index = readFileSync(join(dist, 'index.html'), 'utf8');
const setMeta = (html, attr, name, value) =>
  html.replace(
    new RegExp(`(<meta\\s+${attr}="${name}"\\s+content=")[^"]*(")`, 's'),
    (_m, a, b) => `${a}${esc(value)}${b}`,
  );
const setMetaMultiline = (html, attr, name, value) =>
  html.replace(
    new RegExp(`(<meta\\s+${attr}="${name}"\\s+content=")[^"]*(")|(<meta\\s+${attr}="${name}"\\s+content=\\n?\\s*")[^"]*(")`, 's'),
    (_m, a, b, c, d) => (a ? `${a}${esc(value)}${b}` : `${c}${esc(value)}${d}`),
  );
const writePage = (path, title, description, type) => {
  const url = SITE + path;
  let html = index.replace(/<title>[^<]*<\/title>/, () => `<title>${esc(title)}</title>`);
  html = setMetaMultiline(html, 'name', 'description', description);
  html = setMeta(html, 'property', 'og:title', title);
  html = setMetaMultiline(html, 'property', 'og:description', description);
  html = setMeta(html, 'property', 'og:url', url);
  html = setMeta(html, 'property', 'og:type', type);
  html = html.replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${url}" />`);
  const file = join(dist, `${path}.html`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
};
// The home page is index.html itself.
for (const { path, title } of pages) if (path !== '/') writePage(path, title, descriptions[path], 'website');
for (const p of posts) writePage(`/blog/${p.slug}`, `${p.title} — mk-kit blog`, p.summary, 'article');

console.log(
  `gen-blog: sitemap (${urls.length} urls), feed, ${pages.length - 1} pages and ${posts.length} posts written to ${dist}`,
);
