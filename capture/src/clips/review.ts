// Clip 8 (Issues): issues from a review.
import { readFileSync } from 'node:fs';
import type { Page } from 'playwright';
import type { Clip } from '../record.ts';
import { baseUrl, review as reviewFile } from '../config.ts';
import { caption, click, collapseSidebar, hidePointer, openSession, point } from './util.ts';

const card = (p: Page) => p.locator('cs-wizard-card');
const issue = (p: Page, title: string) => p.locator('.cmenu').getByText(title).first();
/** A thread sits above the first line of its range: the code view scrolls until that line shows under the thread. */
async function showPinnedLine(p: Page, turns: number) {
  await p.waitForTimeout(600);
  const view = await p.locator('cs-code-view').first().boundingBox();
  if (!view) throw new Error('no code view');
  await p.mouse.move(view.x + view.width / 2, view.y + 120);           // over the code lines, not the thread
  for (let i = 0; i < turns; i++) { await p.mouse.wheel(0, 100); await p.waitForTimeout(300); }   // the editor moves a few lines a turn
}

/** 8. The mockup's screenplay: starting a session on a pull request, you are asked whether Claude should review the code
 *  first; the review travels with the prompt and you press Start; the review's findings become issues, each with a severity,
 *  each pinned to its code. The stored session's review is the pull request's own (src/review-1579.md, three comments
 *  written by people), so the clip picks *I have a report* and pastes that text: Claude did not write the review, it turned
 *  it into the issues. Start is pointed at, never pressed: the cut goes to the stored session, whose issues R1–R3 came from
 *  that text (pasted into its chat rather than on this page). The screenplay's "the review runs beside the map" belongs to a
 *  review that Claude runs (*Built-in review*): the stored data has none, so the clip does not show it. */
export const review: Clip = { name: 'review', budget: 2 * 1048576, steps: [
  { note: 'a pull request: its branch and what it merges into', hold: 2200, zoom: p => [card(p)], act: async p => {
    await p.goto(`${baseUrl}/`); await collapseSidebar(p); await p.locator('#new-prompt').waitFor();
    await click(p, p.getByRole('button', { name: '🔀 PR…' }));
    await card(p).locator('.bd-row .rd-ref').filter({ hasText: 'main' }).waitFor();
    await point(p, card(p).getByRole('button', { name: 'Next' }));
  } },
  { note: 'should Claude review the code first?', hold: 2800, zoom: p => [card(p)], act: async p => {
    await card(p).getByRole('button', { name: 'Next' }).click();
    await card(p).getByText('Should Claude review the code first?').waitFor();
    await point(p, card(p).getByRole('radio', { name: /^I have a report/ }));
  } },
  { note: 'the pull request\'s review, pasted', hold: 3000, zoom: p => [card(p).locator('.wz-q'), card(p).locator('.rpt-text')], act: async p => {
    await card(p).getByRole('radio', { name: /^I have a report/ }).check();
    const box = card(p).locator('.rpt-text');
    await box.fill(readFileSync(reviewFile, 'utf8'));
    await box.evaluate(e => { e.scrollTop = 0; });
    await hidePointer(p);
  } },
  { note: 'the focus step, passed', hold: 0, act: async p => {
    await card(p).getByRole('button', { name: 'Next' }).click();
    await card(p).getByRole('button', { name: 'Write the prompt' }).click();
    await p.locator('.ns-report-open').waitFor();
  } },
  { note: 'the review travels with the prompt', hold: 2200, zoom: p => [p.getByText('What do you want explained?'), p.locator('#new-prompt'), p.locator('.ns-start')], act: async p => {
    await point(p, p.locator('.ns-start'));
  } },
  { note: 'the wait, cut', hold: 1300, act: async p => { await hidePointer(p); await caption(p, 'Claude reads the branch and the review · 6 minutes cut'); } },
  { note: 'the map, with the issues counted', hold: 2400, zoom: p => [p.locator('.title-row h1'), p.locator('cs-class-card').filter({ hasText: 'ExecutionTrackingComponent' }).first(), p.locator('button.tb-comments')], act: async (p, k) => {
    await openSession(p, k.change); await collapseSidebar(p);
    await point(p, p.locator('button.tb-comments'), 'left');
  } },
  { note: 'the issues, each with a severity and its place in the code', hold: 3400, zoom: p => [p.locator('.cmenu')], act: async p => {
    await p.locator('button.tb-comments').click();
    await p.locator('.cmenu [data-filter="issues"]').click();
    await point(p, issue(p, 'R3 — No test'));
  } },
  { note: 'R3, high, pinned to its test', hold: 3200, zoom: p => [p.locator('cs-code-view').first()], act: async p => {
    await issue(p, 'R3 — No test').click();
    await p.locator('cs-code-view .view-lines').waitFor({ timeout: 15000 });
    await p.locator('.cv-head button[title^="Dock right"]').click();
    await hidePointer(p);
    await showPinnedLine(p, 6);
  } },
  { note: 'R2, low, pinned to its field', hold: 3200, zoom: p => [p.locator('cs-code-view').first()], act: async p => {
    await p.mouse.move(5, 300);
    await click(p, p.locator('button.tb-comments'));
    await click(p, issue(p, 'R2 — Pending-execution'));
    await hidePointer(p);
    await showPinnedLine(p, 4);
  } },
] };
