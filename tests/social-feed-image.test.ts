import { test } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { feedImage, keepBands, posterTime, posterVenue } from '../scripts/social/feed-image.mjs';
import { jpg } from '../scripts/social/lib.mjs';

const CROP = [135, 1215]; // the centre 1080x1080 of 1080x1350
const act = (name: string, venue = "Mary's Place", o = {}) => ({ name, when: '8 PM', venue, ...o });
const base = {
  headline: ['Going out', 'tonight?'], dateText: 'Wednesday, December 23',
  bar: ["See tonight's full lineup at 815live.com", 'Plus karaoke, comedy, bingo + DJ nights all week'],
};
const LONG = 'Gilded Cages + McKenna Faith Winters + Jackson Strong + EJ Kane + Stereotype + Austin Karr & The Rock River Revival Band';

function inCropAndApart({ boxes }: Awaited<ReturnType<typeof feedImage>>) {
  for (const b of [boxes.title, ...boxes.acts, boxes.bar]) assert.ok(b.top >= CROP[0] && b.bottom <= CROP[1], JSON.stringify(b));
  const stack = [boxes.title, boxes.date, ...boxes.acts, boxes.bar, boxes.skyline];
  for (let i = 1; i < stack.length; i++) assert.ok(stack[i].top >= stack[i - 1].bottom, `${i}: ${JSON.stringify(stack)}`);
}

/** Outside the 64 px margins, the acts' part of the image must be empty paper. */
async function marginsClean(img: Awaited<ReturnType<typeof feedImage>>) {
  const { data, info } = await sharp(await jpg(img.element, 1080, 1350)).raw().toBuffer({ resolveWithObject: true });
  for (let y = img.boxes.acts[0].top; y < img.boxes.bar.top - 4; y++)
    for (const x of [20, 40, 54, 1026, 1045, 1065]) {
      const i = (y * info.width + x) * info.channels;
      const d = Math.abs(data[i] - 0xe4) + Math.abs(data[i + 1] - 0xe2) + Math.abs(data[i + 2] - 0xdd);
      assert.ok(d < 30, `ink at ${x},${y}`);
    }
}

test('feed image: five acts at 62 px over 36 px; a long bill shrinks onto one line; all inside a square crop', async () => {
  const img = await feedImage({
    ...base,
    acts: [
      act('Carson Hall', 'Hard Rock Casino', { when: '6 + 9 PM' }), act('The Shifty Boys Unplugged', 'Loves Park VFW', { event: 'Christmas Celebration' }),
      act('Rock N Roll Institute', 'The Music Box', { event: 'Songwriter Evening, downtown' }), act('Prairie Smoke + Dowse'),
      act('Acoustic Millennium Band + Osiris + Gravel Creek Band', "Whiskey's Roadhouse", { event: 'Christmas Onesie Party' }),
    ],
  });
  assert.deepEqual(img.boxes.acts.map((a) => a.nameSize), [62, 62, 62, 62, 43]);
  assert.ok(img.boxes.acts.every((a) => a.subSize === 36 && a.lines === 1));
  inCropAndApart(img);
  await marginsClean(img);
});

test('feed image: a name that would drop below 40 px wraps to two lines', async () => {
  const img = await feedImage({ ...base, acts: [act('A'), act('B'), act('C'), act('D'), act('Ten Minutes Til + x.ORACLES.x + Fuzzy Kitty + The Whammos! + Polly Wants Nirvana + Over the Limit')] });
  const last = img.boxes.acts[4];
  assert.equal(last.lines, 2);
  assert.ok(last.nameSize >= 40, String(last.nameSize));
  inCropAndApart(img);
});

test('feed image: five very long names and venues still fit, uncut and apart', async () => {
  const o = { event: 'Christmas with the Extended Family and Friends Celebration, Machesney Park', day: 'Wed, Dec 23' };
  const img = await feedImage({
    ...base,
    acts: [
      act(LONG, "Whiskey's Roadhouse and Entertainment Complex", o), act('Donaudampfschifffahrtsgesellschaftskapitänsmütze', 'Pig Minds Brewing Company', o),
      act(LONG, 'Pig Minds Brewing Company', o), act("Reverend Raven & the Chain Smokin' Altar Boys", 'The Rooftop at Hotel Goodwin', o), act(LONG, 'District', o),
    ],
  });
  inCropAndApart(img);
  for (const a of img.boxes.acts) assert.ok(a.nameSize >= 28 && a.subSize >= 24, JSON.stringify(a));
  await marginsClean(img);
});

test('feed image: one act works too, and so does a one-line bar', async () => {
  inCropAndApart(await feedImage({ ...base, acts: [act('A')], bar: ['See the full week at 815live.com', ''] }));
  inCropAndApart(await feedImage({ ...base, acts: [act('A')] }));
});

test('poster wording: times, venues, and bands kept whole', () => {
  assert.equal(posterTime(['18:00', '21:00']), '6 + 9 PM');
  assert.equal(posterTime(['18:30', '20:00', '21:00']), '6:30 + 8 + 9 PM');
  assert.equal(posterTime(['18:00']), '6 PM');
  assert.equal(posterVenue('Hard Rock Casino Rockford'), 'Hard Rock Casino');
  assert.equal(posterVenue('Loves Park VFW Post 9759'), 'Loves Park VFW');
  assert.equal(posterVenue("Mary's Place"), "Mary's Place");
  assert.equal(keepBands('414 Big Frank + DJ Tydal Wave'), '414\u00a0Big\u00a0Frank\u00a0+ DJ\u00a0Tydal\u00a0Wave');
  assert.equal(keepBands('The Shifty Boys Unplugged'), 'The Shifty Boys Unplugged');
});

test('feed image: "downtown" is added only when the line still fits at full size', async () => {
  const short = act('A', 'The Music Box', { event: 'Songwriter Evening', extra: 'downtown' });
  const long = act('B', 'The Music Box', { event: 'A Holiday Evening with Miles & Kelly', extra: 'downtown' });
  const { boxes } = await feedImage({ ...base, acts: [short, long] });
  assert.deepEqual(boxes.acts.map((a) => a.event), ['Songwriter Evening, downtown', 'A Holiday Evening with Miles & Kelly']);
});

test('feed image: a doors time says so', () => {
  assert.equal(posterTime(['19:00'], true), 'Doors 7 PM');
  assert.equal(posterTime(['18:00', '21:00'], true), '6 + 9 PM');
});
