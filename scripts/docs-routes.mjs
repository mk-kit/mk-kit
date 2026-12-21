import { readFileSync } from 'node:fs';

/**
 * The public static pages of the docs site, read from `app.routes.ts`:
 * address, title and the folder under `pages/` that holds the page. Left out:
 * the wildcard, routes with a parameter and the pages behind a Pro purchase.
 */
export function docsRoutes() {
  return staticRoutes().filter(({ path }) => !path.startsWith('/pro/'));
}

/** The pages behind a Pro purchase: built like the rest, kept out of search. */
export function purchaseRoutes() {
  return staticRoutes().filter(({ path }) => path.startsWith('/pro/'));
}

function staticRoutes() {
  const src = readFileSync(new URL('../projects/docs/src/app/app.routes.ts', import.meta.url), 'utf8');
  return src
    .split(/(?=\bpath:\s*')/)
    .slice(1)
    .map((route) => ({
      path: '/' + route.match(/^path:\s*'([^']*)'/)[1],
      title: route.match(/title:\s*'([^']*)'/)?.[1],
      folder: route.match(/import\(\s*'\.\/pages\/([^/']+)\//)?.[1],
    }))
    .filter(({ path }) => path !== '/**' && !path.includes(':'));
}
