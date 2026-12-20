import sharp from 'sharp';

// The share-safe sides: text and lines stay between these (user, 2026-12-19).
export const FEED_SIDES = [130, 950];
/** The Story and the Reel (user, 2026-12-20). */
export const TALL_SIDES = [162, 918];

/**
 * Pixels outside `sides` (x=130-950 by default) that aren't plain background, as "x,y" (up to 5).
 * Text is ink on a flat band, so above the skyline each row's sides must match
 * its edge pixel; the skyline itself is skipped, and the strip below it checked.
 */
export async function outsideSides(image: Buffer | string, { skyline, strip, sides: [LEFT, RIGHT] = FEED_SIDES }: { skyline: number; strip: number; sides?: number[] }) {
  const { data, info } = await sharp(image).raw().toBuffer({ resolveWithObject: true });
  const bad: string[] = [];
  for (let y = 0; y < info.height && bad.length < 5; y++) {
    if (y >= skyline && y < strip) continue;
    const edge = y * info.width * info.channels;
    for (let x = 0; x < info.width; x++) {
      if (x >= LEFT && x <= RIGHT) continue;
      const i = edge + x * info.channels;
      if ([0, 1, 2].some((c) => Math.abs(data[i + c] - data[edge + c]) > 24)) { bad.push(`${x},${y}`); break; }
    }
  }
  return bad;
}
