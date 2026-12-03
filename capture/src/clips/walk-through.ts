// Clip 3 (Sessions): a walk-through, step by step, down into a sequence and the code.
import type { Page } from 'playwright';
import type { Clip } from '../record.ts';
import { click, collapseSidebar, flowView, hidePointer, openSession, panel, point, seq, step } from './util.ts';

/** The open step's body in the panel: its text and, once a call is picked, the call's card. */
const body = (p: Page) => panel(p).locator('.ch-body').first();
const card = (p: Page, name: string) => p.locator('cs-class-card').filter({ hasText: name }).first();
/** In step 5's sequence, the registry's ForceDisposeAsync() on each pipeline (ResiliencePipelineRegistry.cs:243). */
const call = (p: Page) => seq(p).filter({ hasText: 'ForceDisposeAsync()' }).first();

/** 3. A walk-through, step by step, down into a sequence and the code (the screenplay of 2026-11-22). Steps 3 to 5 (ids s2 to s4),
 *  so as not to repeat the main clip's steps 1, 2 and 6: step 3's text and the classes it lights; Next, and the diagram follows
 *  to step 4's control flow; step 5's sequence of the same disposal with a call in flight; one of its calls picked; its code. */
export const walkThrough: Clip = { name: 'walk-through', budget: 2 * 1048576, steps: [
  { note: 'step 3: its text, and the classes it talks about lit on the diagram', hold: 3200,
    zoom: p => [step(p, 2), body(p).locator('p').first(), card(p, 'ExecutionTrackingComponent'), card(p, 'ReloadableComponent')],
    act: async (p, k) => {
      await openSession(p, k.change); await collapseSidebar(p); await click(p, step(p, 2));
      await hidePointer(p); await p.mouse.move(5, 300);
    } },
  { note: 'Next', hold: 1500, zoom: p => [panel(p).locator('.ch-next'), body(p).locator('li').last()], act: async p => {
    await point(p, panel(p).locator('.ch-next'));
  } },
  { note: 'step 4: the diagram follows, the disposal that waits', hold: 2800,
    zoom: p => [p.locator('#flowstage .flow-head').first(), p.locator('#flowstage .fbox').first(), step(p, 3)],
    act: async p => { await panel(p).locator('.ch-next').click(); await hidePointer(p); await p.mouse.move(5, 300); } },
  { note: 'step 5: a sequence of the same disposal, with a call in flight', hold: 3000, zoom: p => flowView(p), act: async p => {
    await click(p, step(p, 4)); await hidePointer(p); await p.mouse.move(5, 300);
  } },
  { note: 'one of its calls picked: what it does', hold: 2600, zoom: p => [call(p), panel(p).locator('section.inspector')], act: async p => {
    await click(p, call(p));
    await panel(p).locator('section.inspector').scrollIntoViewIfNeeded();
  } },
  { note: 'the code at that call', hold: 3200, zoom: p => [p.locator('cs-code-view').first()], act: async p => {
    await click(p, panel(p).locator('section.inspector').getByRole('button', { name: 'Open code' }));
    await p.locator('cs-code-view .view-lines').waitFor({ timeout: 15000 });
    await hidePointer(p); await p.mouse.move(5, 300);
  } },
] };
