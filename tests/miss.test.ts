import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { appendMiss, COLUMNS, csvRow, formatSummary, parseCsv, readMisses, summarize, TYPES } from '../scripts/miss.mjs';

const row = (extra: object = {}) => ({
  date_found: '2026-11-29',
  show_date: '2026-11-28',
  venue: "Benny's @ Nest",
  act: 'Rat Baxter',
  type: 'cancellation',
  how_found: 'band Facebook',
  should_have_caught_via: 'npm run stale',
  ...extra,
});

test('data/misses.csv has the expected header', () => {
  const header = readFileSync(join(import.meta.dirname, '..', 'data', 'misses.csv'), 'utf8').split('\n')[0];
  assert.equal(header, COLUMNS.join(','));
  assert.deepEqual(TYPES, ['cancellation', 'missed show', 'wrong time', 'unknown venue']);
});

test('miss rows round-trip through CSV, including commas, quotes and newlines', () => {
  const tricky = row({ act: 'Wait, What?', how_found: 'He said "canceled"\nthen posted again' });
  assert.equal(csvRow(row()), "2026-11-29,2026-11-28,Benny's @ Nest,Rat Baxter,cancellation,band Facebook,npm run stale");
  const text = `${COLUMNS.join(',')}\r\n${csvRow(tricky)}\r\n${csvRow(row())}\r\n`;
  assert.deepEqual(parseCsv(text), [tricky, row()]);
});

test('appendMiss creates the file with a header and appends', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'miss-')), 'misses.csv');
  assert.deepEqual(readMisses(file), []);
  appendMiss(row(), file);
  appendMiss(row({ type: 'missed show', act: 'PeaceFreak' }), file);
  assert.equal(readFileSync(file, 'utf8').split('\n')[0], COLUMNS.join(','));
  assert.deepEqual(readMisses(file).map((r: any) => r.act), ['Rat Baxter', 'PeaceFreak']);
  // A hand-edited file without a final newline still appends on its own line.
  writeFileSync(file, readFileSync(file, 'utf8').trimEnd());
  appendMiss(row({ act: 'Third' }), file);
  assert.deepEqual(readMisses(file).map((r: any) => r.act), ['Rat Baxter', 'PeaceFreak', 'Third']);
});

test('miss-report counts by type, how_found and should_have_caught_via', () => {
  const rows = [
    row(),
    row({ venue: 'Grand Avenue Pub', act: 'The Sensations' }),
    row({ type: 'missed show', how_found: 'Kevin post', should_have_caught_via: 'npm run kevin' }),
    row({ type: 'wrong time', how_found: '' }),
  ];
  const s = summarize(rows);
  assert.deepEqual(s.type, [['cancellation', 2], ['missed show', 1], ['wrong time', 1]]);
  assert.deepEqual(s.how_found, [['band Facebook', 2], ['(blank)', 1], ['Kevin post', 1]]);
  assert.deepEqual(s.should_have_caught_via, [['npm run stale', 3], ['npm run kevin', 1]]);
  const lines = formatSummary(rows);
  assert.equal(lines[0], '4 misses logged, 2026-11-29 to 2026-11-29.');
  assert.ok(lines.includes('    2  cancellation'));
  assert.deepEqual(formatSummary([]), ['No misses logged yet (data/misses.csv). Add one with npm run miss.']);
});
