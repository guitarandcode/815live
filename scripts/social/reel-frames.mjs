// The Reel's frames as raw RGBA, drawn from the Story's layers (reel.mjs).
import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';
import { TALL, feedImage } from './feed-image.mjs';
import { png } from './lib.mjs';
import { actAt, settledAt } from './reel-timing.mjs';

/** Returns frame(n). Once the acts are in, every frame is the full 1080x1920 poster, drawn here (no Story PNG since 2026-12-22). */
export async function reelFrames(poster) {
  const { W, H } = TALL;
  const { element, layers } = await feedImage(poster, TALL);
  const uri = async (el) => `data:image/png;base64,${Buffer.from(await png(el, W, H)).toString('base64')}`;
  const base = await uri(layers.base);
  const acts = await Promise.all(layers.acts.map(uri));
  const rules = await Promise.all(layers.rules.map(uri));
  const last = await sharp(Buffer.from(await png(element, W, H))).ensureAlpha().raw().toBuffer();
  const settled = settledAt(acts.length);
  const image = (href, opacity = 1, dy = 0) => (opacity > 0 ? `<image xlink:href="${href}" width="${W}" height="${H}" opacity="${opacity}" transform="translate(0 ${dy})"/>` : '');
  return (n) => {
    if (n >= settled) return last;
    const moving = acts.map((a, i) => {
      const { opacity, dy, rule } = actAt(i, n);
      return image(a, opacity, dy) + (rules[i] ? image(rules[i], rule) : '');
    });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}">${image(base)}${moving.join('')}</svg>`;
    return new Resvg(svg).render().pixels;
  };
}
