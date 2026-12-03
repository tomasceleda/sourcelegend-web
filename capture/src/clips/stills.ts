// Home's three still images, under "A legend explains the map" (design: Home, the three cards): one frame each, from the same
// stored session as the clips, written as function/assets/still-<name>.png.
import type { Page } from 'playwright';
import type { Clip } from '../record.ts';
import { click, collapseSidebar, hidePointer, openSession, panel, step } from './util.ts';
import { card, tests } from './real-diff.ts';

const body = (p: Page) => panel(p).locator('.ch-body').first();
const box = (p: Page, text: string) => p.locator('#flowstage .fbox').filter({ hasText: text }).first();
const inCode = (p: Page, text: string) => p.locator('#flowstage').locator('.fbox, .fmsg').filter({ hasText: text }).first().locator('.incode');
const thread = (p: Page) => p.locator('cs-code-view cs-thread').filter({ hasText: 'Loop condition' }).first();

/** 1. The map: the Changes view, closer on what the branch touches: the new tracker green, the factory's added method, the test
 *  helper's −1 ~3 with its removed method, and the pipeline between them. */
export const map: Clip = { name: 'map', budget: 0, still: true, steps: [
  { note: 'the diagram of the change, marked from the real diff', hold: 1,
    zoom: p => [card(p, 'ExecutionTrackingComponent'), card(p, 'PipelineComponentFactory'), tests(p), card(p, 'ResiliencePipeline')], act: async (p, k) => {
    await openSession(p, k.change); await collapseSidebar(p); await p.mouse.move(5, 300);
  } },
] };

/** 2. The story: step 4 of the walk-through open, under the steps before it, its text; the control flow it opens shows beside it. */
export const story: Clip = { name: 'story', budget: 0, still: true, steps: [
  { note: 'a step of the walk-through and its diagram', hold: 1,
    zoom: p => [p.locator('#panel .ch-head').first(), body(p).locator('p').first(), box(p, 'Reload discards old pipeline'), box(p, 'Note the start time')],
    act: async (p, k) => {
      await openSession(p, k.change); await collapseSidebar(p); await click(p, step(p, 3));
      await box(p, 'Executions still running?').waitFor(); await hidePointer(p); await p.mouse.move(5, 300);
    } },
] };

/** 3. The decision: review issue R1 pinned to the disposal wait loop in its code, with the thread under it. */
export const decision: Clip = { name: 'decision', budget: 0, still: true, steps: [
  { note: 'an issue thread on a method, in its code', hold: 1, zoom: p => [thread(p)], act: async (p, k) => {
    await openSession(p, k.change); await collapseSidebar(p); await click(p, step(p, 3));
    await box(p, 'Executions still running?').waitFor();
    await click(p, inCode(p, 'Executions still running?'));
    await p.locator('cs-code-view .view-lines').waitFor({ timeout: 15000 });
    await p.locator('.cv-head button[title^="Dock right"]').click();
    await hidePointer(p); await p.waitForTimeout(600);
    await p.mouse.move(960, 400); await p.mouse.wheel(0, 280); await p.waitForTimeout(400);
  } },
] };
