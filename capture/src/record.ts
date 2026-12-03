// Records the clips from the kept data with no working Claude: a stand-in claude fails loudly, and any call it logs fails the
// recording. Free to run any number of times. `node src/record.ts [clip…]` records the named clips, or all of them.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Locator, type Page } from 'playwright';
import { archive, assets, baseUrl, home, sessionsFile, viewport, work } from './config.ts';
import { writeGif, type Frame } from './gif.ts';
import { focusBox, SCALE, shoot } from './zoom.ts';
import { claudeLog, startProduct } from './product.ts';
import { checkWorkOutsideGit, setup } from './setup.ts';
import { clips } from './clips/index.ts';

export type Kept = { change: string; concept: string };   // the stored sessions (data/sessions.json)
/** A clip's story: steps, each an action, then a frame held for `hold` ms (no frame when hold is 0). `zoom`: what the frame
 *  zooms on (src/zoom.ts); without it the frame is the whole window. */
export type Step = { act: (page: Page, kept: Kept) => Promise<void>; hold: number; note: string; zoom?: (page: Page) => Locator[] };
/** `still`: a still image, not a clip: only its last frame is kept, as function/assets/still-<name>.png. */
export type Clip = { name: string; budget: number; steps: Step[]; still?: true };

const BUDGET_TOTAL = 30 * 1024 * 1024;

async function record(page: Page, clip: Clip, kept: Kept): Promise<{ bytes: number; frames: number }> {
  const frames: Frame[] = [];
  for (const s of clip.steps) {
    await s.act(page, kept);
    if (!s.hold) continue;
    await page.waitForTimeout(400);                                         // animations settle
    frames.push({ png: await shoot(page, viewport, s.zoom ? await focusBox(s.zoom(page), viewport) : undefined), ms: s.hold });
    if (process.env.CAPTURE_FRAMES) {                                       // each frame as a PNG, to check a story
      mkdirSync(process.env.CAPTURE_FRAMES, { recursive: true });
      writeFileSync(join(process.env.CAPTURE_FRAMES, `${clip.name}-${String(frames.length).padStart(2, '0')}.png`), frames[frames.length - 1].png);
    }
  }
  if (clip.still) {
    const png = frames[frames.length - 1].png;
    writeFileSync(join(assets, `still-${clip.name}.png`), png);
    return { bytes: png.length, frames: 1 };
  }
  const gif = join(assets, `clip-${clip.name}.gif`), still = join(assets, `clip-${clip.name}.png`);
  const bytes = writeGif(gif, frames);
  writeFileSync(still, frames[frames.length - 1].png);
  return { bytes, frames: frames.length };
}

async function main() {
  const wanted = process.argv.slice(2);
  const chosen = wanted.length ? clips.filter(c => wanted.includes(c.name)) : clips;
  if (wanted.length && chosen.length !== wanted.length) throw new Error(`unknown clip; the clips are ${clips.map(c => c.name).join(', ')}`);
  checkWorkOutsideGit(); setup();
  if (!existsSync(home) || !existsSync(join(home, 'sourcelegend.db'))) {
    if (process.env.CAPTURE_HOME) throw new Error(`CAPTURE_HOME=${home} holds no sourcelegend.db: copy the working home there first`);
    if (!existsSync(archive)) throw new Error(`no kept data: run generate first (on the owner's word)`);
    mkdirSync(work, { recursive: true });
    execFileSync('tar', ['-xzf', archive, '-C', work]);
  }
  const kept = JSON.parse(readFileSync(sessionsFile, 'utf8')) as Kept;
  rmSync(claudeLog, { force: true });
  mkdirSync(assets, { recursive: true });
  const app = await startProduct('none');
  const browser = await chromium.launch({ channel: 'chrome' });
  let total = 0;
  try {
    for (const clip of chosen) {
      const ctx = await browser.newContext({ viewport, deviceScaleFactor: SCALE, colorScheme: 'dark', reducedMotion: 'reduce' });   // the product in dark (owner, 2026-11-27)
      const page = await ctx.newPage();
      const r = await record(page, clip, kept);
      await ctx.close();
      total += r.bytes;
      const over = r.bytes > clip.budget ? `  OVER its budget of ${(clip.budget / 1048576).toFixed(1)} MB` : '';
      if (clip.still) { console.log(`still-${clip.name}.png  ${(r.bytes / 1024).toFixed(0)} KB`); continue; }
      console.log(`clip-${clip.name}.gif  ${r.frames} frames  ${(r.bytes / 1048576).toFixed(2)} MB${over}`);
    }
  } finally { await browser.close(); await app.stop(); }
  if (existsSync(claudeLog)) throw new Error(`claude was called while recording (see ${claudeLog}): a clip needs something generate did not make`);
  if (total > BUDGET_TOTAL) throw new Error('the clips together are over 30 MB');
  console.log(`no Claude call; ${(total / 1048576).toFixed(2)} MB in ${chosen.length} clip(s) written to ${assets}`);
}

if (import.meta.main) await main();
