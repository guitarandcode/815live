import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { findHeld, formatHeld, heldProblems, loadHeld } from '../scripts/held.mjs';

const TODAY = '2026-12-18';
const held = (id: string, date: string, extra: object = {}) => ({ id, date, venue: 'Some Bar, Rockford', act: 'Some Band', missing: ['start time'], ...extra });

test('held: today through 7 days out, soonest first, no time after timed', () => {
  const items = [
    held('past', '2026-12-17'),
    held('last-day', '2026-12-25', { startTime: '19:00' }),
    held('too-late', '2026-12-26'),
    held('today-no-time', TODAY),
    held('today-9pm', TODAY, { startTime: '21:00' }),
    held('today-2pm', TODAY, { startTime: '14:00' }),
  ];
  const ids = (days?: number) => findHeld({ items, today: TODAY, days }).map((h: any) => h.id);
  assert.deepEqual(ids(), ['today-2pm', 'today-9pm', 'today-no-time', 'last-day']);
  assert.deepEqual(ids(0), ['today-2pm', 'today-9pm', 'today-no-time']);
});

test('held: report says what is missing', () => {
  const items = [held('a', TODAY, { startTime: '20:45', endTime: '01:00', missing: ['who plays', 'the cover'], files: ['waiting/a.png'] }), held('b', '2026-12-19')];
  const lines = formatHeld(items, { today: TODAY, days: 7 });
  assert.match(lines[1], /^- Fri, Dec 18, 8:45 PM–1 AM \| Some Bar, Rockford \| Some Band \| MISSING: who plays; the cover \| waiting\/a\.png \| a$/);
  assert.match(lines[2], /Sat, Dec 19, no time .*MISSING: start time \| \(no file\)/);
  assert.match(lines[3], /^2 held items/);
  assert.equal(formatHeld([], { today: TODAY, days: 7 })[1], 'Nothing held in this window');
});

test('held: bad entries are rejected, a missing file means nothing held', () => {
  assert.deepEqual(heldProblems([held('ok', TODAY)]), []);
  for (const bad of [
    held('x', '2026-02-30'),
    held('x', TODAY, { startTime: '8 PM' }),
    held('x', TODAY, { missing: [] }),
    held('x', TODAY, { category: 'concert' }),
    held('x', TODAY, { tyme: '20:00' }),
  ]) assert.equal(heldProblems([bad]).length, 1, JSON.stringify(bad));
  assert.deepEqual(heldProblems([held('x', TODAY), held('x', TODAY)]), ['x: duplicate id']);

  const dir = mkdtempSync(join(tmpdir(), 'held-'));
  assert.deepEqual(loadHeld(dir), []);
  writeFileSync(join(dir, 'held.json'), JSON.stringify([held('x', 'Dec 18')]));
  assert.throws(() => loadHeld(dir), /x: bad date Dec 18/);
});

test('data/held.json is valid', () => {
  loadHeld();
});

const SOURCES = process.env.SOURCES_DIR ?? join(homedir(), '815live-sources');
test('data/held.json: the originals exist (local only)', { skip: !existsSync(SOURCES) && 'no ~/815live-sources here' }, () => {
  const missing = loadHeld().flatMap((h: any) => (h.files ?? []).filter((f: string) => !existsSync(join(SOURCES, f))));
  assert.deepEqual(missing, [], 'moved or published a held file? update data/held.json to match');
});
