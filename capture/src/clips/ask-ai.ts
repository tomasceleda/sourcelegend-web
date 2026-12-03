// Clip ask-ai (Sessions, "2. See the diagrams", Ask AI): right-click a box of a step's diagram, Ask AI, and Claude's answer in the
// thread that stays on the box, with a link into the code. The answer is the one `extra` stored (data/sessions.json, `concept`):
// the question is typed, never sent; a cut shows the stored thread.
import type { Page } from 'playwright';
import type { Clip } from '../record.ts';
import { baseUrl } from '../config.ts';
import { caption, collapseSidebar, drawPointer, hidePointer, panel, point } from './util.ts';

/** The stored thread on box b6 "Switch to Open" of step s6's control flow f4 ("Opening the circuit"), and its question. */
const QUESTION = 'Why does the circuit open here and not in the strategy?';
/** The real answer's run (r_08f4abff5415) took 14 s. */
const CUT = 'Claude answers · 14 s cut';

const box = (p: Page) => p.locator('#flowstage .fbox[data-flow="f4"][data-block="b6"]');
const title = (p: Page) => box(p).locator('.fb-t');
const askAiItem = (p: Page) => p.getByRole('menuitem', { name: 'Ask AI', exact: true });
const overlay = (p: Page) => p.locator('#flowstage cs-block-threads');
const draft = (p: Page) => overlay(p).locator('cs-thread:not([data-thread])');
const draftBox = (p: Page) => draft(p).locator('.th-composer textarea[aria-label="Ask Claude"]');
const askBtn = (p: Page) => draft(p).locator('button.th-ask');
const stored = (p: Page) => overlay(p).locator('cs-thread[data-thread="th_4c2b091f1a64"]');
const answer = (p: Page) => stored(p).locator('.th-comment.ai');
const link = (p: Page) => answer(p).locator('.code-link[data-loc*="CircuitBreakerResilienceStrategy.cs:32"]').first();

/** Opens the session on step s6's control view. The page keeps its last view across reloads: wait for the walk-through's steps. */
async function openStep(p: Page, id: string) {
  await p.goto(`${baseUrl}/s/${id}`);
  await panel(p).locator('.ch-head[data-ref^="step:"]').first().waitFor({ timeout: 30_000 });
  await p.waitForLoadState('networkidle');
  await collapseSidebar(p);
  const head = panel(p).locator('.ch-head[data-ref="step:s6"]');
  if (await head.getAttribute('aria-expanded') !== 'true') await head.click();
  await p.locator('button[data-view=control]').first().click();
  await title(p).waitFor();
  await p.waitForTimeout(500);
}

/** Ask AI on a box of a step's control flow: the draft opens on the box, the question typed; cut; the stored thread with Claude's
 *  answer (AI badge, file:line links); its link opens the code at those lines. Never Ask Claude: no Claude call. */
export const askAi: Clip = { name: 'ask-ai', budget: 2 * 1048576, steps: [
  { note: 'a step\'s control flow: the box "Switch to Open"', hold: 2000, act: async (p, k) => {
    await openStep(p, k.concept);
    await title(p).evaluate(e => e.scrollIntoView({ block: 'center' }));
    await p.mouse.move(5, 300);
  } },
  { note: 'right-click the box: Ask AI', hold: 1800, zoom: p => [box(p), askAiItem(p)], act: async p => {
    // on the title's right end, so the menu leaves the box's title in sight
    const b = (await title(p).boundingBox())!, at = { x: b.width - 24, y: b.height / 2 };
    await p.mouse.move(b.x + at.x, b.y + at.y, { steps: 4 }); await drawPointer(p, b.x + at.x, b.y + at.y);
    await title(p).click({ button: 'right', position: at });
    await askAiItem(p).waitFor();
    await point(p, askAiItem(p));
  } },
  { note: 'the question, typed in the thread on the box', hold: 2600, zoom: p => [overlay(p).locator('.bt-head'), draft(p)], act: async p => {
    await askAiItem(p).click();
    await draftBox(p).waitFor(); await hidePointer(p);
    await draftBox(p).focus();
    await p.keyboard.type(QUESTION, { delay: 15 });
    await point(p, askBtn(p));
  } },
  { note: 'the wait, cut', hold: 1300, zoom: p => [overlay(p).locator('.bt-head'), draft(p)], act: async p => {
    await hidePointer(p); await p.mouse.move(5, 300);
    await caption(p, CUT);
    // the frame zooms on the draft: the caption's words go under its question, on a band of their own
    const d = (await draft(p).boundingBox())!, b = { x: d.x, width: d.width, y: d.y + d.height, height: 60 };
    await p.evaluate(([x, y]) => {
      const el = document.getElementById('capture-caption')!;
      el.style.justifyContent = 'flex-start'; el.style.alignItems = 'flex-start';
      el.innerHTML = `<span style="position:absolute;left:${x}px;top:${y}px;transform:translate(-50%,-50%);white-space:nowrap;background:rgba(15,23,42,.92);padding:10px 22px;border-radius:10px">${el.textContent}</span>`;
    }, [b.x + b.width / 2, b.y + b.height / 2]);
  } },
  { note: 'Claude\'s answer in the thread on the box, with links into the code', hold: 4200,
    zoom: p => [overlay(p).locator('.bt-head'), stored(p).locator('.th-comment').first(), answer(p).locator('.th-by'), link(p)], act: async p => {
    await p.evaluate(() => document.getElementById('capture-caption')?.remove());
    await draftBox(p).fill('');
    await draft(p).locator('button.th-cancel').click();
    await answer(p).waitFor();
    await point(p, link(p));
  } },
  { note: 'the link opens the code at those lines', hold: 3600, act: async p => {
    await link(p).click();
    await p.locator('cs-code-view .view-lines').waitFor({ timeout: 15000 });
    // docked right, beside the thread; by the keyboard: a pointer down outside the overlay would close it
    await p.locator('.cv-head button[title^="Dock right"]').focus(); await p.keyboard.press('Enter');
    await p.waitForTimeout(600);
    await point(p, link(p));
  } },
] };
