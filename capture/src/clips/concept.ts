// Home's clip "understanding, into the detail": a question about code with no branch picked, down into a step's control flow,
// a block's subdiagram, the code, the data flow, and an answer on a box.
import type { Locator, Page } from 'playwright';
import type { Clip } from '../record.ts';
import { baseUrl } from '../config.ts';
import { caption, click, collapseSidebar, drawPointer, hidePointer, panel, point } from './util.ts';

const QUESTION = 'How does the circuit breaker decide to open?';
const WHY = 'Why does the circuit open here and not in the strategy?';   // asked by extra.ts
const WHY_THREAD = 'th_4c2b091f1a64';

const stage = (p: Page) => p.locator('#flowstage');
/** A box of step 6's control flow f4 "Opening the circuit" (b2 "Ask the break rule", b5 "Set blocked-until", b6 "Switch to
 *  Open"), and its title: a click there, not on a method line, which is a link of its own. */
const box = (p: Page, b: string) => stage(p).locator(`.fbox[data-flow="f4"][data-block="${b}"]`);
const title = (p: Page, b: string) => box(p, b).locator('.fb-t');
const head = (p: Page) => stage(p).locator('.flow-head').first();
const crumbs = (p: Page) => p.locator('cs-crumb-bar');
const codeView = (p: Page) => p.locator('cs-code-view').first();
const chip = (p: Page, e: string) => stage(p).locator(`.dchip[data-block="${e}"]`);
const node = (p: Page, n: string) => stage(p).locator(`.dnode[data-block="${n}"]`);
const overlay = (p: Page) => stage(p).locator('cs-block-threads');
/** The box's thread in the overlay (not the new-thread draft above it). */
const thread = (p: Page) => overlay(p).locator(`cs-thread[data-thread="${WHY_THREAD}"]`);
/** The overlay's new-thread draft (the stored thread below it has a reply box of its own). */
const draft = (p: Page) => overlay(p).locator('.th-composer').filter({ has: p.locator('textarea[aria-label="Ask Claude"]') });
const zoomPrompt = (p: Page): Locator[] => [p.getByText('What do you want explained?'), p.locator('#new-prompt'), p.locator('.ns-start')];

/** A right-click at the end of a box's title: the menu opens beside the title, not over it. */
async function menuOn(page: Page, target: Locator) {
  await target.scrollIntoViewIfNeeded();
  const b = await target.boundingBox();
  if (!b) throw new Error(`nothing to right-click: ${target}`);
  const x = b.x + b.width - 3, y = b.y + b.height / 2;
  await page.mouse.move(x, y, { steps: 4 }); await drawPointer(page, x, y);
  await page.mouse.click(x, y, { button: 'right' });
}

/** Before the question is asked the box has no thread: while it is typed, the stored thread and the box's 💬 marker are hidden
 *  (drawn over by the capture, like the caption), and shown again with the answer. */
async function hideAnswer(page: Page, hide: boolean) {
  await page.evaluate(([hide, id]) => {
    document.getElementById('capture-hide')?.remove();
    if (!hide) return;
    const el = document.createElement('style'); el.id = 'capture-hide';
    el.textContent = `cs-thread[data-thread="${id}"], #flowstage .fbox[data-flow="f4"][data-block="b6"] cs-flow-marks { visibility: hidden }`;
    document.head.appendChild(el);
  }, [hide, WHY_THREAD] as const);
}

async function uncaption(page: Page) {
  await page.evaluate(() => document.getElementById('capture-caption')?.remove());
}

/** The concept session (data/sessions.json "concept"), at step 6's control flow. The page keeps the view last shown: wait for the
 *  walk-through, then pick the step and its control flow. */
async function openStep(page: Page, id: string) {
  await page.goto(`${baseUrl}/s/${id}`);
  await page.locator('#panel .ch-head[data-ref^="step:"]').first().waitFor({ timeout: 30_000 });
  await page.waitForLoadState('networkidle');
  await collapseSidebar(page);
  await panel(page).locator('.ch-head[data-ref="step:s6"]').click();
  await page.locator('button[data-view=control]').first().click();
  await box(page, 'b6').waitFor({ timeout: 15_000 });
}

/** The owner's mockup (Home, "Clip: understanding, into the detail"): a question typed with no branch picked, the wait cut, the
 *  session at its step on opening the circuit; a block clicked into its subdiagram and back; a box's code docked beside the
 *  diagram, which lights the lines of the boxes pointed at; the step's data flow and what an arrow carries; Ask AI on a box and
 *  Claude's answer, with links into the code. Every answer is stored: Start and Ask Claude are pointed at, never pressed. */
export const concept: Clip = { name: 'concept', budget: 2 * 1048576, steps: [
  { note: 'a question about the code, no branch picked', hold: 900, zoom: zoomPrompt, act: async p => {
    await p.goto(`${baseUrl}/`); await collapseSidebar(p); await p.locator('#new-prompt').waitFor(); await p.waitForLoadState('networkidle');
    await p.locator('#new-prompt').pressSequentially('How does the circuit', { delay: 0 });
    if (await p.locator('#new-prompt').inputValue() !== 'How does the circuit') await p.locator('#new-prompt').fill('How does the circuit');
  } },
  { note: 'ready to start', hold: 1500, zoom: zoomPrompt, act: async p => {
    await p.locator('#new-prompt').fill(QUESTION);
    await point(p, p.locator('.ns-start'));
  } },
  { note: 'the wait, cut', hold: 1300, act: async p => { await hidePointer(p); await caption(p, 'Claude reads the code · 6½ minutes cut'); } },
  { note: 'the session: step 6, opening the circuit, as a control flow', hold: 2800, act: async (p, k) => {
      await openStep(p, k.concept); await p.mouse.move(5, 300);
    } },
  { note: 'a block clicked: its subdiagram', hold: 2800, zoom: p => [crumbs(p), head(p), stage(p).locator('.fbox').first()], act: async p => {
    await click(p, title(p, 'b2')); await hidePointer(p);
    await crumbs(p).getByText('Ask the break rule').waitFor();
    await stage(p).getByText('Asking the break rule').first().waitFor();
    await p.mouse.move(5, 300);
  } },
  { note: 'back up to the step; a box\'s menu: Open code', hold: 1700, zoom: p => [box(p, 'b5'), box(p, 'b6'), p.locator('.ctx[role=menu]')], act: async p => {
    await crumbs(p).getByRole('button', { name: /^step: / }).click();
    await menuOn(p, title(p, 'b5'));
    await point(p, p.getByRole('menuitem', { name: 'Open code', exact: true }));
  } },
  { note: 'its code, docked beside the diagram', hold: 2200, act: async p => {
    await p.getByRole('menuitem', { name: 'Open code', exact: true }).click();
    await codeView(p).locator('.view-lines').waitFor({ timeout: 15_000 });
    await p.locator('.cv-head button[title^="Dock right"]').click();
    await hidePointer(p); await p.mouse.move(5, 300); await p.waitForTimeout(400);
  } },
  { note: 'a box pointed at: its line lights up in the code', hold: 2200, act: async p => { await point(p, title(p, 'b6')); } },
  { note: 'another box: the code follows', hold: 2200, act: async p => { await box(p, 'b2').scrollIntoViewIfNeeded(); await point(p, title(p, 'b2')); } },
  { note: 'the step\'s data flow: what opening the circuit writes and sends', hold: 2400,
    zoom: p => [head(p), node(p, 'n1'), node(p, 'n4'), chip(p, 'e4')], act: async p => {
    await hidePointer(p); await p.mouse.move(5, 300);
    await codeView(p).locator('.cv-close').click();
    await click(p, p.locator('button[data-view=data]').first()); await hidePointer(p);
    await chip(p, 'e4').waitFor();
    await head(p).scrollIntoViewIfNeeded();
    await p.mouse.move(5, 300);
  } },
  { note: 'an arrow pointed at: the fields it carries', hold: 3000, zoom: p => [chip(p, 'e4'), node(p, 'n4'), node(p, 'n5'), p.locator('#cs-hovercard')], act: async p => {
    await chip(p, 'e4').scrollIntoViewIfNeeded();
    await point(p, chip(p, 'e4'));
    await p.waitForTimeout(800);
  } },
  { note: 'back to the control flow; a box\'s menu: Ask AI', hold: 1700, zoom: p => [box(p, 'b5'), box(p, 'b6'), p.locator('.ctx[role=menu]')], act: async p => {
    await hidePointer(p); await p.mouse.move(5, 300);
    await click(p, p.locator('button[data-view=control]').first());
    await hideAnswer(p, true);
    await menuOn(p, title(p, 'b6'));
    await point(p, p.getByRole('menuitem', { name: 'Ask AI', exact: true }));
  } },
  { note: 'the question, at the box', hold: 1800, zoom: p => [draft(p)], act: async p => {
    await p.getByRole('menuitem', { name: 'Ask AI', exact: true }).click();
    await draft(p).locator('textarea').fill(WHY);
    await point(p, draft(p).locator('button.th-ask'));
  } },
  { note: 'the wait, cut', hold: 1100, act: async p => { await hidePointer(p); await caption(p, 'Claude answers · 14 seconds cut'); } },
  { note: 'Claude\'s answer on the box, with links into the code', hold: 4200, zoom: p => [overlay(p).locator('.th-comment.ai').first(), thread(p)], act: async p => {
    await uncaption(p); await hideAnswer(p, false);
    await draft(p).locator('textarea').fill('');
    await draft(p).locator('.th-cancel').click();     // the draft goes; the stored thread stays
    await thread(p).locator('.th-comment.ai').waitFor();
    await thread(p).scrollIntoViewIfNeeded();
  } },
] };
