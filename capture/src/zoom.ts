// A frame's zoom: the area around what matters in it, at the clip's shape, cut from a screenshot taken at twice the size and
// scaled to the clip's size, so a zoomed frame stays sharp.
import type { Locator, Page } from 'playwright';
import { PNG } from 'pngjs';

export type Box = { x: number; y: number; width: number; height: number };
export const SCALE = 2;          // the browser's device pixels per CSS pixel while recording
const PAD = 14, MAX_ZOOM = 2;

/** The smallest area of the viewport's shape that holds every target with a margin; at most MAX_ZOOM times enlarged. */
export async function focusBox(targets: Locator[], view: { width: number; height: number }): Promise<Box> {
  // each target's box, cut to the viewport (a diagram's lower part may lie below it); a target out of sight counts for nothing
  const all = (await Promise.all(targets.map(t => t.all()))).flat();     // a locator may match several elements: each counts
  const boxes = (await Promise.all(all.map(t => t.boundingBox()))).filter((b): b is Box => !!b).map(b => {
    const x = Math.max(b.x, 0), y = Math.max(b.y, 0);
    return { x, y, width: Math.min(b.x + b.width, view.width) - x, height: Math.min(b.y + b.height, view.height) - y };
  }).filter(b => b.width > 0 && b.height > 0);
  if (!boxes.length) throw new Error(`nothing to zoom on: ${targets.join(', ')}`);
  const x1 = Math.min(...boxes.map(b => b.x)) - PAD, y1 = Math.min(...boxes.map(b => b.y)) - PAD;
  const x2 = Math.max(...boxes.map(b => b.x + b.width)) + PAD, y2 = Math.max(...boxes.map(b => b.y + b.height)) + PAD;
  const ratio = view.width / view.height;
  const width = Math.min(view.width, Math.max(x2 - x1, (y2 - y1) * ratio, view.width / MAX_ZOOM)), height = width / ratio;
  const clamp = (v: number, max: number) => Math.round(Math.min(Math.max(v, 0), max));
  return { x: clamp((x1 + x2 - width) / 2, view.width - width), y: clamp((y1 + y2 - height) / 2, view.height - height),
    width: Math.round(width), height: Math.round(height) };
}

/** The screenshot of `box` (the whole page without one), scaled to the viewport's size, as a PNG. */
export async function shoot(page: Page, view: { width: number; height: number }, box?: Box): Promise<Buffer> {
  const png = await page.screenshot({ animations: 'disabled', caret: 'hide', clip: box });
  return resize(PNG.sync.read(png), view.width, view.height);
}

/** Area-average downscale (each target pixel is the mean of the source pixels it covers). */
function resize(src: PNG, w: number, h: number): Buffer {
  const out = new PNG({ width: w, height: h }), sx = src.width / w, sy = src.height / h, d = src.data;
  for (let y = 0; y < h; y++) {
    const ya = Math.floor(y * sy), yb = Math.max(ya + 1, Math.floor((y + 1) * sy));
    for (let x = 0; x < w; x++) {
      const xa = Math.floor(x * sx), xb = Math.max(xa + 1, Math.floor((x + 1) * sx));
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      for (let yy = ya; yy < yb && yy < src.height; yy++) for (let xx = xa; xx < xb && xx < src.width; xx++) {
        const i = (yy * src.width + xx) * 4; r += d[i]; g += d[i + 1]; b += d[i + 2]; a += d[i + 3]; n++;
      }
      const o = (y * w + x) * 4; out.data[o] = r / n; out.data[o + 1] = g / n; out.data[o + 2] = b / n; out.data[o + 3] = a / n;
    }
  }
  return PNG.sync.write(out);
}
