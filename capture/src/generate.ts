// Spends the owner's Claude time: run only on the owner's word. Makes the demo session with real Claude, visits every step and
// view once so whatever the product draws on request is made and stored, then archives the home.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, relative } from 'node:path';
import { chromium, type Page } from 'playwright';
import { archive, baseUrl, captureDir, demo, followUps, home, product, review, sessionsFile, viewport, work } from './config.ts';
import { startProduct } from './product.ts';
import { checkWorkOutsideGit, setup } from './setup.ts';

const PROMPT = 'Explain the changes on this branch';
export const log = (...a: unknown[]) => console.log(new Date().toISOString().slice(11, 19), ...a);

type Summary = { id: string; status: string; busy: boolean; title: string | null };
export async function waitIdle(id: string, maxMin: number) {
  const until = Date.now() + maxMin * 60_000;
  let last = '';
  for (;;) {
    const s = (await (await fetch(`${baseUrl}/api/sessions`)).json() as Summary[]).find(x => x.id === id);
    const now = `${s?.status} busy=${s?.busy}`;
    if (now !== last) { log('session', id, now); last = now; }
    if (s && !s.busy && !['pending', 'running', 'queued', 'generating'].includes(s.status)) return s;
    if (Date.now() > until) throw new Error(`session ${id} still busy after ${maxMin} minutes`);
    await new Promise(r => setTimeout(r, 3000));
  }
}

async function startSession(page: Page): Promise<string> {
  await page.goto(`${baseUrl}/`);
  await page.locator('#new-prompt').fill(PROMPT);
  await page.locator('.ns-pick').click();
  const row = page.locator('cs-branch-diff .bd-row').first();
  await row.waitFor();
  await row.locator('.rd-diff').click();                                   // diff against: the usual base, main
  await page.locator('dialog.branchdlg[open] .bs-go').click();
  await row.locator('.rd-ref').filter({ hasText: 'main' }).waitFor();
  await page.locator('.bd-done').click();
  await page.locator('.ns-start').click();
  await page.waitForURL(/\/s\/s_[a-f0-9]{12}/);
  return page.url().match(/\/s\/(s_[a-f0-9]{12})/)![1];
}

/** Sends one chat message, as a user would, and waits for Claude's answer. */
export async function ask(page: Page, id: string, text: string, what: string) {
  await page.goto(`${baseUrl}/s/${id}`);
  await page.locator('cs-class-card').first().waitFor({ timeout: 60_000 });
  if (await page.locator('button.followbtn[aria-expanded="false"]').count()) await page.locator('button.followbtn').click();
  await page.locator('cs-composer textarea').fill(text);
  await page.locator('cs-composer .primary').click();
  const until = Date.now() + 30_000;                                       // the turn shows as busy once it starts
  while (Date.now() < until) {
    const s = (await (await fetch(`${baseUrl}/api/sessions`)).json() as Summary[]).find(x => x.id === id);
    if (s?.busy) break;
    await new Promise(r => setTimeout(r, 1000));
  }
  log(what, 'sent - waiting for Claude (minutes)');
  await waitIdle(id, 30);
}

/** The follow-up questions, in order, that the stored session holds after the review (`npm run add` appends one). */
export const readFollowUps = () => JSON.parse(readFileSync(followUps, 'utf8')) as string[];

/** Packs the working home into the archive the clips are recorded from. */
export function pack() {
  mkdirSync(dirname(archive), { recursive: true });
  execFileSync('tar', ['-czf', archive, '--exclude=home/mcp-token', '-C', work, 'home']);   // the token is the local server's own
  log('archived', archive, `${execFileSync('du', ['-h', archive], { encoding: 'utf8' }).split('\t')[0]}`, 'from', home);
}

/** Every step, every view of it, every sequence message: what the product draws or fills on request is made now. */
export async function visitAll(page: Page, id: string) {
  await page.goto(`${baseUrl}/s/${id}`);
  const panel = page.locator('#panel');
  await panel.locator('.ch-head[data-ref^="step:"]').first().waitFor({ timeout: 60_000 });   // a session that opens on a flow hides the map
  const steps = await panel.locator('.ch-head[data-ref^="step:"]').evaluateAll(els => els.map(e => e.getAttribute('data-ref')!));
  log('steps', steps.join(' '));
  for (const ref of steps) {
    await panel.locator(`.ch-head[data-ref="${ref}"]`).click();
    await page.waitForTimeout(800);
    for (const v of ['control', 'data', 'sequence', 'structure']) {
      const b = page.locator(`button[data-view=${v}]`);
      if (!await b.count() || !await b.isEnabled()) continue;
      await b.click();
      await page.waitForTimeout(800);
      await waitIdle(id, 15);
      if (v === 'sequence') {                                              // a click can redraw the sequence: count, then skip what went
        const n = await page.locator('#flowstage .fmsg').count();
        for (let i = 0; i < n; i++) {
          const m = page.locator('#flowstage .fmsg').nth(i);
          if (!await m.isVisible().catch(() => false)) continue;
          await m.click({ timeout: 5000 }).catch(() => log('  message', i, 'not clickable, skipped'));
          await page.waitForTimeout(300); await waitIdle(id, 10); await page.keyboard.press('Escape');
        }
      }
      log('visited', ref, v);
    }
  }
}

async function main() {
  checkWorkOutsideGit(); setup();
  const dry = process.argv.includes('--dry');                              // the stand-in claude: checks the clicks, spends nothing
  const r = process.argv.indexOf('--resume');                               // a session already made here: only visit, store and pack
  const resume = r > 0 ? process.argv[r + 1] : undefined;
  const app = await startProduct(dry ? 'none' : 'real');
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await (await browser.newContext({ viewport, colorScheme: 'light' })).newPage();
    const id = resume ?? await startSession(page);
    if (!resume) {
      log('started', id, '- waiting for Claude (minutes)');
      const s = await waitIdle(id, 40);
      log('generated:', s.status, s.title);
      if (dry) return;
      await ask(page, id, readFileSync(review, 'utf8'), 'review');         // clip 8: the review pasted into the chat
      for (const q of readFollowUps()) await ask(page, id, q, `follow-up "${q}"`);
    }
    await visitAll(page, id);
    await waitIdle(id, 15);
    mkdirSync(dirname(sessionsFile), { recursive: true });
    const commit = execFileSync('git', ['-C', product, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    writeFileSync(sessionsFile, JSON.stringify({ change: id, product: commit, demo, prompt: PROMPT, review: relative(captureDir, review), followUps: readFollowUps(), made: new Date().toISOString() }, null, 2) + '\n');
  } finally { await browser.close(); await app.stop(); }
  if (dry) return;
  pack();
}

if (import.meta.main) await main();
