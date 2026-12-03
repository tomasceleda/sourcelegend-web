// Clip 9 (Issues): see what an issue is about, on the map and on a timeline.
import type { Page } from 'playwright';
import type { Clip } from '../record.ts';
import { click, collapseSidebar, drawPointer, flowView, hidePointer, openSession, point, seq, step } from './util.ts';

/** A box of the control flow on screen, by its text. */
const box = (p: Page, text: string) => p.locator('#flowstage .fbox').filter({ hasText: text }).first();
/** An item's dimmed marker: the open issues on its code (D55). */
const inCode = (p: Page, text: string) => p.locator('#flowstage').locator('.fbox, .fmsg').filter({ hasText: text }).first().locator('.incode');
const thread = (p: Page) => p.locator('cs-code-view cs-thread').filter({ hasText: 'Loop condition' }).first();
const lineNo = (p: Page, n: number) => p.locator('cs-code-view .line-numbers').filter({ hasText: new RegExp(`^${n}$`) });
const hoverCard = (p: Page) => p.locator('#cs-hovercard');

/** Review issue R1, on the disposal wait loop of ExecutionTrackingComponent.DisposeAsync (lines 46–55), where the running call and
 *  disposal meet. Its range carries no symbol key, so the class view shows no marker; the method's control flow (step 4) and the
 *  step-5 sequence show it on the items whose lines it overlaps (D55). The story: the issue on its method's flow, the issue itself
 *  in the code, folded to a line over its lines; then step 5's sequence, a call in flight and the registry's disposal side by side,
 *  and the issue on the message where disposal waits for that call. */
export const issue: Clip = { name: 'issue', budget: 2 * 1048576, steps: [
  { note: 'step 4, DisposeAsync\'s control flow: the issue on the wait loop', hold: 2800,
    zoom: p => [p.locator('#flowstage .flow-head').first(), box(p, 'Executions still running?'), box(p, 'Wait one SleepDelay')], act: async (p, k) => {
      await openSession(p, k.change); await collapseSidebar(p); await click(p, step(p, 3));
      await box(p, 'Executions still running?').waitFor(); await hidePointer(p); await p.mouse.move(5, 300);
      const b = await inCode(p, 'Executions still running?').boundingBox();   // drawn only: a hover would cover the loop with the box's card
      if (b) await drawPointer(p, b.x + b.width / 2, b.y + b.height / 2);
    } },
  { note: 'the issue in the code: review comment R1 and Claude\'s answer', hold: 3600, zoom: p => [thread(p)], act: async p => {
    await click(p, inCode(p, 'Executions still running?'));
    await p.locator('cs-code-view .view-lines').waitFor({ timeout: 15000 });
    await p.locator('.cv-head button[title^="Dock right"]').click();
    await hidePointer(p); await p.waitForTimeout(600);
    await p.mouse.move(960, 400); await p.mouse.wheel(0, 280); await p.waitForTimeout(400);
  } },
  { note: 'folded to its line, over lines 46–55, beside the loop on the map', hold: 2800,
    zoom: p => [box(p, 'Executions still running?'), box(p, 'Wait one SleepDelay'), thread(p), lineNo(p, 55)], act: async p => {
      await thread(p).locator('button.th-collapse').click(); await p.waitForTimeout(400);
      await p.mouse.move(300, 500); await p.mouse.wheel(0, 160); await p.waitForTimeout(400);
    } },
  { note: 'step 5\'s sequence: a call in flight while the registry is disposed', hold: 3200, zoom: p => flowView(p), act: async p => {
    await p.locator('.cv-head button[title^="Close"]').click();
    await click(p, step(p, 4)); await hidePointer(p);
    await seq(p).filter({ hasText: 'wait 1 s' }).first().waitFor();
  } },
  { note: 'one path: the call entered before disposal, counted', hold: 2400,
    zoom: p => [p.locator('#flowstage .seq-heads').first(), seq(p).filter({ hasText: 'ExecuteCore' }).first(), hoverCard(p)], act: async p => {
      await point(p, seq(p).filter({ hasText: 'ExecuteCore' }).first());
      await hoverCard(p).filter({ hasText: 'the tracker counts it' }).waitFor();
    } },
  { note: 'the other path: the application disposes the registry', hold: 2400,
    zoom: p => [p.locator('#flowstage .seq-heads').first(), seq(p).filter({ hasText: 'DisposeAsync()' }).first(), hoverCard(p)], act: async p => {
      await point(p, seq(p).filter({ hasText: 'DisposeAsync()' }).first(), 'left');
      await hoverCard(p).filter({ hasText: 'Disposes all pipelines' }).waitFor();
    } },
  { note: 'where they meet: disposal waits for the call, and the issue is pinned there', hold: 3400,
    zoom: p => [p.locator('#flowstage .seq-heads').first(), seq(p).filter({ hasText: 'ExecuteCore' }).first(), seq(p).filter({ hasText: 'outcome' }).first(), hoverCard(p)], act: async p => {
      await point(p, inCode(p, 'wait 1 s'));
      await hoverCard(p).filter({ hasText: 'Polls the counter' }).waitFor();
    } },
] };
