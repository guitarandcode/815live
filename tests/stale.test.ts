import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { findStale, formatReport } from '../scripts/stale.mjs';

// A tiny data tree. Today is Sun Nov 29, 2026.
const setup = (shows: Record<string, object>, recurring: Record<string, object> = {}) => {
  const dir = mkdtempSync(join(tmpdir(), 'stale-'));
  const write = (sub: string, files: Record<string, object>) => {
    mkdirSync(join(dir, sub));
    for (const [id, rec] of Object.entries(files)) writeFileSync(join(dir, sub, `${id}.json`), JSON.stringify(rec));
  };
  write('venues', { 'the-bar': { name: 'The Bar', city: 'Rockford' }, 'the-pub': { name: 'The Pub', city: 'Rockford' } });
  write('artists', { 'rat-band': { name: 'Rat Band' }, 'sensations': { name: 'The Sensations' } });
  write('shows', shows);
  write('recurring', recurring);
  return dir;
};
const show = (date: string, extra: object = {}) => ({
  date,
  startTime: '20:00',
  venue: 'the-bar',
  artists: ['rat-band'],
  source: { type: 'manual', url: 'https://example.com/post' },
  ...extra,
});
const opts = { today: '2026-11-29', days: 3, maxAge: 14 };

test('stale flags upcoming listings checked more than max-age days ago or never', () => {
  const dir = setup({
    old: show('2026-11-30', { checked: '2026-11-01' }), // 28 days
    edge: show('2026-11-29', { checked: '2026-11-15' }), // exactly 14: fresh
    over: show('2026-12-01', { checked: '2026-11-14', venue: 'the-pub', artists: ['sensations'] }), // 15
    never: show('2026-12-02', { startTime: '19:00', source: { type: 'manual', file: 'venues/the-bar/2026-11_flyer.jpg' } }),
    fresh: show('2026-11-30', { checked: '2026-11-28' }),
  });
  const items = findStale({ dataDir: dir, ...opts });
  assert.deepEqual(
    items.map((s) => [s.date, s.id, s.age]),
    [
      ['2026-11-30', 'shows/old', 28],
      ['2026-12-01', 'shows/over', 15],
      ['2026-12-02', 'shows/never', null],
    ],
  );
  assert.equal(items[1].venueName, 'The Pub');
  assert.deepEqual(items[1].names, ['The Sensations']);
  assert.deepEqual(items[2].where, ['venues/the-bar/2026-11_flyer.jpg']);
});

test('stale skips past, out-of-window, cancelled and placeholder shows', () => {
  const dir = setup({
    past: show('2026-11-28', { checked: '2026-10-01' }),
    late: show('2026-12-03', { checked: '2026-10-01' }), // today + 4
    cancelled: show('2026-11-30', { checked: '2026-10-01', status: 'cancelled' }),
    placeholder: show('2026-11-30', { checked: '2026-10-01', placeholder: true }),
  });
  assert.deepEqual(findStale({ dataDir: dir, ...opts }), []);
  assert.deepEqual(
    findStale({ dataDir: dir, ...opts, days: 4 }).map((s) => s.id),
    ['shows/late'],
  );
});

test('stale expands weekly rules like the site (months, skip, one-off dedupe)', () => {
  const rule = (extra: object) => ({
    venue: 'the-pub',
    category: 'karaoke',
    title: 'Karaoke',
    weekday: 'monday',
    startTime: '21:00',
    checked: '2026-10-01',
    source: { type: 'manual', file: 'venues/the-pub/2026-10_karaoke.jpg' },
    ...extra,
  });
  const dir = setup(
    { monday: show('2026-11-30', { checked: '2026-11-28', venue: 'the-bar' }) },
    {
      'pub-monday': rule({}),
      'pub-tuesday': rule({ weekday: 'tuesday', skip: ['2026-12-01'] }),
      'pub-wednesday': rule({ weekday: 'wednesday', months: [1, 2] }),
      'pub-sunday': rule({ weekday: 'sunday', checked: undefined }),
      'bar-monday': rule({ venue: 'the-bar', startTime: '20:30' }), // hidden by the one-off
    },
  );
  const items = findStale({ dataDir: dir, ...opts });
  assert.deepEqual(
    items.map((s) => [s.date, s.id, s.age]),
    [
      ['2026-11-29', 'recurring/pub-sunday', null],
      ['2026-11-30', 'recurring/pub-monday', 59],
    ],
  );
  assert.deepEqual(items[1].names, ['Karaoke']);
});

test('stale report prints one line per item and a count, or a fresh line', () => {
  const dir = setup({
    a: show('2026-11-30', { checked: '2026-11-01', startTime: '19:30', source: { type: 'manual', url: 'https://x.test/a', file: 'bands/rat-band/f.jpg' } }),
  });
  const lines = formatReport(findStale({ dataDir: dir, ...opts }), opts);
  assert.equal(lines.length, 3);
  assert.match(lines[1], /Mon, Nov 30.*7:30 PM.*The Bar.*Rat Band.*28 days.*https:\/\/x\.test\/a.*bands\/rat-band\/f\.jpg/);
  assert.equal(lines[2], '1 listing to re-check.');
  assert.deepEqual(formatReport([], opts).at(-1), 'All upcoming listings are fresh');
});
