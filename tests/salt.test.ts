import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { textLines } from '../scripts/ingest/lib/html.ts';
import { hasLiveMusicSection, parseHours, parseNights, resolveDate } from '../scripts/ingest/adapters/salt.ts';

const lines = textLines(readFileSync(new URL('./fixtures/salt/events-2026-12-13.html', import.meta.url), 'utf8'));

test('salt: reads the Upcoming Artists lines (page as of 2026-12-13)', () => {
  const log: string[] = [];
  const nights = parseNights(lines, '2026-12-13', log);
  assert.equal(nights.length, 7);
  assert.deepEqual(nights[0], { date: '2026-11-06', act: 'Trio Salata', line: nights[0].line });
  assert.equal(nights[5].act, 'Lady & The Tramp');
  assert.equal(nights[6].date, '2026-11-28');
  assert.deepEqual(log, []);
});

test('salt: hours from "Fridays & Saturdays | 6–8 PM"', () => {
  assert.deepEqual(parseHours(lines), { start: '18:00', end: '20:00' });
  assert.deepEqual(parseHours(['Fridays & Saturdays | 7:30–9:30 PM']), { start: '19:30', end: '21:30' });
});

test('salt: year comes from the weekday, nearest to today', () => {
  assert.equal(resolveDate(1, 8, 5, '2026-12-13'), '2027-01-08'); // Friday, January 8th listed in December
  assert.equal(resolveDate(11, 28, 6, '2026-12-13'), '2026-11-28');
  assert.equal(resolveDate(11, 29, 6, '2026-12-13'), null); // Nov 29 is a Sunday in 2026
});

test('salt: page with its live-music section but no acts listed (2026-12-16)', () => {
  const bare = textLines(readFileSync(new URL('./fixtures/salt/events-2026-12-16-no-acts.html', import.meta.url), 'utf8'));
  assert.deepEqual(parseNights(bare, '2026-12-16', []), []);
  assert.equal(hasLiveMusicSection(bare), true);
  assert.equal(hasLiveMusicSection(lines), true);
  assert.equal(hasLiveMusicSection(['Menu', 'Hours: 5:00PM - 10:00PM', 'Contact us']), false);
});
