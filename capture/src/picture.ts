// Renders a drawn picture, capture/src/pictures/<name>.html (1280×800, drawn like the product's diagrams), as
// function/assets/still-<name>.png at twice the size. Starts no product and no Claude. `node src/picture.ts <name>…`
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { assets, captureDir, viewport } from './config.ts';

const names = process.argv.slice(2);
if (!names.length) throw new Error('usage: node src/picture.ts <name>…  (a file src/pictures/<name>.html)');
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await (await browser.newContext({ viewport, deviceScaleFactor: 2, colorScheme: 'dark' })).newPage();
  for (const name of names) {
    const file = join(captureDir, 'src', 'pictures', `${name}.html`);
    if (!existsSync(file)) throw new Error(`no picture ${file}`);
    await page.goto(pathToFileURL(file).href);
    await page.locator('body[data-ready="1"]').waitFor();
    const png = await page.screenshot({ type: 'png' });
    writeFileSync(join(assets, `still-${name}.png`), png);
    console.log(`still-${name}.png  ${(png.length / 1024).toFixed(0)} KB`);
  }
} finally { await browser.close(); }
