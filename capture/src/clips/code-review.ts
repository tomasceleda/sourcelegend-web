// Clip code-review (Home, "A central place for code review"; Issues, clip 10): decide on an issue in its code. R1 on the wait loop, Claude asked about it, you reply
// and mark it Fix it.
import type { Locator, Page } from 'playwright';
import type { Clip } from '../record.ts';
import { caption, click, collapseSidebar, drawPointer, hidePointer, openSession, point, step } from './util.ts';

/** Review issue R1, "Loop condition != 0 could spin on a negative count", on lines 46–55 of ExecutionTrackingComponent.cs. */
const R1 = 'th_23f37165504b';
/** The question `extra` asked Claude in R1's thread, stored with Claude's answer. */
const QUESTION = 'Can the count ever go negative?';
const REPLY = 'change it to > 0';

const box = (p: Page, text: string) => p.locator('#flowstage .fbox').filter({ hasText: text }).first();
const inCode = (p: Page, text: string) => p.locator('#flowstage').locator('.fbox, .fmsg').filter({ hasText: text }).first().locator('.incode');
const codeView = (p: Page) => p.locator('cs-code-view').first();
const thread = (p: Page) => codeView(p).locator(`cs-thread[data-thread="${R1}"]`);
const comment = (p: Page, text: string) => thread(p).locator('.th-comment').filter({ hasText: text }).first();
const composer = (p: Page) => thread(p).locator('.th-composer');
const replyBox = (p: Page) => thread(p).locator('textarea[aria-label="Reply"]');
/** The thread mark in the code's margin, on line 46: it shows or hides the line's threads. */
const glyph = (p: Page) => codeView(p).locator('.cv-glyph');
/** The same mark once the issue is marked Fix it (Monaco also leaves a stale copy of the old one, off the lines). */
const wrench = (p: Page) => codeView(p).locator('.cv-glyph.cv-glyph-fix');
/** The answer's link to the line that declares the counter. */
const lineLink = (p: Page) => comment(p, 'can\'t go negative').locator('a.code-link[title$="ExecutionTrackingComponent.cs:10"]');
/** Line `n`'s number in the code's margin. */
const lineNo = (p: Page, n: number) => codeView(p).locator('.line-numbers').filter({ hasText: new RegExp(`^\\s*${n}\\s*$`), visible: true });
/** The issue as it reads: its head (the Issue badge, severity, state, Fix it), R1's title and the review's list down to the
 *  author's reply, under the code line above the loop it opens over (Claude's paragraph below the list is left out). The head at
 *  HEAD_Y puts all of it in one frame at the full 2x, framed like the loop before it. */
const issueView = (p: Page) => {
  const first = thread(p).locator('.th-comment').first();
  return [lineNo(p, 45), thread(p).locator('.th-head'), first.locator('.md > p').first(), first.locator('li').filter({ hasText: 'Reply:' })];
};
const HEAD_Y = 400;

/** The code view's line numbers on screen, with their tops. */
async function lineYs(p: Page): Promise<{ n: number; y: number }[]> {
  return codeView(p).evaluate(v => {
    const top = v.querySelector('.cv-head')!.getBoundingClientRect().bottom, end = v.getBoundingClientRect().bottom;
    return [...v.querySelectorAll('.line-numbers')].map(e => {
      const r = e.getBoundingClientRect(); return { n: parseInt(e.textContent ?? '', 10), y: r.y, h: r.height };
    }).filter(l => l.h > 0 && !isNaN(l.n) && l.y >= top - 2 && l.y < end).sort((a, b) => a.y - b.y).map(({ n, y }) => ({ n, y }));
  });
}

/** Turns the wheel over the code view until `where()` gives a top within a line of `y`. The editor moves about 25 px a turn
 *  whatever the delta, and snaps to whole lines. `where` gives the way to turn while its target is out of sight. */
async function scrollTo(p: Page, y: number, where: () => Promise<{ top: number } | { dir: 1 | -1 }>, what: string) {
  const v = (await codeView(p).boundingBox())!;
  await p.mouse.move(v.x + v.width / 2, v.y + 90);
  for (let i = 0; i < 200; i++) {
    const w = await where();
    if ('top' in w && Math.abs(w.top - y) < 14) return;
    await p.mouse.wheel(0, 'top' in w ? Math.max(-100, Math.min(100, w.top - y)) : 100 * w.dir);
    await p.waitForTimeout(120);
  }
  throw new Error(`${what} not brought to ${y}`);
}
/** Line `n` of the code at `y`. */
async function lineAt(p: Page, n: number, y: number) {
  let dir: 1 | -1 = 1;
  await scrollTo(p, y, async () => {
    const lines = await lineYs(p), at = lines.find(l => l.n === n);
    if (at) return { top: at.y };
    if (lines.length) dir = n > lines[0].n ? 1 : -1;            // between lines a thread fills the view: keep the way
    return { dir };
  }, `line ${n}`);
}
/** The top of `el` (a part of the thread, which the editor keeps rendered) at `y`. */
export async function partAt(p: Page, el: Locator, y: number) {
  await scrollTo(p, y, async () => {
    const b = await el.boundingBox();
    if (!b) throw new Error(`not drawn: ${el}`);
    return { top: b.y };
  }, String(el));
}
/** The top of the code view's text, under its head. */
export async function codeTop(p: Page) { return (await codeView(p).locator('.cv-head').boundingBox())!.y + 40; }

/** The owner's mockup (Home, "Clip: code review"): the wait loop of DisposeAsync, added by the branch, carries an issue mark;
 *  clicking it opens R1; in its thread you ask Claude whether the count can go negative and Claude answers, with a link to the
 *  line that declares the counter; you reply "change it to > 0" and mark the issue Fix it.
 *  The question was asked for real by `extra` (2026-12-02) and is stored with its answer; the clip never presses Ask Claude.
 *  Typing it again would show it under its own stored answer (the editor cannot scroll the reply box clear of it), so the clip
 *  shows the stored question with the answer still below sight, cuts the 16 s the answer took, then shows it. The reply is a plain
 *  comment and Fix it a flag: neither calls Claude, both change the database, so the clip runs on a copy of the home. */
export const codeReview: Clip = { name: 'code-review', budget: 2 * 1048576, steps: [
  { note: 'set up: step 4\'s control flow, the loop\'s code docked right, the diff inline, R1 hidden behind its mark', hold: 0, act: async (p, k) => {
    await openSession(p, k.change); await collapseSidebar(p); await click(p, step(p, 3));
    await box(p, 'Executions still running?').waitFor();
    await click(p, inCode(p, 'Executions still running?'));
    await codeView(p).locator('.view-lines').first().waitFor({ timeout: 15000 });
    await codeView(p).locator('.cv-head button[title^="Dock right"]').click();
    await codeView(p).locator('.cv-head button').filter({ hasText: 'Inline' }).click();
    await hidePointer(p); await p.waitForTimeout(600);
    await lineAt(p, 46, 500);                                   // below R1's thread, which opens above it
    const g = (await glyph(p).boundingBox())!;
    await p.mouse.click(g.x + g.width / 2, g.y + g.height / 2);
    await thread(p).waitFor({ state: 'detached' });
    await codeView(p).locator('.cv-glyph.cv-glyph-folded').waitFor();
  } },
  { note: 'the wait loop of DisposeAsync, added by the branch, with an issue mark', hold: 2200, act: async p => {
    const g = (await glyph(p).boundingBox())!;                     // drawn only: a hover's card would cover the loop's first line
    await drawPointer(p, g.x + g.width - 2, g.y + g.height - 2);   // the tip at its corner: the mark stays in sight
  } },
  { note: 'closer: the mark on line 46, the loop\'s first line', hold: 1800,
    zoom: p => [glyph(p), lineNo(p, 39), lineNo(p, 57), codeView(p).locator('.view-line').filter({ hasText: 'while (HasPendingExecutions)' })],
    act: async () => {} },
  { note: 'the mark opens issue R1 over the loop: Loop condition != 0 could spin on a negative count, severity, the reviewer\'s comment',
    hold: 4600, zoom: issueView, act: async p => {
      await click(p, glyph(p));
      await thread(p).waitFor();
      await hidePointer(p);
      await partAt(p, thread(p).locator('.th-head'), HEAD_Y);
    } },
  { note: 'you ask Claude in the thread: Can the count ever go negative?', hold: 2400,
    zoom: p => [thread(p).locator('.th-comment').first().locator('p').last(), comment(p, QUESTION)], act: async p => {
      const q = (await comment(p, QUESTION).boundingBox())!, v = (await codeView(p).boundingBox())!;
      await partAt(p, comment(p, QUESTION), v.y + v.height - q.height - 8);   // the question at the bottom, the answer below it unseen
    } },
  { note: 'the wait, cut', hold: 1300, act: async p => {
    await hidePointer(p); await p.mouse.move(5, 300);
    await caption(p, 'Claude reads the code · 16 s cut');
  } },
  { note: 'Claude\'s answer: no, > 0 is only a guard; a link to the line that declares the counter', hold: 3600,
    zoom: p => [comment(p, QUESTION), comment(p, 'can\'t go negative').locator('.th-by'), comment(p, 'can\'t go negative').locator('li').first()],
    act: async p => {
      await p.evaluate(() => document.getElementById('capture-caption')?.remove());
      await partAt(p, comment(p, QUESTION), await codeTop(p));
      const b = (await lineLink(p).boundingBox())!;                // the pointer's tip at the link's end, its text left readable
      await p.mouse.move(b.x + b.width - 8, b.y + b.height - 6, { steps: 4 }); await drawPointer(p, b.x + b.width - 8, b.y + b.height - 6);
    } },
  { note: 'the link opens line 10: the counter is private', hold: 2000, zoom: p => [codeView(p)], act: async p => {
    await lineLink(p).click();
    await hidePointer(p); await p.waitForTimeout(600);
  } },
  { note: 'you reply: change it to > 0', hold: 2200, zoom: p => [composer(p), comment(p, 'can\'t go negative').locator('p').last()], act: async p => {
    await lineAt(p, 46, 700);                                      // back to the loop: R1's thread is drawn again above it
    await composer(p).waitFor();
    await partAt(p, composer(p), 520);
    await replyBox(p).focus();
    await p.keyboard.type(REPLY, { delay: 30 });
    await point(p, thread(p).locator('button.th-post'));
  } },
  { note: 'posted as a comment, no Claude', hold: 2000, zoom: p => [comment(p, REPLY), composer(p)], act: async p => {
    await thread(p).locator('button.th-post').click();
    await comment(p, REPLY).waitFor();
    await hidePointer(p);
    await partAt(p, composer(p), 520);
  } },
  { note: 'you mark the issue Fix it', hold: 2600, zoom: issueView,
    act: async p => {
      await partAt(p, thread(p).locator('.th-head'), HEAD_Y);
      const fix = thread(p).locator('button.th-fix');
      await click(p, fix);
      await thread(p).locator('button.th-fix[aria-pressed="true"]').waitFor();
      const b = (await fix.boundingBox())!;                          // the pointer on the button's edge, its label left readable
      await drawPointer(p, b.x + b.width - 6, b.y + b.height - 4);
    } },
  { note: 'R1 on the fix list: the wrench on the loop, and on its box in the flow', hold: 2800, act: async p => {
    await hidePointer(p);
    await lineAt(p, 46, 500);
    await click(p, wrench(p));                                     // hides the thread again: the mark is now a wrench
    await thread(p).waitFor({ state: 'detached' }); await p.waitForTimeout(300);
    const w = (await wrench(p).boundingBox())!;                    // the lines moved up under the pointer
    await p.mouse.move(5, 300);                                    // no hover card over the loop
    await drawPointer(p, w.x + w.width - 2, w.y + w.height - 2);
  } },
] };
