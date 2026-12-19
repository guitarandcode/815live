import { test } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { feedImage } from '../scripts/social/feed-image.mjs';
import { jpg } from '../scripts/social/lib.mjs';

const CROP = [135, 1215]; // the centre 1080x1080 of 1080x1350
const act = (name: string, venue = "Mary's Place", o = {}) => ({ name, when: '8 PM', venue, ...o });
const base = { title: 'Tonight in the 815', dateText: 'Wednesday, December 23' };

const inCropAndApart = ({ boxes }: Awaited<ReturnType<typeof feedImage>>) => {
  const list = [boxes.title, ...boxes.acts, ...(boxes.bar ? [boxes.bar] : [])];
  for (const b of list) assert.ok(b.top >= CROP[0] && b.bottom <= CROP[1], JSON.stringify(b));
  const stack = [boxes.title, boxes.date, ...boxes.acts, ...(boxes.bar ? [boxes.bar] : []), boxes.skyline];
  for (let i = 1; i < stack.length; i++) assert.ok(stack[i].top >= stack[i - 1].bottom, `${i}: ${JSON.stringify(stack)}`);
};

/** Columns outside the 64 px margins must be empty paper between header and skyline. */
async function marginsClean(img: Awaited<ReturnType<typeof feedImage>>) {
  const { data, info } = await sharp(await jpg(img.element, 1080, 1350)).raw().toBuffer({ resolveWithObject: true });
  for (let y = img.boxes.acts[0].top; y < img.boxes.skyline.top - 4; y++)
    for (const x of [20, 40, 54, 1032, 1045, 1065]) {
      const i = (y * info.width + x) * info.channels;
      const d = Math.abs(data[i] - 0xe4) + Math.abs(data[i + 1] - 0xe2) + Math.abs(data[i + 2] - 0xdd);
      assert.ok(d < 30, `ink at ${x},${y}`);
    }
}

test('feed image: short names are 92 px over 46 px, and everything survives a square crop', async () => {
  const img = await feedImage({ ...base, acts: [act('DownShift'), act('PeaceFreak'), act('Carson Hall')], more: 22, moreWhen: 'tonight' });
  assert.deepEqual(img.boxes.acts.map((a) => [a.nameSize, a.subSize]), [[92, 46], [92, 46], [92, 46]]);
  inCropAndApart(img);
  await marginsClean(img);
});

test('feed image: very long names shrink or wrap, never cut off or overlap', async () => {
  const img = await feedImage({
    ...base,
    title: 'Wednesday + coming up',
    acts: [
      act('Gilded Cages + McKenna Faith Winters + Jackson Strong + EJ Kane + Stereotype + Austin Karr & The Rock River Revival Band', "Whiskey's Roadhouse and Entertainment Complex", { town: 'Machesney Park' }),
      act('Donaudampfschifffahrtsgesellschaftskapitänsmütze', 'Pig Minds Brewing Company', { town: 'Machesney Park' }),
      act('Reverend Raven & the Chain Smokin\' Altar Boys', 'The Rooftop at Hotel Goodwin', { town: 'Beloit', label: 'Coming up Saturday, December 26' }),
    ],
    more: 1, moreWhen: 'Wednesday',
  });
  inCropAndApart(img);
  for (const a of img.boxes.acts) assert.ok(a.nameSize < 92 && a.nameSize >= 36 && a.subSize >= 30, JSON.stringify(a));
  await marginsClean(img);
});

test('feed image: no bar when there are no more shows, singular for one', async () => {
  const none = await feedImage({ ...base, acts: [act('A')], more: 0, moreWhen: 'tonight' });
  assert.equal(none.boxes.bar, null);
  assert.equal(none.barText, '');
  inCropAndApart(none);
  const one = await feedImage({ ...base, acts: [act('A')], more: 1, moreWhen: 'tonight' });
  assert.equal(one.barText, '1 more show tonight at 815live.com');
  const many = await feedImage({ ...base, acts: [act('A')], more: 22, moreWhen: 'tonight' });
  assert.equal(many.barText, '22 more shows tonight at 815live.com');
});

test('feed image: on a shared bill, a band name stays on one line', async () => {
  const { keepBands } = await import('../scripts/social/feed-image.mjs');
  assert.equal(keepBands('414 Big Frank + DJ Tydal Wave'), '414\u00a0Big\u00a0Frank\u00a0+ DJ\u00a0Tydal\u00a0Wave');
  assert.equal(keepBands('The Shifty Boys Unplugged'), 'The Shifty Boys Unplugged');
  assert.equal(keepBands('A Very Long Band Name That Has To Wrap + B'), 'A Very Long Band Name That Has To Wrap\u00a0+ B');
});
