import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { findQuiet, formatQuiet, isQuiet } from '../scripts/quiet.mjs';

test('quiet: warns once a source lists nothing dated today or later, after its own grace', () => {
  assert.equal(isQuiet('fozzys', '2026-12-03', '2026-12-03'), false);
  assert.equal(isQuiet('fozzys', '2026-12-03', '2026-12-04'), true);
  assert.equal(isQuiet('salt', '2026-12-03', '2026-12-18'), false); // often weeks behind
  assert.equal(isQuiet('salt', '2026-12-03', '2027-02-01'), true);
});

test('quiet: report', () => {
  const dataDir = mkdtempSync(join(tmpdir(), 'quiet-'));
  assert.deepEqual(findQuiet({ dataDir, today: '2026-12-18' }), []);
  mkdirSync(join(dataDir, 'ingest'));
  writeFileSync(join(dataDir, 'ingest', 'newest.json'), JSON.stringify({ fozzys: '2026-12-03', 'hard-rock-rockford': '2026-12-31' }));
  const lines = formatQuiet(findQuiet({ dataDir, today: '2026-12-18' }));
  assert.match(lines[0], /^- WARNING: fozzys \| nothing listed after Thu, Dec 3 \(15 days ago\)/);
  assert.match(lines[1], /^- OK: hard-rock-rockford/);
});
