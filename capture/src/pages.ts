// A browser check of the site's pages: `npm run pages`. Starts the local site (function/scripts/local.ts, an empty release
// folder, a free port), opens each page in the installed Chrome at 1366×768 and 390×844, light and dark, and fails naming
// the page, size and scheme when a page scrolls sideways, Home's first screen does not fit 1366×768, the console reports an
// error or a policy violation, a request leaves the site, or an asset does not answer 200. Writes one screenshot per view
// to capture/out/pages/. Starts no product and no Claude.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { chromium, type Browser } from 'playwright';
import { captureDir, siteDir } from './config.ts';

const PAGES = ['/', '/features', '/feature-sessions', '/feature-diffs', '/how-it-works', '/feature-issues', '/feature-mcp', '/privacy'];
const SIZES = [{ width: 1366, height: 768 }, { width: 390, height: 844 }];
const SCHEMES = ['light', 'dark'] as const;
const out = join(captureDir, 'out', 'pages');

/** Starts the local site and answers its address once it listens. */
async function startSite(): Promise<{ base: string; stop: () => void }> {
  const release = mkdtempSync(join(tmpdir(), 'sourcelegend-pages-'));
  const child = spawn(process.execPath, [join(siteDir, 'function', 'scripts', 'local.ts'), '--dir', release, '--port', '0'], {
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const stop = () => { child.kill(); rmSync(release, { recursive: true, force: true }); };
  const lines = createInterface({ input: child.stdout! });
  const base = await new Promise<string>((resolve, reject) => {
    lines.once('line', resolve);
    child.once('exit', (code) => reject(new Error(`the local site stopped (exit ${code}) before it listened`)));
  }).catch((err) => { stop(); throw err; });
  lines.on('line', () => {});                                               // events and mails: nothing to check here
  return { base, stop };
}

async function main() {
  mkdirSync(out, { recursive: true });
  const site = await startSite();
  let browser: Browser | undefined;
  const problems: string[] = [];
  let views = 0;
  try {                                                                     // the site stops also when Chrome fails to start
    browser = await chromium.launch({ channel: 'chrome' });
    for (const path of PAGES) {
      for (const size of SIZES) {
        for (const scheme of SCHEMES) {
          const name = path === '/' ? 'home' : path.slice(1);
          const view = `${path} at ${size.width}×${size.height}, ${scheme}`;
          const problem = (what: string) => problems.push(`${view}: ${what}`);
          const ctx = await browser.newContext({ viewport: size, colorScheme: scheme });
          try {
            await ctx.addInitScript(() => {
              document.addEventListener('securitypolicyviolation', (e) => console.error(`policy violation: ${e.violatedDirective} ${e.blockedURI}`));
            });
            const page = await ctx.newPage();
            page.on('console', (m) => { if (m.type() === 'error') problem(`console error: ${m.text()}${m.location().url ? ` (${m.location().url})` : ''}`); });
            page.on('pageerror', (err) => problem(`script error: ${err.message}`));
            page.on('request', (r) => {
              const url = new URL(r.url());
              if (url.protocol !== 'data:' && url.origin !== site.base) problem(`a request leaves the site: ${r.url()}`);
            });
            page.on('response', (r) => {
              const url = new URL(r.url());
              if (url.pathname.startsWith('/assets/') && r.status() !== 200) problem(`${url.pathname} answered ${r.status()}`);
            });
            page.on('requestfailed', (r) => problem(`${r.url()} failed: ${r.failure()?.errorText}`));

            const res = await page.goto(site.base + path, { waitUntil: 'load' });
            if (res?.status() !== 200) problem(`the page answered ${res?.status()}`);
            await page.evaluate(() => document.fonts.ready);
            const wide = await page.evaluate(() => document.documentElement.scrollWidth);
            if (wide > size.width) problem(`scrolls sideways: ${wide}px wide in a ${size.width}px window`);
            if (path === '/' && size.width === 1366) {
              const bottom = await page.evaluate(() => document.querySelector('.hero')?.getBoundingClientRect().bottom ?? null);
              if (bottom === null) problem('no .hero');
              else if (bottom > size.height) problem(`the first screen ends at ${Math.round(bottom)}px, below ${size.height}`);
            }
            // Scroll through once, so lazy images load (and their requests are checked) before the screenshot.
            await page.evaluate(async () => {
              for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight) {
                scrollTo(0, y);
                await new Promise((r) => setTimeout(r, 50));
              }
              scrollTo(0, 0);
            });
            await page.waitForFunction(() => [...document.images].every((i) => i.complete));
            await page.screenshot({ path: join(out, `${name}-${size.width}x${size.height}-${scheme}.png`), fullPage: true });
          } catch (err) {
            problem(`the check stopped: ${(err as Error).message.split('\n')[0]}`);
          } finally {
            await ctx.close();
            views++;
          }
        }
      }
    }
  } finally {
    await browser?.close();
    site.stop();
  }
  for (const p of problems) console.log(p);
  console.log(`screenshots in ${out}`);
  console.log(`${views} views checked, ${problems.length} problem${problems.length === 1 ? '' : 's'}`);
  if (problems.length) process.exitCode = 1;
}

if (import.meta.main) await main();
