// Clip 2 (Diffs, Sessions): changes marked from the real diff; Before / Changes / After.
import type { Locator, Page } from 'playwright';
import type { Clip } from '../record.ts';
import { click, collapseSidebar, drawPointer, hidePointer, openSession, point, view } from './util.ts';

export const card = (p: Page, name: string) => p.locator('cs-class-card').filter({ has: p.locator('.nm', { hasText: new RegExp(`^${name}$`) }) }).first();
/** The Polly.Testing class the branch changes: its counts read "−1 ~3" (three methods changed, ShouldSkip removed). */
export const tests = (p: Page) => card(p, 'ResiliencePipelineExtensions');
/** The legend's Before / Changes / After switch (the legend's other lines would widen the frame). */
const views = (p: Page) => p.locator('.dm-legend:visible .dm-views').first();
/** The part of the map the branch touches: the new tracker, the factory that gains a method, the test helper it changes. In
 *  Before the tracker is gone, so ResiliencePipeline (below it) and the group's title keep the frame where it was. */
const touched = (p: Page): Locator[] => [card(p, 'ExecutionTrackingComponent'), card(p, 'PipelineComponentFactory'), tests(p),
  card(p, 'ResiliencePipeline'), views(p)];

/** Ctrl + wheel at (x, y): the product zooms its diagram there, keeping that point in place (each notch about ×1.28). */
export async function zoomDiagram(p: Page, x: number, y: number, notches: number) {
  await p.mouse.move(x, y);
  for (let i = 0; i < notches; i++) {
    await p.keyboard.down('Control'); await p.mouse.wheel(0, -100); await p.keyboard.up('Control'); await p.waitForTimeout(300);
  }
  await p.mouse.move(5, 300);                                              // no hover card in the frame
  await p.locator('#cs-hovercard').waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
}

/** Two notches closer on the test helper, zoomed at its right edge so it grows leftwards, then scrolled fully into the diagram's frame. */
export async function zoomOnTests(p: Page) {
  const t = await tests(p).boundingBox(), c = await tests(p).locator('.dcounts').boundingBox();
  if (!t || !c) throw new Error('the map shows no test helper with counts');
  await zoomDiagram(p, t.x + t.width - 4, c.y + c.height / 2, 2);
  await tests(p).scrollIntoViewIfNeeded();                                 // the diagram's scroll may stop short of the anchor
  await p.waitForTimeout(300);
}

/** The pointer drawn again at the button's lower left, off its word: the legend grows a line after a switch, so the button moves. */
async function pointBelow(p: Page, target: Locator) {
  await p.waitForTimeout(500);                                             // the legend settles
  const b = await target.boundingBox();
  if (!b) throw new Error(`nothing to point at: ${target}`);
  await drawPointer(p, b.x + 4, b.y + b.height - 6);
}

/** 2. The owner's screenplay (2026-11-27): the Changes view (added green, removed struck through, changed marked "~"; a card
 *  counts them) → the pointer rests on a changed method: its diff pops up → Before: the old structure → After: the new one. */
export const realDiff: Clip = { name: 'real-diff', budget: 2 * 1048576, steps: [
  { note: 'the Changes view: the new class green, an added method, changed ones marked ~, a removed one struck through', hold: 3000,
    zoom: touched, act: async (p, k) => { await openSession(p, k.change); await collapseSidebar(p); } },
  { note: 'closer: the card counts its changes, −1 ~3', hold: 2600, zoom: p => [tests(p)], act: async p => {
    await zoomOnTests(p);
  } },
  { note: 'the pointer rests on a changed method: its diff pops up', hold: 3800,
    zoom: p => [tests(p), p.locator('#cs-hovercard')], act: async p => {
      await point(p, tests(p).locator('.row').filter({ hasText: 'GetStrategyInstance' }));
      await p.locator('#cs-hovercard .hc-code[data-side="base"]').waitFor({ timeout: 8000 });
    } },
  { note: 'Before: the old structure, without the tracker', hold: 2800, zoom: touched, act: async p => {
    await p.mouse.move(5, 300); await p.locator('#cs-hovercard').waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
    await p.locator('.dg-fit').click(); await p.waitForTimeout(400);              // the whole map again
    await click(p, view(p, 'before')); await pointBelow(p, view(p, 'before'));
  } },
  { note: 'After: the new structure', hold: 2400, zoom: touched, act: async p => { await click(p, view(p, 'after')); await pointBelow(p, view(p, 'after')); } },
  { note: 'After, without the removed method\'s ghost', hold: 2800, zoom: touched, act: async p => {
    await click(p, p.locator('#dm-ghosts')); await hidePointer(p);
  } },
] };
