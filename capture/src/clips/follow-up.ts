// Clip 4 (Sessions): ask a follow-up and the story grows; then roll it back.
import { readFileSync } from 'node:fs';
import type { Locator, Page } from 'playwright';
import type { Clip } from '../record.ts';
import { sessionsFile } from '../config.ts';
import { caption, click, collapseSidebar, drawPointer, hidePointer, openSession, panel, point, step } from './util.ts';

/** The stored session's second follow-up (data/sessions.json): the one that added step 1, "The bug: a reload disposes a circuit
 *  breaker mid-call" (id s7), with its sequence. Typed, never sent: its stored answer is shown after the cut. */
const question = (JSON.parse(readFileSync(sessionsFile, 'utf8')) as { followUps: string[] }).followUps[1];
const typed = 'Add a new first step to the walk-through that de';
if (!question.startsWith(typed)) throw new Error('follow-up: the stored question no longer starts as the clip types it');
/** The chat turns of the stored session: the one before the question (the overview's why), and the question's. */
const BEFORE = 't_b5b4bb82478f', ASKED = 't_795406526be1';

const followBtn = (p: Page) => p.locator('button').filter({ hasText: 'Follow up' }).first();
const chat = (p: Page) => p.locator('cs-chat');
const reply = (p: Page, turn: string) => chat(p).locator(`li.msg.ai[data-turn="${turn}"]`);
const box = (p: Page) => chat(p).locator('cs-composer textarea');
const composer = (p: Page) => chat(p).locator('cs-composer');
const send = (p: Page) => composer(p).getByRole('button', { name: 'Send' });
const rollBack = (p: Page) => reply(p, BEFORE).getByText('Roll back to here');

/** Scrolls the chat's log so `el`'s top lies `gap` px under the chat's top edge, or its bottom `gap` px over the chat's bottom edge.
 *  (The box to ask in ends the log: it is in sight only at the log's end.) */
async function scrollLog(el: Locator, edge: 'top' | 'bottom', gap: number) {
  await el.evaluate((e, [edge, gap]) => {
    const ch = e.closest('cs-chat')!, c = ch.getBoundingClientRect(), r = e.getBoundingClientRect();
    ch.scrollTop += edge === 'top' ? r.top - c.top - (gap as number) : r.bottom - c.bottom + (gap as number);
  }, [edge, gap] as const);
  await el.page().waitForTimeout(300);
}

async function openChat(p: Page) {
  if (!await chat(p).isVisible()) await click(p, followBtn(p));
  await composer(p).waitFor();
}
async function closeChat(p: Page) {
  if (await chat(p).isVisible()) await followBtn(p).click();
  await chat(p).waitFor({ state: 'hidden' });
}

/** 4. Ask a follow-up and the story grows (D3, D19), then roll back (D10, D19). The question's start is typed, then all of it;
 *  cut; Claude's stored answer and the step it added; that step opened; the rollback to the version before the question, which
 *  drops the step again. The rollback runs no Claude: it replays the kept deltas (checked: no call logged). Never Send. */
export const followUp: Clip = { name: 'follow-up', budget: 2 * 1048576, steps: [
  { note: 'the chat: a question being typed', hold: 1600, zoom: p => [composer(p), send(p)], act: async (p, k) => {
    p.on('dialog', d => void d.accept());           // the rollback's "Drop the 2 later messages and their changes?"
    await openSession(p, k.change); await collapseSidebar(p);
    await openChat(p); await hidePointer(p);
    await box(p).focus();
    await p.keyboard.type(typed);
  } },
  { note: 'the whole question, with the bug report pasted', hold: 3000, zoom: p => [composer(p), send(p)], act: async p => {
    await p.keyboard.insertText(question.slice(typed.length));
    await box(p).evaluate(e => { e.scrollTop = 0; });
    await point(p, send(p));
  } },
  { note: 'the wait, cut', hold: 1300, act: async p => {
    await hidePointer(p); await p.mouse.move(5, 300);
    await caption(p, 'Claude answers · 1¼ minutes cut');
  } },
  { note: 'the stored answer: a new first step in the walk-through', hold: 3200,
    zoom: p => [reply(p, ASKED).locator('.bl'), reply(p, ASKED).locator('.tx > *').first(), reply(p, ASKED).locator('.tx li').first()],
    act: async p => {
      await p.evaluate(() => document.getElementById('capture-caption')?.remove());
      await box(p).fill('');
      await scrollLog(reply(p, ASKED), 'top', 4);
      await point(p, reply(p, ASKED).locator('[data-goto="step:s7"]').first(), 'left');
    } },
  { note: 'the new step opened: the bug, as a sequence', hold: 3000,
    zoom: p => [panel(p).locator('.ch-head').first(), step(p, 7), p.locator('#flowstage .flow-head').first(), p.locator('#flowstage .seq-heads')],
    act: async p => {
      await reply(p, ASKED).locator('[data-goto="step:s7"]').first().click();
      await hidePointer(p); await closeChat(p); await p.mouse.move(5, 300);
    } },
  { note: 'roll back to the reply before the question', hold: 2200,
    zoom: p => [reply(p, BEFORE).locator('.delta'), rollBack(p), chat(p).locator('li.msg.user').filter({ hasText: typed })], act: async p => {
      await openChat(p); await hidePointer(p);
      await scrollLog(rollBack(p), 'bottom', 150);
      // the pointer's tip on the button's start: it also hides the ↶, a glyph no font of the recording machine has
      const b = (await rollBack(p).boundingBox())!;
      await p.mouse.move(b.x + 2, b.y + b.height / 2, { steps: 4 }); await drawPointer(p, b.x + 1, b.y + 2);
    } },
  { note: 'rolled back: the chat ends before the question', hold: 2000,
    zoom: p => [reply(p, BEFORE).locator('.delta'), composer(p), followBtn(p)], act: async p => {
      await rollBack(p).click();
      await reply(p, ASKED).waitFor({ state: 'detached' });
      await hidePointer(p); await p.mouse.move(5, 300);
      await chat(p).evaluate(e => { e.scrollTop = e.scrollHeight; });
      await followBtn(p).filter({ hasText: '2' }).waitFor();
    } },
  { note: 'the walk-through as it was: 6 steps, version 1, the bug step gone', hold: 3200,
    zoom: p => [panel(p).getByText('version 1'), panel(p).locator('.ch-head')], act: async p => {
      await closeChat(p);
      await p.getByText('6 steps · version 1').waitFor();
      const open = panel(p).locator('.ch-head[aria-expanded="true"]');
      if (await open.count()) await open.first().click();     // folded: the list of steps, not the overview's text
      await p.mouse.move(5, 300);
    } },
] };
