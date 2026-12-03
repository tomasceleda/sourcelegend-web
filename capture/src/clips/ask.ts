// Clip 1 (Sessions): ask in plain words, get a diagram of the change.
import type { Clip } from '../record.ts';
import { baseUrl } from '../config.ts';
import type { Page } from 'playwright';
import { caption, click, collapseSidebar, hidePointer, openSession, point, step } from './util.ts';

/** A modal dialog lies in the browser's top layer, above any z-index: the drawn pointer goes into it to be seen, and back. */
async function pointerOnTop(page: Page, into: string) {
  await page.evaluate(sel => { const el = document.getElementById('capture-pointer'); if (el) document.querySelector(sel)?.appendChild(el); }, into);
}

/** 1. The mockup's screenplay: you type "Explain the changes on this branch" and press Start; the session shows what it
 *  compares, the branch and its base; the wait is cut; the diagram appears, the changed classes and the related classes they work with, in lanes;
 *  the story opens beside it, step by step. Start is pointed at, never pressed: the cut goes to the stored session. */
export const ask: Clip = { name: 'ask', budget: 2 * 1048576, steps: [
  { note: 'the prompt being typed', hold: 1000, zoom: p => [p.getByText('What do you want explained?'), p.locator('#new-prompt'), p.locator('.ns-start')], act: async p => {
    await p.goto(`${baseUrl}/`); await collapseSidebar(p); await p.locator('#new-prompt').waitFor(); await p.waitForLoadState('networkidle');
    await p.locator('#new-prompt').pressSequentially('Explain the chan', { delay: 0 });
    if (await p.locator('#new-prompt').inputValue() !== 'Explain the chan') await p.locator('#new-prompt').fill('Explain the chan');   // a late render may drop keys
  } },
  { note: 'the branch, diffed against its base like a pull request', hold: 2600, zoom: p => [p.locator('dialog.branchdlg[open]')], act: async p => {
    await p.locator('#new-prompt').fill('Explain the changes on this branch');
    await click(p, p.locator('.ns-pick'));
    await p.locator('cs-branch-diff .bd-row').first().locator('.rd-diff').click();
    await point(p, p.locator('dialog.branchdlg[open] .bs-go'));
    await pointerOnTop(p, 'dialog.branchdlg[open]');
  } },
  { note: 'what the session will compare, ready to start', hold: 1800, zoom: p => [p.getByText('What do you want explained?'), p.locator('#new-prompt'), p.locator('.ns-start')], act: async p => {
    await p.locator('dialog.branchdlg[open] .bs-go').click();
    await pointerOnTop(p, 'body');
    await p.locator('cs-branch-diff .bd-row').first().locator('.rd-ref').filter({ hasText: 'main' }).waitFor();
    await p.locator('.bd-done').click();
    await point(p, p.locator('.ns-start'));
  } },
  { note: 'the wait, cut', hold: 1300, act: async p => { await hidePointer(p); await caption(p, 'Claude reads the branch · 5½ minutes cut'); } },
  { note: 'the session: the branch and its base', hold: 2600, zoom: p => [p.locator('.title-row h1'), p.locator('cs-repo-button'), p.locator('cs-chat .fb-line').first()], act: async (p, k) => {
    await openSession(p, k.change); await collapseSidebar(p);
    await p.getByRole('button', { name: /^Follow up/ }).click();
    await p.locator('cs-chat .msg.user').first().scrollIntoViewIfNeeded();
  } },
  { note: 'the diagram: the changed classes and the related classes they work with, in lanes', hold: 3200, zoom: p => [p.locator('cs-class-card'), p.locator('cs-diff-legend')], act: async p => {
    await p.getByRole('button', { name: /^Follow up/ }).click();
  } },
  { note: 'the story beside it: step 1', hold: 3600, act: async p => { await click(p, step(p, 7)); await hidePointer(p); } },
  { note: 'step 2', hold: 3000, act: async p => { await click(p, step(p, 1)); await hidePointer(p); } },
  { note: 'step 3: its classes marked on the map', hold: 3000, zoom: p => [p.locator('cs-class-card').filter({ hasText: 'ExecutionTrackingComponent' }).first(), p.locator('cs-class-card').filter({ hasText: 'ReloadableComponent' }).first(), p.locator('#panel .ch-head')], act: async p => { await click(p, step(p, 2)); await hidePointer(p); } },
] };
