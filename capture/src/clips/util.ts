// Helpers the clip stories share. Screenshots carry no mouse pointer, so a step that points at something draws one.
import type { Locator, Page } from 'playwright';
import { baseUrl } from '../config.ts';

const ARROW = `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="30" viewBox="0 0 22 30"><path d="M1 1v24l6-6 4.5 9.5 4-2-4.5-9H19z"
  fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`;

/** Moves the mouse onto the element (hovering it) and draws the arrow there. */
export async function point(page: Page, target: Locator, at: 'center' | 'left' = 'center') {
  await target.scrollIntoViewIfNeeded();
  const b = await target.boundingBox();
  if (!b) throw new Error(`nothing to point at: ${target}`);
  const x = b.x + (at === 'left' ? Math.min(12, b.width / 2) : b.width / 2), y = b.y + b.height / 2;
  await page.mouse.move(x, y, { steps: 4 });
  await drawPointer(page, x, y);
}

export async function drawPointer(page: Page, x: number, y: number) {
  await page.evaluate(([x, y, svg]) => {
    let el = document.getElementById('capture-pointer');
    if (!el) {
      el = document.createElement('div'); el.id = 'capture-pointer';
      el.style.cssText = 'position:fixed;z-index:2147483647;pointer-events:none;width:22px;height:30px';
      el.innerHTML = svg; document.body.appendChild(el);
    }
    el.style.left = `${x - 1}px`; el.style.top = `${y - 1}px`; el.style.display = 'block';
  }, [x, y, ARROW] as const);
}

export async function hidePointer(page: Page) {
  await page.evaluate(() => { const el = document.getElementById('capture-pointer'); if (el) el.style.display = 'none'; });
}

/** Points at the element, then clicks it. */
export async function click(page: Page, target: Locator, opts: { button?: 'left' | 'right' } = {}) {
  await point(page, target);
  await target.click(opts);
}

export async function openSession(page: Page, id: string) {
  await page.goto(`${baseUrl}/s/${id}`);
  await page.locator('cs-class-card').first().waitFor({ timeout: 30_000 });
  await page.waitForLoadState('networkidle');
}

/** A band over the page that says what the clip leaves out (the wait for Claude). Drawn by the capture, not the product. */
export async function caption(page: Page, text: string) {
  await page.evaluate(t => {
    const el = document.createElement('div'); el.id = 'capture-caption';
    el.style.cssText = 'position:fixed;inset:0;z-index:2147483646;display:flex;align-items:center;justify-content:center;' +
      'background:rgba(15,23,42,.55);font:600 28px/1.3 "IBM Plex Sans",system-ui,sans-serif;color:#fff;letter-spacing:.01em';
    el.textContent = t; document.body.appendChild(el);
  }, text);
}

export async function collapseSidebar(page: Page) {
  const b = page.locator('button.side-collapse[aria-expanded="true"]:visible');
  if (await b.count()) await b.click();
}

/** The walk-through panel, a step's head in it (UI step numbers differ from the ids: see the main clip), and the diagram. */
export const panel = (p: Page) => p.locator('#panel');
export const step = (p: Page, n: number) => panel(p).locator(`.ch-head[data-ref="step:s${n}"]`);
/** A class view's Before / Changes / After switch. */
export const view = (p: Page, v: string) => p.locator(`cs-diff-legend .dm-views button[data-view="${v}"]`);
/** The messages of the sequence on screen. */
export const seq = (p: Page) => p.locator('#flowstage .fmsg');
/** A step's diagram: its title and description, and every block or message on screen (a zoom target). */
export const flowView = (p: Page) => [p.locator('#flowstage .flow-head').first(), p.locator('#flowstage .seq-heads, #flowstage .fmsg, #flowstage .fbox')];
