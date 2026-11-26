// The clips' stories (design: Features, "What each clip shows, step by step"). A step acts, then holds its frame for `hold` ms.
import type { Clip } from '../record.ts';
import { baseUrl } from '../config.ts';
import { caption, click, collapseSidebar, hidePointer, openSession, point } from './util.ts';

const panel = (p: import('playwright').Page) => p.locator('#panel');
const step = (p: import('playwright').Page, n: number) => panel(p).locator(`.ch-head[data-ref="step:s${n}"]`);
const view = (p: import('playwright').Page, v: string) => p.locator(`cs-diff-legend .dm-views button[data-view="${v}"]`);

/** 1. Ask in plain words, get a diagram of the change. */
const ask: Clip = { name: 'ask', budget: 2 * 1048576, steps: [
  { note: 'the new-session page', hold: 900, act: async p => {
    await p.goto(`${baseUrl}/`); await collapseSidebar(p); await p.locator('#new-prompt').waitFor();
    await p.locator('#new-prompt').pressSequentially('Explain the chan', { delay: 0 });
  } },
  { note: 'the prompt typed', hold: 1300, act: async p => { await p.locator('#new-prompt').fill('Explain the changes on this branch'); } },
  { note: 'the branch and what it is compared with', hold: 2200, act: async p => {
    await click(p, p.locator('.ns-pick'));
    const row = p.locator('cs-branch-diff .bd-row').first();
    await row.locator('.rd-diff').click();
    await p.locator('dialog.branchdlg[open] .bs-go').click();
    await row.locator('.rd-ref').filter({ hasText: 'main' }).waitFor();
    await point(p, row.locator('.rd-ref'));
  } },
  { note: 'ready to start', hold: 1300, act: async p => { await p.locator('.bd-done').click(); await point(p, p.locator('.ns-start')); } },
  { note: 'the wait, cut', hold: 1300, act: async p => { await hidePointer(p); await caption(p, 'Claude reads the branch · 5½ minutes cut'); } },
  { note: 'the diagram of the change', hold: 3200, act: async (p, k) => { await openSession(p, k.change); await collapseSidebar(p); } },
  { note: 'the walk-through on its first step', hold: 3000, act: async p => { await click(p, step(p, 1)); await hidePointer(p); } },
] };

/** 2. Changes marked from the real diff; Before / Changes / After. */
const realDiff: Clip = { name: 'real-diff', budget: 2 * 1048576, steps: [
  { note: 'the Changes view', hold: 2200, act: async (p, k) => { await openSession(p, k.change); await collapseSidebar(p); } },
  { note: 'a new class', hold: 1800, act: async p => {
    await point(p, p.locator('cs-class-card').filter({ hasText: 'ExecutionTrackingComponent' }).first().getByText('ExecutionTrackingComponent', { exact: true }));
  } },
  { note: 'a changed method, its diff on hover', hold: 3200, act: async p => {
    await p.mouse.move(5, 300); await p.locator('#cs-hovercard').waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
    const m = p.locator('cs-class-card').filter({ hasText: 'ResiliencePipelineExtensions' }).locator('.micon.mk-changed').first().locator('xpath=..');
    await point(p, m);
    await p.locator('#cs-hovercard .hc-code[data-side="base"]').waitFor({ timeout: 8000 }).catch(() => console.log('  (the hover card shows no Base)'));
  } },
  { note: 'Before', hold: 2200, act: async p => { await p.mouse.move(5, 5); await click(p, view(p, 'before')); } },
  { note: 'After', hold: 2200, act: async p => { await click(p, view(p, 'after')); } },
  { note: 'Changes again', hold: 1500, act: async p => { await click(p, view(p, 'changes')); await hidePointer(p); } },
] };

/** 3. A walk-through, step by step, down into a sequence and the code. */
const walkThrough: Clip = { name: 'walk-through', budget: 2 * 1048576, steps: [
  { note: 'step 1', hold: 2600, act: async (p, k) => { await openSession(p, k.change); await collapseSidebar(p); await click(p, step(p, 1)); await hidePointer(p); } },
  { note: 'next step: the diagram follows', hold: 2400, act: async p => { await click(p, panel(p).locator('.ch-next')); await hidePointer(p); } },
  { note: 'a later step: a call still in flight', hold: 2200, act: async p => { await click(p, step(p, 4)); await hidePointer(p); } },
  { note: 'its sequence', hold: 2600, act: async p => { await click(p, p.locator('button[data-view=sequence]')); } },
  { note: 'a call in the sequence', hold: 1800, act: async p => {
    const msg = p.locator('#flowstage .fmsg').filter({ hasText: 'ExecuteCore' }).first();
    await click(p, msg);
  } },
  { note: 'the code of that call', hold: 3200, act: async p => {
    await click(p, p.locator('section.inspector').getByRole('button', { name: 'Open code' }));
    await p.locator('cs-code-view .view-lines').waitFor({ timeout: 15000 });
    await hidePointer(p);
  } },
] };

export const clips: Clip[] = [ask, realDiff, walkThrough];
