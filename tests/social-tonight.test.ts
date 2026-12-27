// Runs the real daily script on small fixture data: the files it writes, the
// captions, and saved picks across runs. The clock is pinned to Dec 19, 2026.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { TALL_SIDES, outsideSides } from './helpers/margins.ts';
import { TALL, feedImage } from '../scripts/social/feed-image.mjs';
import { png } from '../scripts/social/lib.mjs';

const D = '2026-12-19';
type Show = { act?: string; title?: string; category?: string; date?: string; startTime?: string; status?: string; acts?: string[] };

function site(shows: Show[]) {
  const dir = mkdtempSync(join(tmpdir(), 'social-tonight-'));
  const data = join(dir, 'data');
  const out = join(dir, 'social');
  for (const d of ['venues', 'artists', 'shows', 'recurring']) mkdirSync(join(data, d), { recursive: true });
  const put = (path: string, o: object) => writeFileSync(join(data, `${path}.json`), JSON.stringify(o));
  const set = (i: number, s: Show) => {
    const names = s.acts ?? (s.act ? [s.act] : []);
    const slugs = names.map((n) => n.toLowerCase().replace(/\W+/g, '-'));
    names.forEach((n, j) => put(`artists/${slugs[j]}`, { name: n }));
    put(`venues/venue-${i}`, { name: `Venue ${i}`, city: 'Rockford', state: 'IL', address: `${i} Main St` });
    put(`shows/show-${i}`, { date: s.date ?? D, startTime: s.startTime ?? '20:00', venue: `venue-${i}`, category: s.category ?? 'live-music', artists: slugs, ...(s.title && { title: s.title }), ...(s.status && { status: s.status }) });
  };
  shows.forEach((s, i) => set(i, s));
  const run = (...args: string[]) => {
    const r = spawnSync(process.execPath, [join(import.meta.dirname, '../scripts/social/tonight.mjs'), '--out', out, ...args], {
      encoding: 'utf8', env: { ...process.env, SITE_DATA: data, BUILD_NOW: `${D}T18:00:00Z` },
    });
    return { ...r, text: r.stdout + r.stderr };
  };
  const read = (name: string) => readFileSync(join(out, `tonight-${D}${name}`), 'utf8');
  return { out, put, set, run, read, done: () => rmSync(dir, { recursive: true }) };
}
const top = (post: string) => post.split('\n')[0];
// Spot 1 on the image, from the notes ("  1. Band Gx at Venue 6, 8 PM").
const pick1 = (notes: string) => notes.match(/^ {2}1\. (.*?) at /m)![1];
const picksOf = (notes: string) => notes.match(/^ {2}[1-5]\. .*$/gm)!.join('\n');
const acts = (n: number) => Array.from({ length: n }, (_, i) => ({ act: `Band ${String.fromCharCode(65 + i)}x` }));

async function oneImage(out: string) {
  const files = readdirSync(out);
  assert.deepEqual(files.filter((f) => /^tonight-[\d-]+\.(png|jpg)$/.test(f)), [`tonight-${D}.jpg`]);
  const m = await sharp(join(out, `tonight-${D}.jpg`)).metadata();
  assert.deepEqual([m.format, m.width, m.height, m.hasAlpha], ['jpeg', 1080, 1350, false]);
}

test('tonight: 20+ acts make one JPG, the whole night in the text; one Story', async () => {
  const s = site([...acts(24), { title: 'Live Music' }]);
  const r = s.run();
  assert.equal(r.status, 0, r.text);
  await oneImage(s.out);
  assert.deepEqual(readdirSync(join(s.out, 'reel-frames')), [`${D}.json`]);
  assert.ok(!existsSync(join(s.out, `tonight-${D}-story.png`))); // no Story PNG since 2026-12-22

  const fb = s.read('-fb.txt');
  assert.equal(top(fb), 'Tonight in the 815 🎶');
  // The 5 picks and the other 20: everything once, under TONIGHT.
  assert.equal(fb.split('\n').filter((l) => l.startsWith('• ')).length, 25);
  assert.match(fb, /\nFull week: https:\/\/815live\.com\nGot a show\? shows@815live\.com\n/);
  assert.doesNotMatch(fb.replace('shows@815live.com', ''), /@|\u2014/);
  assert.match(fb, /\n• Band \wx at Venue \d+, 8 PM\n/);
  assert.ok(!existsSync(join(s.out, `tonight-${D}-fb-comment.txt`)));
  assert.equal(JSON.parse(readFileSync(join(s.out, 'reel-frames', `${D}.json`), 'utf8')).caption, 'Tonight in the 815 🎶');
  // Dropped 2026-12-22 (user): no tag lists or group post. 2026-12-26: no Instagram.
  for (const gone of ['-tags.txt', '-fb-tag-by-hand.txt', '-rockford-group.txt', '-instagram.txt']) assert.ok(!existsSync(join(s.out, `tonight-${D}${gone}`)), gone);
  assert.equal((r.text.match(/^ {2}\d\. /gm) ?? []).length, 8);
  assert.match(s.read('-notes.txt'), /social:swap/);
  s.done();
});

for (const n of [1, 2, 3, 5]) {
  test(`tonight: ${n} music act${n > 1 ? 's' : ''}${n < 5 ? ', filled up to 5 spots' : ''}`, async () => {
    const s = site([...acts(n), { title: 'Karaoke', category: 'karaoke' }, { title: 'Comedy Night', category: 'comedy' }, { act: 'Later', date: '2026-12-21' }]);
    const r = s.run();
    assert.equal(r.status, 0, r.text);
    await oneImage(s.out);
    const fb = s.read('-fb.txt');
    assert.equal(top(fb), n < 3 ? 'Tonight + Coming Up in the 815 🎶' : 'Tonight in the 815 🎶');
    assert.equal(fb.match(/Band \wx/g)!.length, n);
    // Everything tonight is listed, on the image or not.
    assert.match(fb, /\n• Comedy Night at Venue \d+, 8 PM\n/);
    assert.match(fb, /\n• Karaoke at Venue \d+, 8 PM\n/);
    assert.equal(/COMING UP\n• Mon, Dec 21: Later at/.test(fb), n < 3);
    s.done();
  });
}

test('tonight: no music fills with events, then upcoming shows under their day', async () => {
  const s = site([{ title: 'Bingo', category: 'bingo' }, { act: 'Later', date: '2026-12-21' }]);
  assert.equal(s.run().status, 0);
  await oneImage(s.out);
  const fb = s.read('-fb.txt');
  assert.equal(top(fb), 'Tonight + Coming Up in the 815 🎶');
  assert.match(fb, /TONIGHT\n• Bingo at Venue 0, 8 PM\n/);
  assert.match(fb, /COMING UP\n• Mon, Dec 21: Later at Venue 1, 8 PM/);
  assert.doesNotMatch(fb, /no live music/i);
  s.done();
});

test('tonight: weekly nights (no artists field) can fill', () => {
  const s = site([{ act: 'Later', date: '2026-12-21' }]);
  s.put('recurring/trivia', { venue: 'venue-0', category: 'trivia', title: 'Name That Tune', weekday: 'saturday', startTime: '19:00' });
  const r = s.run();
  assert.equal(r.status, 0, r.text);
  const fb = s.read('-fb.txt');
  assert.match(fb, /TONIGHT\n• Name That Tune at Venue 0, 7 PM\n/);
  s.done();
});

test('tonight: nothing at all, or only a postponed show, makes no files', () => {
  for (const shows of [[], [{ act: 'Off', status: 'postponed' }]]) {
    const s = site(shows);
    const r = s.run();
    assert.equal(r.status, 0, r.text);
    assert.match(r.text, /No image made/);
    assert.ok(!existsSync(s.out) || !readdirSync(s.out).some((f) => f.startsWith('tonight-')));
    s.done();
  }
});

test('tonight: very long names still make one image', async () => {
  const long = 'The Extraordinarily Long Winded Rock and Roll Revival Orchestra';
  const s = site([{ acts: [`${long} One`, `${long} Two`] }, { act: `${long} of Northern Illinois` }, { act: `${long} Unplugged` }]);
  const r = s.run();
  assert.equal(r.status, 0, r.text);
  await oneImage(s.out);
  s.done();
});

test('tonight: a swap is saved, survives later runs and new shows, and a cancelled pick is replaced and reported', () => {
  const s = site(acts(8));
  s.run();
  const listed = [...s.read('-notes.txt').matchAll(/^ {2}\d\. (Band \wx)/gm)].map((m) => m[1]);
  const swap = s.run('--swap', '1', '7');
  assert.equal(swap.status, 0, swap.text);
  assert.equal(pick1(s.read('-notes.txt')), listed[6]);

  s.set(20, { acts: ['Huge', 'Festival', 'Bill'], title: 'Big Party' });
  // The daily job deletes the day's tonight-* files before each run.
  for (const f of readdirSync(s.out)) if (f.startsWith('tonight-')) rmSync(join(s.out, f));
  assert.doesNotMatch(s.run().text, /PICK REPLACED/);
  assert.equal(pick1(s.read('-notes.txt')), listed[6]);

  s.set(listed[6].charCodeAt(5) - 65, { act: listed[6], status: 'cancelled' });
  const r = s.run();
  assert.match(r.text, new RegExp(`PICK REPLACED: ${listed[6]} at Venue \\d is cancelled\\. Spot 1 is now `));
  const fb = s.read('-fb.txt');
  assert.ok(!fb.includes(listed[6]) && [1, 2, 3, 4].every((i) => picksOf(s.read('-notes.txt')).includes(listed[i])));
  assert.match(s.read('-notes.txt'), /^PICK REPLACED/);

  const bad = s.run('--swap', '1', 'zzz');
  assert.equal(bad.status, 1);
  assert.equal(bad.stderr.trim(), 'No show matches "zzz".');
  assert.equal(s.read('-fb.txt'), fb);
  s.done();
});

test('tonight: an always-list venue missing from your own picks is pointed out, not forced in', () => {
  const s = site(acts(8));
  s.run();
  s.run('--swap', '1', '7');
  const picksPart = () => picksOf(s.read('-notes.txt'));
  const before = picksPart();
  s.put('venues/the-music-box', { name: 'The Music Box', city: 'Rockford', state: 'IL' });
  s.put('artists/late', { name: 'Late Add' });
  s.put('shows/late', { date: D, startTime: '19:00', venue: 'the-music-box', category: 'live-music', artists: ['late'] });
  assert.match(s.run().text, /NOT ON THE IMAGE: Late Add at The Music Box.*social:swap 5 "Late Add"/);
  assert.equal(picksPart(), before);
  assert.match(s.read('-fb.txt'), /\n• Late Add at The Music Box, 7 PM\n/);
  s.done();
});

test("tonight: an upcoming jam counts only at The Music Box and Mary's Place, and only with a named act; Miles Nielsen's count anywhere", () => {
  const s = site([{ act: 'Elsewhere', title: 'Open Jam', date: '2026-12-21' }]);
  s.put('venues/the-music-box', { name: 'The Music Box', city: 'Rockford', state: 'IL' });
  s.put('venues/marys-place', { name: "Mary's Place", city: 'Rockford', state: 'IL' });
  for (const a of ['box', 'marys']) s.put(`artists/${a}-band`, { name: `${a} band` });
  const jam = (id: string, venue: string, date: string, artists: string[]) =>
    s.put(`shows/${id}`, { date, startTime: '21:00', venue, category: 'live-music', title: "New Year's Eve Open Jam", artists });
  jam('box', 'the-music-box', '2026-12-22', ['box-band']);
  jam('marys', 'marys-place', '2026-12-23', ['marys-band']);
  jam('box-no-act', 'the-music-box', '2026-12-24', []);
  const ids = () => {
    rmSync(join(s.out, 'picks'), { recursive: true, force: true }); // fresh suggestions
    const r = s.run();
    assert.equal(r.status, 0, r.text);
    return JSON.parse(readFileSync(join(s.out, 'picks', `${D}.json`), 'utf8')).picks.map((p: { ids: string[] }) => p.ids[0]);
  };
  assert.deepEqual(ids(), ['shows/box', 'shows/marys']);
  s.put('artists/miles-nielsen', { name: 'Miles Nielsen' });
  s.put('venues/bar', { name: 'Some Bar', city: 'Rockford', state: 'IL' });
  jam('miles', 'bar', '2026-12-25', ['miles-nielsen']);
  assert.deepEqual(ids(), ['shows/miles', 'shows/box', 'shows/marys']);
  s.done();
});

test('tonight: suggestions for a later date are not saved until you swap', () => {
  const s = site(acts(5).map((a) => ({ ...a, date: '2026-12-22' })));
  const file = join(s.out, 'picks', '2026-12-22.json');
  s.run('--date', '2026-12-22');
  assert.ok(!existsSync(file));
  assert.equal(s.run('--swap', '1', '2', '--date', '2026-12-22').status, 0);
  assert.equal(JSON.parse(readFileSync(file, 'utf8')).chosen, true);
  s.done();
});

test('tonight: a word like "Unplugged" beside the act is not shown as an event', () => {
  const s = site([{ act: 'Long-Shot', title: 'Long-Shot Unplugged' }]);
  s.run();
  assert.match(s.read('-fb.txt'), /TONIGHT\n• Long-Shot Unplugged at Venue 0, 8 PM\n/);
  s.done();
});

test('tonight: the bar counts what is left tonight, and names kinds from the next 7 days only', () => {
  const bar = (shows: Show[]) => {
    const s = site(shows);
    const m = s.run().text.match(/^Yellow bar: (.*)$/m)?.[1];
    s.done();
    return m;
  };
  const bingo = { title: 'Bingo', category: 'bingo', date: '2026-12-26' };
  const tooLate = { title: 'Comedy', category: 'comedy', date: '2026-12-27' };
  assert.equal(bar([...acts(6), bingo, tooLate]), "See tonight's full lineup at 815live.com / Plus bingo all week");
  assert.equal(bar([...acts(5), bingo]), 'See the full week at 815live.com / Plus bingo all week');
  // Upcoming shows on the poster: the quiet-night wording.
  assert.equal(bar([...acts(2), { act: 'Later', date: '2026-12-21' }, bingo, { ...bingo, title: 'Karaoke', category: 'karaoke' }]), 'See the full week at 815live.com / Karaoke + bingo too');
  // A coffee-shop set this morning isn't "more tonight".
  assert.equal(bar([...acts(5), { title: 'Live Music', startTime: '08:00' }]), 'See the full week at 815live.com');
  assert.equal(bar([...acts(5), { ...bingo, status: 'cancelled' }]), 'See the full week at 815live.com');
});

test('tonight: the tall poster (Reel) has the same 5 acts, inside x=162-918, busy or quiet, with long names', async () => {
  const long = 'The Extraordinarily Long Winded Acoustic Orchestra of Northern Illinois';
  for (const shows of [
    Array.from({ length: 22 }, (_, i) => ({ act: `${long} ${i}` })),
    [{ act: 'Solo' }, ...Array.from({ length: 12 }, (_, i) => ({ act: `${long} ${i}`, date: '2026-12-23' }))],
  ]) {
    const s = site(shows);
    const r = s.run();
    assert.equal(r.status, 0, r.text);
    assert.deepEqual(readdirSync(s.out).filter((f) => f.includes('-story')), []);
    const { poster } = JSON.parse(readFileSync(join(s.out, 'reel-frames', `${D}.json`), 'utf8'));
    assert.equal(poster.acts.length, 5);
    const tall = Buffer.from(await png((await feedImage(poster, TALL)).element, TALL.W, TALL.H));
    assert.deepEqual(await outsideSides(tall, { skyline: 1534, strip: 1750, sides: TALL_SIDES }), []);
    s.done();
  }
});

test('tonight: an event name with an act inside it reaches the posts', () => {
  const s = site([{ acts: ['Ginja Jesus', 'Goofy Tooth'], title: 'The Ginja Jesus Toy Drive', startTime: '18:00' }]);
  const r = s.run();
  assert.equal(r.status, 0, r.text);
  assert.ok(s.read('-fb.txt').includes('\n• The Ginja Jesus Toy Drive at Venue 0, 6 PM: Ginja Jesus + Goofy Tooth\n'));
  s.done();
});
