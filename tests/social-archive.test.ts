import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { archiveSocial } from '../scripts/social/archive.mjs';

const setup = (names: string[]) => {
  const dir = mkdtempSync(join(tmpdir(), 'social-archive-'));
  for (const n of names) {
    mkdirSync(dirname(join(dir, n)), { recursive: true });
    writeFileSync(join(dir, n), n);
  }
  return dir;
};

test('social:archive moves only past-dated tonight files into archive/YYYY-MM', () => {
  const dir = setup([
    'cover.png',
    'tonight-2026-10-31-2.png',
    'tonight-2026-10-31-fb.txt',
    'tonight-2026-10-31-rockford-group.txt',
    'tonight-2026-11-03.mp4',
    'tonight-2026-11-04.png',
    'tonight-2026-11-05.txt',
    'notes.txt',
  ]);
  const { moved, skipped } = archiveSocial(dir, '2026-11-04');
  assert.equal(moved.length, 4);
  assert.deepEqual(skipped, []);
  assert.deepEqual(readdirSync(join(dir, 'archive', '2026-10')).sort(), [
    'tonight-2026-10-31-2.png',
    'tonight-2026-10-31-fb.txt',
    'tonight-2026-10-31-rockford-group.txt',
  ]);
  assert.deepEqual(readdirSync(join(dir, 'archive', '2026-11')), ['tonight-2026-11-03.mp4']);
  assert.deepEqual(readdirSync(dir).sort(), [
    'archive',
    'cover.png',
    'notes.txt',
    'tonight-2026-11-04.png',
    'tonight-2026-11-05.txt',
  ]);
});

test('social:archive is a no-op on rerun and never overwrites an archived file', () => {
  const dir = setup(['tonight-2026-10-30.txt']);
  archiveSocial(dir, '2026-11-04');
  assert.deepEqual(archiveSocial(dir, '2026-11-04'), { moved: [], skipped: [], undated: [] });

  // Same name shows up again at the top level: left in place, archive copy untouched.
  writeFileSync(join(dir, 'tonight-2026-10-30.txt'), 'new');
  const { moved, skipped } = archiveSocial(dir, '2026-11-04');
  assert.deepEqual(moved, []);
  assert.deepEqual(skipped, ['tonight-2026-10-30.txt']);
  assert.equal(readFileSync(join(dir, 'tonight-2026-10-30.txt'), 'utf8'), 'new');
  assert.equal(readFileSync(join(dir, 'archive', '2026-10', 'tonight-2026-10-30.txt'), 'utf8'), 'tonight-2026-10-30.txt');
});

test('social:archive ignores directories and a missing social/ folder', () => {
  const dir = setup([]);
  mkdirSync(join(dir, 'tonight-2026-10-01'));
  assert.deepEqual(archiveSocial(dir, '2026-11-04'), { moved: [], skipped: [], undated: [] });
  assert.ok(existsSync(join(dir, 'tonight-2026-10-01')));
  assert.deepEqual(archiveSocial(join(dir, 'nope'), '2026-11-04'), { moved: [], skipped: [], undated: [] });
});

test('social:archive moves NYE files to December from January 2, not before', () => {
  const dir = setup(['nye/nye-2026-1.png', 'nye/nye-2026-story-1.png', 'nye/nye-2026-fb.txt', 'nye/other.txt', 'archive/2026-12/nye-2026-fb.txt']);
  assert.deepEqual(archiveSocial(dir, '2027-01-01'), { moved: [], skipped: [], undated: [] });
  const { moved, skipped } = archiveSocial(dir, '2027-01-02');
  assert.equal(moved.length, 2);
  assert.deepEqual(skipped, ['nye/nye-2026-fb.txt']);
  assert.deepEqual(readdirSync(join(dir, 'nye')).sort(), ['nye-2026-fb.txt', 'other.txt']);
  assert.equal(readFileSync(join(dir, 'archive/2026-12/nye-2026-fb.txt'), 'utf8'), 'archive/2026-12/nye-2026-fb.txt');
});

const feature = (act: string) => ['.jpg', '-fb.txt', '-instagram.txt', '.json'].map((part) => `815live-feature-${act}${part}`);

test("social:archive moves a feature's files together once its show date has passed", () => {
  const dir = setup([...feature('emilio'), ...feature('emilio-salinas')].map((n) => `features/${n}`));
  writeFileSync(join(dir, 'features/815live-feature-emilio.json'), '{"date":"2027-01-05"}');
  writeFileSync(join(dir, 'features/815live-feature-emilio-salinas.json'), '{"date":"2026-12-23"}');
  assert.equal(archiveSocial(dir, '2026-12-23').moved.length, 0, 'show day: stays');
  assert.equal(archiveSocial(dir, '2026-12-24').moved.length, 4);
  assert.deepEqual(readdirSync(join(dir, 'archive/2026-12')).sort(), feature('emilio-salinas').sort());
  assert.deepEqual(readdirSync(join(dir, 'features')).sort(), feature('emilio').sort());
});

test('social:archive leaves a feature alone when its date is unknown or a file is already archived', () => {
  const names = [...feature('a'), ...feature('b'), ...feature('c')].filter((n) => n !== '815live-feature-a.json').map((n) => `features/${n}`);
  const dir = setup([...names, 'archive/2026-12/815live-feature-c.jpg']);
  writeFileSync(join(dir, 'features/815live-feature-b.json'), '{"date":"2026-02-31"}');
  writeFileSync(join(dir, 'features/815live-feature-c.json'), '{"date":"2026-12-23"}');
  const { moved, skipped, undated } = archiveSocial(dir, '2027-02-01');
  assert.deepEqual(moved, []);
  assert.equal(skipped.length, 4);
  assert.deepEqual(undated, ['features/815live-feature-a', 'features/815live-feature-b']);
  assert.equal(readdirSync(join(dir, 'features')).length, 11);
  assert.equal(readFileSync(join(dir, 'archive/2026-12/815live-feature-c.jpg'), 'utf8'), 'archive/2026-12/815live-feature-c.jpg');
});
