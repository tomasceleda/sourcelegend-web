// Home's main clip.
import type { Clip } from '../record.ts';
import { baseUrl } from '../config.ts';
import { caption, click, collapseSidebar, flowView, hidePointer, openSession, point, seq, step } from './util.ts';

/** Home's main clip, the owner's script (2026-11-27): the prompt, cut; the bug's sequence (step 1); step 2; the fix (step 6,
 *  id s5) as its classes, then its sequence; the counting call's menu, its code and diff; the code following the diagram;
 *  review comment R1 and Claude's answer. Each frame zooms on what matters in it. */
export const main: Clip = { name: 'main', budget: 4 * 1048576, steps: [
  { note: 'the prompt being typed', hold: 900, zoom: p => [p.getByText('What do you want explained?'), p.locator('#new-prompt'), p.locator('.ns-start')], act: async p => {
    await p.goto(`${baseUrl}/`); await collapseSidebar(p); await p.locator('#new-prompt').waitFor();
    await p.locator('#new-prompt').pressSequentially('Explain the chan', { delay: 0 });
  } },
  { note: 'the prompt and the branch, ready to start', hold: 1600, zoom: p => [p.getByText('What do you want explained?'), p.locator('#new-prompt'), p.locator('.ns-start')], act: async p => {
    await p.locator('#new-prompt').fill('Explain the changes on this branch');
    await p.locator('.ns-pick').click();
    const row = p.locator('cs-branch-diff .bd-row').first();
    await row.locator('.rd-diff').click();
    await p.locator('dialog.branchdlg[open] .bs-go').click();
    await row.locator('.rd-ref').filter({ hasText: 'main' }).waitFor();
    await p.locator('.bd-done').click();
    await point(p, p.locator('.ns-start'));
  } },
  { note: 'the wait, cut', hold: 1300, act: async p => { await hidePointer(p); await caption(p, 'Claude reads the branch · 5½ minutes cut'); } },
  { note: 'step 1: the bug on main, as a sequence', hold: 3200, zoom: p => flowView(p), act: async (p, k) => {
    await openSession(p, k.change); await collapseSidebar(p); await click(p, step(p, 7)); await hidePointer(p);
  } },
  { note: 'step 2', hold: 2200, zoom: p => flowView(p), act: async p => { await click(p, step(p, 1)); await hidePointer(p); } },
  { note: 'step 6, the fix: its classes', hold: 2600, zoom: p => [p.locator('cs-class-card').filter({ hasText: 'ExecutionTrackingComponent' }).first(), p.locator('cs-class-card').filter({ hasText: 'CircuitStateController' }).first(), p.locator('button[data-view=structure]').first()], act: async p => {
    await click(p, step(p, 5)); await click(p, p.locator('button[data-view=structure]').first()); await hidePointer(p);
  } },
  { note: 'its sequence: the same scenario on the branch, what it adds marked', hold: 2800, zoom: p => [p.locator('#flowstage .seq-heads').first(), seq(p).filter({ hasText: 'result (count' }).first()], act: async p => {
    await click(p, p.locator('button[data-view=sequence]').first()); await hidePointer(p);
  } },
  { note: 'the menu of the call that counts', hold: 2000, zoom: p => [seq(p).filter({ hasText: 'count +1' }).first(), p.getByText('Raise issue').last()], act: async p => {
    await point(p, seq(p).filter({ hasText: 'count +1' }).first());
    await seq(p).filter({ hasText: 'count +1' }).first().click({ button: 'right' });
    await point(p, p.getByText('Open code', { exact: true }).last());
  } },
  { note: 'its code, as the diff', hold: 3000, zoom: p => [p.locator('cs-code-view').first()], act: async p => {
    await p.getByText('Open code', { exact: true }).last().click();
    await p.locator('cs-code-view .view-lines').waitFor({ timeout: 15000 });
    await p.locator('.cv-head button[title^="Dock right"]').click();
    await click(p, p.locator('.cv-head button[data-mode=inline]'));
    await hidePointer(p);
  } },
  { note: 'the code follows the diagram', hold: 3000, zoom: p => [seq(p).filter({ hasText: 'count > 0' }).first(), p.locator('cs-code-view').first(), seq(p).first()], act: async p => {
    await point(p, seq(p).filter({ hasText: 'count > 0' }).first());
  } },
  { note: 'the issues', hold: 1600, zoom: p => [p.locator('button.tb-comments'), p.getByText('Copy unresolved')], act: async p => {
    await p.mouse.move(5, 300);
    await click(p, p.locator('button.tb-comments'));
    await point(p, p.getByText('R1 — Loop condition').first());
  } },
  { note: 'R1 and Claude\'s answer', hold: 4000, zoom: p => [p.locator('cs-code-view').first()], act: async p => {
    await p.getByText('R1 — Loop condition').first().click();
    await hidePointer(p);
    await p.waitForTimeout(600);
    await p.locator('.cv-head button[data-mode=final]').click(); await p.waitForTimeout(400);
    await p.mouse.move(960, 260); await p.mouse.wheel(0, 300);
  } },
] };
