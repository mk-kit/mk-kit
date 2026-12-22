#!/usr/bin/env node
/**
 * Renders the pictures of the /mcp page from the app that the page talks about:
 * the coffee roastery admin Claude Code wrote with the MCP server. The app is
 * not in this repository, so give the address where its build is served:
 *
 *   APP=http://127.0.0.1:4320/overview node scripts/og/render-mcp.mjs
 *
 * Writes `mcp-roastery.png` (in the page, as WebP: `ffmpeg -i mcp-roastery.png -quality 88 mcp-roastery.webp`) and `og/mcp.png` (share image).
 */
import { chromium } from 'playwright';
import { resolve } from 'node:path';

const out = resolve(new URL('../../projects/docs/public', import.meta.url).pathname);
const APP = process.env['APP'] ?? 'http://127.0.0.1:4320/overview';

const browser = await chromium.launch();
const app = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
await app.goto(APP);
await app.waitForTimeout(2500);
const shot = await app.screenshot({ path: `${out}/mcp-roastery.png` });

const og = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await og.setContent(`<style>
  body { margin: 0; width: 1200px; height: 630px; overflow: hidden; position: relative; background: #0c0710; color: #fff; font-family: Inter, system-ui, sans-serif; }
  img { position: absolute; left: 520px; top: 64px; width: 803px; border-radius: 16px; border: 1px solid #ffffff2e; }
  div { position: absolute; inset: 64px auto 64px 56px; width: 420px; display: flex; flex-direction: column; }
  b { font-size: 26px; } h1 { margin: auto 0 0; font-size: 62px; line-height: 1; letter-spacing: -.035em; }
  p { text-wrap: balance; margin: 18px 0 auto; font-size: 25px; line-height: 1.35; } span { font-size: 21px; }
</style><img src="data:image/png;base64,${shot.toString('base64')}"><div><b>mk-kit</b><h1>MCP server</h1><p>Your AI assistant looks up every Angular component before it uses it.</p><span>mk-kit.dev · MIT</span></div>`);
await og.waitForTimeout(300);
await og.screenshot({ path: `${out}/og/mcp.png` });
await browser.close();
console.log('og: wrote mcp-roastery.png and og/mcp.png');
