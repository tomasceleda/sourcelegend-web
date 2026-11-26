// Screenshots (PNG) to one looping GIF, with one palette for all frames so colours do not flicker between frames.
import { writeFileSync } from 'node:fs';
import gifenc from 'gifenc';
import { PNG } from 'pngjs';

const { GIFEncoder, quantize, applyPalette } = gifenc;

export type Frame = { png: Buffer; ms: number };

export function writeGif(path: string, frames: Frame[]): number {
  const images = frames.map(f => PNG.sync.read(f.png));
  const { width, height } = images[0];
  if (images.some(i => i.width !== width || i.height !== height)) throw new Error('frames differ in size');
  // the palette from every frame's pixels, every 4th pixel: enough for a user interface's few colours
  const step = 4, sample = new Uint8Array(images.length * Math.ceil(width * height / step) * 4);
  let o = 0;
  for (const img of images) for (let p = 0; p < width * height; p += step) { sample.set(img.data.subarray(p * 4, p * 4 + 4), o); o += 4; }
  const palette = quantize(sample.subarray(0, o), 256);
  const gif = GIFEncoder();
  images.forEach((img, i) => {
    const index = applyPalette(new Uint8Array(img.data.buffer, img.data.byteOffset, img.data.length), palette);
    gif.writeFrame(index, width, height, { palette: i === 0 ? palette : undefined, delay: frames[i].ms, repeat: 0 });
  });
  gif.finish();
  const bytes = gif.bytes();
  writeFileSync(path, bytes);
  return bytes.length;
}
