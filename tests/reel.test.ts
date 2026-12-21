import { test } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { TALL, feedImage } from '../scripts/social/feed-image.mjs';
import { png } from '../scripts/social/lib.mjs';
import { reelFrames } from '../scripts/social/reel-frames.mjs';
import { FPS, FRAMES, SECONDS, actAt, settledAt } from '../scripts/social/reel-timing.mjs';
import { TALL_SIDES, outsideSides } from './helpers/margins.ts';

const { W, H } = TALL;
const act = (name: string, venue = "Mary's Place", o = {}) => ({ name, when: '8 PM', venue, ...o });
const quiet = {
  headline: 'Tonight + coming up', pink: 'Tonight', quiet: true, dateText: 'Sunday, December 20',
  bar: ['See the full week at 815live.com', 'Karaoke, bingo, trivia + open mics too'],
  acts: [
    act('Ginja Jesus + RSN Hendo + HOPE! + Goofy Tooth + Lil KS', 'District', { event: 'Toy Drive' }), act('Open Stage'), act('Karaoke', "Whiskey's Roadhouse"),
    act('Long-Shot Unplugged', 'Abreo', { day: 'Wed, Dec 23' }), act('Miles Nielsen + Kelly Steward', 'The Music Box', { day: 'Wed, Dec 23', when: '7:30 PM' }),
  ],
};
const LONG = 'Gilded Cages + McKenna Faith Winters + Jackson Strong + EJ Kane + Stereotype + Austin Karr & The Rock River Revival Band';
const long = {
  ...quiet, headline: 'Wednesday + coming up', pink: 'Wednesday', dateText: 'Wednesday, December 23',
  bar: ["See Wednesday's full lineup at 815live.com", 'Plus karaoke, DJ nights, trivia + open mics all week'],
  acts: [1, 2, 3, 4, 5].map(() => act(LONG, "Whiskey's Roadhouse and Entertainment Complex", { event: 'Christmas with the Extended Family and Friends, Machesney Park', day: 'Wed, Dec 23' })),
};

/** Rows a to b of a frame are one flat colour. */
const plain = (raw: Buffer, a: number, b: number) => {
  const px = raw.subarray(a * W * 4, a * W * 4 + 4);
  for (let i = a * W * 4; i < b * W * 4; i += 4) if (raw.compare(px, 0, 4, i, i + 4)) return false;
  return true;
};

test('reel: 15 s; acts come in one at a time, all by 3 s, nothing moves after', () => {
  assert.deepEqual([FPS, SECONDS, FRAMES], [30, 15, 450]);
  assert.ok(settledAt(5) <= 3 * FPS, String(settledAt(5)));
  for (let i = 0; i < 5; i++) {
    assert.equal(actAt(i, 0).opacity, 0);
    if (i) assert.equal(actAt(i, settledAt(i)).opacity, 0); // starts after the one before is in
    for (const n of [settledAt(i + 1), 200, FRAMES - 1]) assert.deepEqual(actAt(i, n), { opacity: 1, dy: 0, rule: 1 });
  }
});

test('story and reel: text stays inside x=162-918 and y=220-1536, on every frame', async () => {
  for (const poster of [quiet, long]) {
    const img = await feedImage(poster, TALL);
    const { boxes } = img;
    const stack = [boxes.title, boxes.date, ...boxes.acts, boxes.bar];
    for (let i = 1; i < stack.length; i++) assert.ok(stack[i].top >= stack[i - 1].bottom, JSON.stringify(stack));
    assert.ok(boxes.bar.bottom <= 1536);
    const frame = await reelFrames(poster, await png(img.element, W, H));
    for (const n of [0, 10, 14, 30, 46, 62, 78, FRAMES - 1]) {
      const raw = Buffer.from(await frame(n));
      const image = sharp(raw, { raw: { width: W, height: H, channels: 4 } });
      assert.deepEqual(await outsideSides(await image.clone().png().toBuffer(), { skyline: boxes.skyline.top, strip: 1750, sides: TALL_SIDES }), [], `frame ${n}`);
      assert.ok(plain(raw, 0, 220), `frame ${n}: something above y=220`);
      // Below the bar there's only the skyline, then plain black.
      assert.ok(plain(raw, 1750, H), `frame ${n}: something under the skyline`);
    }
  }
});

test('reel: headline, date, bar and skyline from the first frame; the last one is the Story', async () => {
  const story = await png((await feedImage(quiet, TALL)).element, W, H);
  const frame = await reelFrames(quiet, story);
  const last = await sharp(story).ensureAlpha().raw().toBuffer();
  assert.ok(last.equals(Buffer.from(await frame(FRAMES - 1))));
  const { boxes } = await feedImage(quiet, TALL);
  const first = Buffer.from(await frame(0));
  const differs = (a: number, b: number) => {
    let n = 0;
    for (let i = a * W * 4; i < b * W * 4; i++) if (Math.abs(first[i] - last[i]) > 8) n++;
    return n;
  };
  assert.equal(differs(0, boxes.acts[0].top - 4), 0);
  assert.equal(differs(boxes.bar.top, H), 0);
  for (const a of boxes.acts) assert.ok(differs(a.top, a.bottom) > 0);
  // The moving frames land on the Story without a jump.
  const landing = Buffer.from(await frame(settledAt(5) - 1));
  let jump = 0;
  for (let i = 0; i < last.length; i++) jump = Math.max(jump, Math.abs(landing[i] - last[i]));
  assert.ok(jump <= 60, String(jump));
});

test('story: matches the Dec 20 sample sizes, every line centred', async () => {
  const img = await feedImage(quiet, TALL);
  assert.deepEqual(img.boxes.acts.map((a) => [a.lines, a.nameSize, a.subSize]), [[2, 58, 42], [1, 63, 42], [1, 63, 42], [1, 63, 42], [1, 63, 42]]);
  await centred(await png(img.element, W, H), img.boxes.acts);
  const feed = await feedImage(quiet);
  await centred(await png(feed.element, 1080, 1350), feed.boxes.acts);
});

async function centred(image: Buffer, acts: { top: number; bottom: number }[]) {
  for (const a of acts) {
    const mid = a.bottom - 34; // through the time and venue line
    const { data, info } = await sharp(image).removeAlpha().extract({ left: 0, top: mid, width: W, height: 14 }).raw().toBuffer({ resolveWithObject: true });
    let [l, r] = [W, 0];
    for (let i = 0; i < data.length; i += 3) if (Math.abs(data[i + 1] - 226) > 60) { const x = (i / 3) % info.width; l = Math.min(l, x); r = Math.max(r, x); }
    assert.ok(Math.abs((l + r) / 2 - W / 2) <= 5, `${l}-${r}`);
  }
}

test('story: a time, venue and event that fit on one line at 26 px or more stay on it', async () => {
  const { boxes } = await feedImage({ ...quiet, acts: [act('A', "Whiskey's Roadhouse", { event: 'Christmas Onesie Party' }), act('B', 'Loves Park VFW', { event: 'Holiday Celebration & Fundraiser' })] }, TALL);
  for (const a of boxes.acts) assert.ok(a.subSize >= 31 && a.bottom - a.top < 63 * 1.04 + a.subSize * 1.2 + 2, JSON.stringify(a));
});
