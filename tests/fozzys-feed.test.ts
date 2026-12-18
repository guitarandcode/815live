// fozzys.net's sitemap stopped updating on 2026-11-25 while the bar kept
// posting, so the adapter also reads the events feed. fetch is stubbed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'fozzys-'));
for (const d of ['shows', 'artists', 'ingest']) mkdirSync(join(dir, d));
process.env.INGEST_DATA = dir;
const fozzys = await import('../scripts/ingest/adapters/fozzys.ts');

const O = 'https://fozzys.net';
type Ev = { slug: string; date: string; title: string };
let feed: Ev[] = [];
let fetched: string[] = [];
const ids = ['old-night', 'music-bingo', 'trivia-night', 'late-bingo'];
const all: Record<string, Ev> = {
  'music-bingo': { slug: 'music-bingo', date: '2026-12-23', title: 'Dance Floor Classics Music Bingo' },
  'trivia-night': { slug: 'trivia-night', date: '2026-12-24', title: 'Movie Trivia' },
  'late-bingo': { slug: 'late-bingo', date: '2026-12-30', title: 'Hip Hop Music Bingo' },
};
const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: string | URL) => {
  const url = String(input);
  if (url.endsWith('/robots.txt')) return new Response('', { status: 404 });
  fetched.push(url);
  if (url === `${O}/sitemap_index.xml`) return new Response(`<loc>${O}/mec-events-sitemap1.xml</loc>`);
  if (url === `${O}/mec-events-sitemap1.xml`)
    return new Response(`<url><loc>${O}/events/old-night/</loc><lastmod>2026-09-01T00:00:00+00:00</lastmod></url>`);
  if (url === `${O}/events/feed/`)
    return new Response(`<rss><channel>${feed.map((e) => `<item><title>${e.title}</title><link>${O}/events/${e.slug}/</link><mec:startDate>${e.date}</mec:startDate><mec:startHour>7:00 pm</mec:startHour></item>`).join('')}</channel></rss>`);
  const page = url.match(/\/events\/([^/]+)\/$/)?.[1];
  // WordPress writes the ampersand as &#38; here.
  if (page) return new Response(`<a href="${O}/?method=ical&#38;id=${ids.indexOf(page) + 10}">iCal</a>`);
  const e = all[ids[Number(url.match(/id=(\d+)/)![1]) - 10]];
  return new Response(`BEGIN:VCALENDAR\nBEGIN:VEVENT\nUID:${e.slug}\nDTSTART;TZID=UTC:${e.date.replaceAll('-', '')}T190000\nSUMMARY:${e.title}\nEND:VEVENT\nEND:VCALENDAR`);
}) as typeof fetch;
test.after(() => {
  globalThis.fetch = realFetch;
});

test('fozzys: events only in the feed are listed, kept past its window, and dropped when pulled', async () => {
  feed = [all['music-bingo'], all['late-bingo']];
  const a = await fozzys.run({}, '2026-12-18');
  assert.deepEqual([...a.refetched.values()].flat().map((s) => [s.date, s.startTime, s.category]), [
    ['2026-12-23', '19:00', 'bingo'],
    ['2026-12-30', '19:00', 'bingo'],
  ]);
  assert.equal(a.newest, '2026-12-30');
  assert.ok(!a.log.some((l) => l.startsWith('WARN')), a.log.join('\n'));

  // An earlier event pushes late-bingo out of the feed: still alive, not refetched.
  feed = [all['music-bingo'], all['trivia-night']];
  fetched = [];
  const b = await fozzys.run(a.state, '2026-12-18');
  assert.deepEqual([...b.refetched.keys()], ['trivia-night']);
  assert.ok(b.alive.has('late-bingo') && b.alive.has('music-bingo'));
  assert.ok(!fetched.some((u) => u.includes('music-bingo')));
  assert.equal(b.newest, '2026-12-30');

  // Missing though the feed runs past its date: removed by the bar.
  feed = [all['trivia-night']];
  const c = await fozzys.run({ ...b.state }, '2026-12-18');
  assert.ok(!c.alive.has('music-bingo') && c.alive.has('late-bingo'));
});
