// Clip 6 (Sessions): click an item and land in its code and its diff.
import type { Locator, Page } from 'playwright';
import type { Clip } from '../record.ts';
import { tests, zoomOnTests } from './real-diff.ts';
import { click, collapseSidebar, hidePointer, openSession, point } from './util.ts';

/** Methods of the Polly.Testing helper the branch changes. GetStrategyInstance loses a branch and gains a cast: red and green lines. */
const row = (p: Page, name: string) => tests(p).locator('.row').filter({ hasText: name });
const codeView = (p: Page): Locator[] => [p.locator('cs-code-view').first()];
const mode = (p: Page, m: 'inline' | 'sbs' | 'final') => p.locator(`.cv-head button[data-mode=${m}]`);

/** 6. The owner's screenplay (2026-11-27): you click a changed method on the diagram → the editor opens at that method, as an
 *  inline diff → the side-by-side diff → the final code. The diagram's menu opens the code (Show code); the view is docked right
 *  and widened to its widest, so the code has room. Last, another changed method clicked on the diagram: the open code follows. */
export const code: Clip = { name: 'code', budget: 2 * 1048576, steps: [
  { note: 'the changed methods, marked ~ on the diagram', hold: 2200, zoom: p => [tests(p)], act: async (p, k) => {
    await openSession(p, k.change); await collapseSidebar(p);
    await zoomOnTests(p);
  } },
  { note: 'a click on the changed method: Show code', hold: 1800, zoom: p => [tests(p), p.getByText('Show code', { exact: true }).last()], act: async p => {
    await click(p, row(p, 'GetStrategyInstance'), { button: 'right' });
    await point(p, p.getByText('Show code', { exact: true }).last());
  } },
  { note: 'the editor opens at the method, as the inline diff', hold: 3400, zoom: codeView, act: async p => {
    await p.getByText('Show code', { exact: true }).last().click();
    await p.locator('cs-code-view .view-lines').waitFor({ timeout: 15000 });
    await p.locator('.cv-head button[title^="Dock right"]').click();
    await p.locator('#splitter').focus(); await p.keyboard.press('End');        // the code view at its widest
    await click(p, mode(p, 'inline')); await hidePointer(p);
  } },
  { note: 'side by side', hold: 3400, zoom: codeView, act: async p => { await click(p, mode(p, 'sbs')); await point(p, mode(p, 'sbs')); } },   // the head's buttons shift: point again
  { note: 'the final code', hold: 3000, zoom: codeView, act: async p => { await click(p, mode(p, 'final')); await point(p, mode(p, 'final')); } },
  { note: 'another changed method clicked on the diagram: the code follows', hold: 3200,
    zoom: p => [row(p, 'GetPipelineDescriptorCore'), ...codeView(p)], act: async p => {
      await row(p, 'GetPipelineDescriptorCore').scrollIntoViewIfNeeded();
      await click(p, row(p, 'GetPipelineDescriptorCore'));
      await p.waitForTimeout(600);
      await hidePointer(p);
    } },
] };
