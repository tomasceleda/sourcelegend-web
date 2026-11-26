// Spends the owner's Claude time: run only on the owner's word. Asks one follow-up in the stored session with real Claude, visits
// every step and view again, repacks the archive and appends the question to follow-ups.json, so a later generate asks it too.
// `npm run add -- "<question>"`. It starts from the kept data, so nothing tried in `view` ends up in the session.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { archive, followUps, home, sessionsFile, viewport, work } from './config.ts';
import { ask, log, pack, readFollowUps, visitAll, waitIdle } from './generate.ts';
import { startProduct } from './product.ts';
import { checkWorkOutsideGit, setup } from './setup.ts';

const question = process.argv.slice(2).join(' ').trim();
if (!question) throw new Error('usage: npm run add -- "<question>"');
checkWorkOutsideGit(); setup();
rmSync(home, { recursive: true, force: true });                          // the kept data, not whatever view left behind
mkdirSync(work, { recursive: true });
execFileSync('tar', ['-xzf', archive, '-C', work]);
const kept = JSON.parse(readFileSync(sessionsFile, 'utf8')) as { change: string; followUps?: string[] };
const app = await startProduct('real');
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await (await browser.newContext({ viewport, colorScheme: 'light' })).newPage();
  await ask(page, kept.change, question, `follow-up "${question}"`);
  await visitAll(page, kept.change);
  await waitIdle(kept.change, 15);
} finally { await browser.close(); await app.stop(); }
pack();
const all = [...readFollowUps(), question];
writeFileSync(followUps, JSON.stringify(all, null, 2) + '\n');
writeFileSync(sessionsFile, JSON.stringify({ ...kept, followUps: all, changed: new Date().toISOString() }, null, 2) + '\n');
log('added; record the clips again with npm run record');
