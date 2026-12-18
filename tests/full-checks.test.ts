import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { findFullChecks, formatFullChecks } from '../scripts/full-checks.mjs';

const data = { venues: { box: { name: 'The Box' } } };
const run = (today: string, checks: object = { box: { checked: '2026-12-18', maxAge: 7, where: 'https://box.test/' } }) => {
  const dataDir = mkdtempSync(join(tmpdir(), 'full-'));
  writeFileSync(join(dataDir, 'full-checks.json'), JSON.stringify(checks));
  return formatFullChecks(findFullChecks({ dataDir, data: data as any, today }));
};

test('full checks: warns once 7 days have passed', () => {
  assert.match(run('2026-12-18')[0], /^- OK: The Box .*0 days ago/);
  assert.match(run('2026-12-24')[0], /^- OK: The Box .*6 days ago/);
  assert.match(run('2026-12-25')[0], /^- WARNING: The Box .*7 days ago.*https:\/\/box\.test\//);
});

test('full checks: bad entries throw, no file means nothing tracked', () => {
  assert.throws(() => run('2026-12-18', { nope: { checked: '2026-12-18', maxAge: 7 } }), /unknown venue nope/);
  assert.throws(() => run('2026-12-18', { box: { checked: 'Dec 18', maxAge: 7 } }), /bad checked date/);
  assert.throws(() => run('2026-12-18', { box: { checked: '2026-12-18' } }), /bad maxAge/);
  assert.deepEqual(findFullChecks({ dataDir: mkdtempSync(join(tmpdir(), 'full-')), data: data as any, today: '2026-12-18' }), []);
});

test('data/full-checks.json is valid', () => {
  assert.ok(findFullChecks({ today: '2026-12-18' }).some((c: any) => c.id === 'the-music-box'));
});
