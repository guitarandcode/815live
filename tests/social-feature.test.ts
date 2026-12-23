import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

const ROOT = join(import.meta.dirname, '..');

test('feature post: one 1080x1350 image named for the act, text panel when no photo', async () => {
  const out = mkdtempSync(join(tmpdir(), 'feature-'));
  const r = spawnSync(process.execPath, [join(ROOT, 'scripts/social/feature.mjs'), '--show', '2026-12-23-poison-ivy-pub-emilio-salinas',
    '--fact', 'Headline', '--fact', 'A line', '--also', '2026-12-31-beloit-club-emilio-salinas', '--out', out], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const file = join(out, '815live-feature-emilio-salinas.jpg');
  assert.ok(existsSync(file));
  assert.deepEqual(JSON.parse(readFileSync(join(out, '815live-feature-emilio-salinas.json'), 'utf8')),
    { show: '2026-12-23-poison-ivy-pub-emilio-salinas', date: '2026-12-23' });
  const meta = await sharp(file).metadata();
  assert.deepEqual([meta.width, meta.height], [1080, 1350]);
});

test('feature post: a show id is required', () => {
  const r = spawnSync(process.execPath, [join(ROOT, 'scripts/social/feature.mjs')], { encoding: 'utf8' });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /usage/);
});
