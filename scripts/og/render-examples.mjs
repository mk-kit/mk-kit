#!/usr/bin/env node
/**
 * Renders the share images of the example pages to projects/docs/public/og/
 * (1200×630), from the examples themselves. `gen-blog.mjs` puts
 * `og/<path with dashes>.png` into the page's og:image when the file exists.
 * Run after changing an example: `npm run build && node visual-tests/serve.mjs`,
 * then `node scripts/og/render-examples.mjs`.
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const BASE = process.env['BASE'] ?? 'http://localhost:4311';
const pages = [
  { path: '/examples/liquid-glass', title: 'Liquid glass', note: 'for Angular, in CSS', ink: '#fff', back: '#0b1020' },
  { path: '/examples/emboss', title: 'Emboss', note: 'for Angular, in CSS', ink: '#2a2a33', back: '#e8e7ec' },
];

mkdirSync(`${root}/projects/docs/public/og`, { recursive: true });
const browser = await chromium.launch();
for (const { path, title, note, ink, back } of pages) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  // Only the site itself: no consent banner in the picture.
  await page.route('**/*', (r) => (/^(data|blob):/.test(r.request().url()) || r.request().url().startsWith(BASE) ? r.continue() : r.abort()));
  await page.goto(BASE + path);
  await page.addStyleTag({
    content: `
      html { scrollbar-width: none; }
      body::after { content: ''; position: fixed; inset: 0; z-index: 9998; background: ${back}; }
      docs-glass-stage { position: fixed !important; inset: 24px 24px 24px 400px; z-index: 9999 !important; margin: 0 !important; }
      docs-glass-stage .stage { --poster: 17rem; height: 582px !important; }
      #og { position: fixed; inset: 64px auto 64px 48px; width: 330px; z-index: 10000; display: flex; flex-direction: column;
        color: ${ink}; font-family: Inter, system-ui, sans-serif; }
      #og b { font-size: 26px; } #og h1 { margin: auto 0 0; color: inherit; font-size: 62px; line-height: 1; letter-spacing: -.035em; }
      #og p { margin: 14px 0 auto; font-size: 25px; color: inherit; } #og span { font-size: 21px; }`,
  });
  await page.evaluate(
    ({ title, note }) => {
      const el = document.createElement('div');
      el.id = 'og';
      el.innerHTML = `<b>mk-kit</b><h1>${title}</h1><p>${note}</p><span>mk-kit.dev · MIT</span>`;
      document.body.append(el);
    },
    { title, note },
  );
  await page.waitForTimeout(2000);
  const file = `projects/docs/public/og/${path.slice(1).replaceAll('/', '-')}.png`;
  await page.screenshot({ path: `${root}/${file}` });
  console.log(`og: wrote ${file}`);
}
await browser.close();
