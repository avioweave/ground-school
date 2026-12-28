// Renders docs/social-preview.html to docs/social-preview.png (1280x640) in headless Chromium.
// Serve the repository folder first, then:
//   node scripts/social-preview.mjs http://127.0.0.1:PORT/ [out.png]
// Needs the playwright package (NODE_PATH may point at another checkout's node_modules).
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:8000/';
const out = process.argv[3] || fileURLToPath(new URL('../docs/social-preview.png', import.meta.url));

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 640 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(new URL('docs/social-preview.html', base).href);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 10000 });
  await page.evaluate(() => document.fonts.ready);
  if (errors.length) throw new Error(errors.join(' | '));
  const info = await page.evaluate(() => ({
    tiles: document.querySelectorAll('.tile').length,
    ready: [...document.querySelectorAll('.tile.ready .name')].map((n) => n.textContent),
    fits: document.documentElement.scrollHeight <= 640 && document.documentElement.scrollWidth <= 1280,
    lastBottom: Math.max(...[...document.querySelectorAll('.tile')].map((t) => t.getBoundingClientRect().bottom)),
    // every tile and every line of text stays inside its tile and the 1280 px width
    overflow: [...document.querySelectorAll('.tile')].filter((t) => {
      const r = t.getBoundingClientRect();
      return r.right > 1280 || [...t.querySelectorAll('.name, .tag, .icon')].some((el) => el.getBoundingClientRect().right > r.right - 4 || el.scrollWidth > el.clientWidth + 1);
    }).map((t) => t.querySelector('.name').textContent)
  }));
  if (!info.fits || info.lastBottom > 630 || info.overflow.length) throw new Error('layout overflows 1280x640: ' + JSON.stringify(info));
  await page.screenshot({ path: out, clip: { x: 0, y: 0, width: 1280, height: 640 } });
  console.log(`wrote ${out}: ${info.tiles} tiles; ready: ${info.ready.join(', ')}`);
} finally {
  await browser.close();
}
