import { test } from 'node:test';
import assert from 'node:assert/strict';
import { feedImage, keepBands, posterEvent, posterTime, posterVenue } from '../scripts/social/feed-image.mjs';
import { png } from '../scripts/social/lib.mjs';
import { outsideSides } from './helpers/margins.ts';

const CROP = [135, 1215]; // the centre 1080x1080 of 1080x1350
const act = (name: string, venue = "Mary's Place", o = {}) => ({ name, when: '8 PM', venue, ...o });
const base = {
  headline: 'Going out tonight?', pink: 'tonight?', dateText: 'Wednesday, December 23',
  bar: ["See tonight's full lineup at 815live.com", 'Plus karaoke, comedy, bingo + DJ nights all week'],
};
const sets = (...s: string[][]) => ({ startTime: s[0][0], times: s.map(([t]) => t), slots: s.map(([startTime, endTime]) => ({ startTime, endTime })) });
const LONG = 'Gilded Cages + McKenna Faith Winters + Jackson Strong + EJ Kane + Stereotype + Austin Karr & The Rock River Revival Band';

function inCropAndApart({ boxes }: Awaited<ReturnType<typeof feedImage>>) {
  for (const b of [boxes.title, ...boxes.acts, boxes.bar]) assert.ok(b.top >= CROP[0] && b.bottom <= CROP[1], JSON.stringify(b));
  const stack = [boxes.title, boxes.date, ...boxes.acts, boxes.bar, boxes.skyline];
  for (let i = 1; i < stack.length; i++) assert.ok(stack[i].top >= stack[i - 1].bottom, `${i}: ${JSON.stringify(stack)}`);
}

/** Facebook trims about 98 px off each side in groups: only the paper, bar and skyline may reach past x=130-950. */
async function marginsClean(img: Awaited<ReturnType<typeof feedImage>>) {
  assert.deepEqual(await outsideSides(await png(img.element, 1080, 1350), { skyline: img.boxes.skyline.top, strip: 1350 - 84 }), []);
}

test('feed image: the margin check itself catches text past x=130 or 950', async () => {
  const text = (left: number) => ({ type: 'div', props: { style: { display: 'flex', width: 1080, height: 1350, background: '#e4e2dd' }, children: { type: 'div', props: { style: { position: 'absolute', top: 400, left, fontFamily: 'Anton', fontSize: 40 }, children: 'HI' } } } });
  const at = async (left: number) => (await outsideSides(await png(text(left), 1080, 1350), { skyline: 1350, strip: 1350 })).length;
  assert.equal(await at(140), 0);
  assert.ok((await at(120)) > 0);
  assert.ok((await at(930)) > 0);
});

test('feed image: five acts; a bill too long for one 40 px line wraps to two; all inside a square crop', async () => {
  const img = await feedImage({
    ...base,
    acts: [
      act('Carson Hall', 'Hard Rock Casino', { when: '6-8 + 9-11 PM' }), act('The Shifty Boys Unplugged', 'Loves Park VFW', { event: 'Holiday Celebration & Fundraiser' }),
      act('Rock N Roll Institute', 'The Music Box', { event: 'Songwriter Evening, downtown' }), act('Prairie Smoke + Dowse'),
      act('Acoustic Millennium Band + Osiris + Gravel Creek Band', "Whiskey's Roadhouse", { event: 'Christmas Onesie Party' }),
    ],
  });
  assert.deepEqual(img.boxes.acts.map((a) => a.lines), [1, 1, 1, 1, 2]);
  assert.ok(img.boxes.acts.slice(0, 4).every((a) => a.nameSize === 58), JSON.stringify(img.boxes.acts));
  assert.ok(img.boxes.acts[4].nameSize >= 40);
  inCropAndApart(img);
  await marginsClean(img);
});

test('feed image: a name that would drop below 40 px wraps to two lines', async () => {
  const img = await feedImage({ ...base, acts: [act('A'), act('B'), act('C'), act('D'), act('Ten Minutes Til + x.ORACLES.x + Fuzzy Kitty + The Whammos! + Polly Wants Nirvana + Over the Limit')] });
  const last = img.boxes.acts[4];
  assert.equal(last.lines, 2);
  assert.ok(last.nameSize >= 36, String(last.nameSize)); // six bands: two full lines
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

test('feed image: the longest weekday headline and bar stay inside the margins', async () => {
  const img = await feedImage({ ...base, headline: 'Wednesday + coming up', pink: 'Wednesday', bar: ["See Wednesday's full lineup at 815live.com", 'Plus karaoke, DJ nights, trivia + open mics all week'], acts: [act('A')] });
  inCropAndApart(img);
  await marginsClean(img);
});

test('feed image: one act works too, and so does a one-line bar', async () => {
  inCropAndApart(await feedImage({ ...base, acts: [act('A')], bar: ['See the full week at 815live.com', ''] }));
  inCropAndApart(await feedImage({ ...base, acts: [act('A')] }));
});

test('poster wording: times, venues, and bands kept whole', () => {
  assert.equal(posterTime(sets(['18:00'], ['21:00'])), '6 + 9 PM');
  assert.equal(posterTime(sets(['18:30'], ['20:00'], ['21:00'])), '6:30 + 8 + 9 PM');
  assert.equal(posterTime(sets(['18:00'])), '6 PM');
  // Several sets with every end known show the hours; one set shows its start.
  assert.equal(posterTime(sets(['18:00', '20:00'], ['21:00', '23:00'])), '6-8 + 9-11 PM');
  assert.equal(posterTime(sets(['18:00', '20:00'], ['21:00', '00:00'])), '6-8 PM + 9 PM-midnight');
  assert.equal(posterTime(sets(['18:00', '20:00'], ['21:00'])), '6 + 9 PM');
  assert.equal(posterTime(sets(['18:00', '20:30'])), '6 PM');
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
  assert.equal(posterTime({ ...sets(['19:00']), startIsDoors: true }), 'Doors 7 PM');
});

test('feed image: a quiet night in the style of Dec 20, all inside the margins', async () => {
  const img = await feedImage({
    ...base, headline: 'Tonight + coming up', pink: 'Tonight', quiet: true, dateText: 'Sunday, December 20',
    bar: ['See the full week at 815live.com', 'Karaoke, bingo, trivia + open mics too'],
    acts: [
      act('Ginja Jesus + RSN Hendo + HOPE! + Goofy Tooth + Lil KS', 'District', { event: 'Toy Drive' }), act('Open Stage'), act('Karaoke', "Whiskey's Roadhouse"),
      act('Long-Shot Unplugged', 'Abreo', { day: 'Wed, Dec 23' }), act('Miles Nielsen + Kelly Steward', 'The Music Box', { day: 'Wed, Dec 23', when: '7:30 PM' }),
    ],
  });
  assert.deepEqual(img.boxes.acts.map((a) => [a.lines, a.nameSize, a.subSize]), [[1, 38, 36], [1, 49, 36], [1, 49, 36], [1, 50, 36], [1, 50, 36]]); // smaller since 2026-12-21: room for the Tonight and Coming up bands
  inCropAndApart(img);
  await marginsClean(img);
});

test('poster event: drops the act name the row already shows', () => {
  assert.equal(posterEvent('The Ginja Jesus Toy Drive', ['Ginja Jesus', 'RSN Hendo']), 'Toy Drive');
  assert.equal(posterEvent('Christmas Onesie Party', ['Osiris']), 'Christmas Onesie Party');
  assert.equal(posterEvent('Rock with Mana Kintorso and Friends', ['Mana Kintorso']), 'Rock with Mana Kintorso and Friends');
  assert.equal(posterEvent(undefined, ['A']), undefined);
});
