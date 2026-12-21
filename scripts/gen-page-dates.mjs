#!/usr/bin/env node
/**
 * When did the content of each docs page last change? Writes
 *
 *   projects/docs/page-dates.json   { "/theming": { "updated": "2026-12-21", "hash": "…" } }
 *
 * which `gen-blog.mjs` turns into the `lastmod` of the sitemap. The hash covers
 * what the page says: its description and the files in its folder, without
 * stylesheets and specs. A page whose hash moved gets today's date. Hashes and
 * not `git log`, because the site is built from a checkout that may be shallow.
 *
 *   node scripts/gen-page-dates.mjs          update the dates
 *   node scripts/gen-page-dates.mjs --check  fail when a changed page has no new date (CI)
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { docsRoutes } from './docs-routes.mjs';

const ROOT = resolve(new URL('..', import.meta.url).pathname);
const PAGES = join(ROOT, 'projects/docs/src/app/pages');
const OUT = join(ROOT, 'projects/docs/page-dates.json');

/** Pages that show scenes kept in another page's folder. */
const ALSO = { '/examples/emboss': ['liquid-glass'] };

const descriptions = JSON.parse(
  readFileSync(join(ROOT, 'projects/docs/src/app/page-descriptions.json'), 'utf8'),
);
const before = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
const today = new Date().toISOString().slice(0, 10);

const hashOf = (path, folder) => {
  const hash = createHash('sha256').update(descriptions[path] ?? '');
  for (const dir of [folder, ...(ALSO[path] ?? [])]) {
    const files = readdirSync(join(PAGES, dir), { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile() && !/\.(s?css|spec\.ts)$/.test(f.name))
      .map((f) => join(f.parentPath, f.name))
      .sort();
    for (const file of files) hash.update(readFileSync(file, 'utf8').replace(/\r\n/g, '\n'));
  }
  return hash.digest('hex').slice(0, 16);
};

const after = {};
const changed = [];
for (const { path, folder } of docsRoutes()) {
  const hash = hashOf(path, folder);
  const same = before[path]?.hash === hash;
  after[path] = same ? before[path] : { updated: today, hash };
  if (!same) changed.push(path);
}
const gone = Object.keys(before).filter((path) => !after[path]);

if (process.argv.includes('--check')) {
  if (changed.length || gone.length) {
    console.error(`page-dates.json is stale for ${[...changed, ...gone].join(', ')} — run: npm run gen:page-dates`);
    process.exit(1);
  }
  console.log(`Page dates are up to date (${Object.keys(after).length} pages).`);
} else {
  writeFileSync(OUT, JSON.stringify(after, null, 2) + '\n');
  console.log(`page-dates.json: ${changed.length} changed, ${gone.length} removed, ${Object.keys(after).length} pages.`);
}
