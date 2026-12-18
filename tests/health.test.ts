import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { findGaps, formatGaps } from '../scripts/gaps.mjs';
import { auditRecurring, formatRecurring } from '../scripts/recurring.mjs';
import { kevinPostsFor, morningReport } from '../scripts/check.mjs';

// Today is Sun Nov 29, 2026.
const TODAY = '2026-11-29';
const setup = (shows: Record<string, object>, recurring: Record<string, object> = {}) => {
  const dir = mkdtempSync(join(tmpdir(), 'health-'));
  const write = (sub: string, files: Record<string, object>) => {
    mkdirSync(join(dir, sub));
    for (const [id, rec] of Object.entries(files)) writeFileSync(join(dir, sub, `${id}.json`), JSON.stringify(rec));
  };
  write('venues', {
    busy: { name: 'Busy Bar', city: 'Rockford', website: 'https://busy.test/' },
    quiet: { name: 'Quiet Pub', city: 'Beloit' },
    active: { name: 'Active Hall', city: 'Rockford' },
    never: { name: 'Never Inn', city: 'Roscoe' },
    weekly: { name: 'Weekly Tap', city: 'Rockford' },
  });
  write('artists', {});
  write('shows', shows);
  write('recurring', recurring);
  return dir;
};
const show = (venue: string, date: string, extra: object = {}) => ({ venue, date, startTime: '20:00', artists: [], checked: TODAY, ...extra });

test('gaps lists venues with nothing in the window, busiest first', () => {
  const dir = setup(
    {
      b1: show('busy', '2026-11-20', { source: { type: 'manual', url: 'https://busy.test/nov20' } }),
      b2: show('busy', '2026-11-13'),
      b3: show('busy', '2026-10-30'),
      b4: show('busy', '2026-12-20'), // after the window
      q1: show('quiet', '2026-11-27', { source: { type: 'manual', file: 'venues/quiet/2026-11_flyer.jpg' } }),
      a1: show('active', '2026-12-05'),
      old: show('quiet', '2026-07-01'), // before the 90-day window: not counted as busy
      c1: show('never', '2026-12-01', { status: 'cancelled' }), // cancelled doesn't fill the gap
    },
    {
      'weekly-mon': { venue: 'weekly', weekday: 'monday', startTime: '19:00', months: [10] }, // not running now
    },
  );
  const items = findGaps({ dataDir: dir, today: TODAY, days: 14 });
  assert.deepEqual(
    items.map((v) => [v.id, v.lastShow, v.recentShows, v.where]),
    [
      ['busy', '2026-11-20', 3, 'https://busy.test/nov20'],
      ['quiet', '2026-11-27', 1, 'venues/quiet/2026-11_flyer.jpg'],
      ['weekly', null, 0, null],
      ['never', null, 0, null],
    ],
  );
  assert.equal(items[0].nextShow, '2026-12-20');
  const lines = formatGaps(items, { today: TODAY, days: 14 });
  assert.match(lines[1], /^- Busy Bar, Rockford \| last show Fri, Nov 20 \| 3 shows in last 90 days, next listed Sun, Dec 20 \| https:\/\/busy\.test\/nov20$/);
  assert.match(lines[3], /1 weekly rule \(none running\)/);
  assert.equal(lines.at(-1), '4 venues with a gap.');
  // A weekly rule that runs in the window fills the gap.
  const dir2 = setup({}, { w: { venue: 'weekly', weekday: 'monday', startTime: '19:00' } });
  assert.ok(!findGaps({ dataDir: dir2, today: TODAY, days: 14 }).some((v) => v.id === 'weekly'));
});

test('recurring audit flags old checks and months that have run out', () => {
  const rule = (extra: object) => ({ venue: 'weekly', weekday: 'friday', startTime: '21:00', title: 'Karaoke', checked: '2026-11-20', ...extra });
  const dir = setup({}, {
    fresh: rule({}),
    old: rule({ checked: '2026-10-29' }), // 31 days
    edge: rule({ checked: '2026-10-30' }), // exactly 30: fine
    never: rule({ checked: undefined, weekday: 'monday' }),
    october: rule({ months: [10], weekday: 'tuesday', source: { type: 'manual', url: 'https://x.test/oct' } }),
    'nov-only': rule({ months: [11], weekday: 'wednesday' }),
    'dec-start': rule({ months: [12, 1], weekday: 'thursday' }),
    'all-winter': rule({ months: [11, 12, 1, 2], weekday: 'saturday' }),
  });
  const items = auditRecurring({ dataDir: dir, today: TODAY, maxAge: 30 });
  assert.deepEqual(
    items.map((r) => [r.id, r.reasons]),
    [
      ['recurring/never', ['never checked']],
      ['recurring/october', ['months Oct: not running Nov or Dec']],
      ['recurring/nov-only', ['months Nov: nothing for Dec yet']],
      ['recurring/dec-start', ['months Dec, Jan: not running Nov']],
      ['recurring/old', ['checked 31 days ago']],
    ],
  );
  const lines = formatRecurring(items, { maxAge: 30 });
  assert.equal(lines[2], '- Weekly Tap | Tuesdays 9 PM | Karaoke | checked Fri, Nov 20 | months Oct: not running Nov or Dec | https://x.test/oct | recurring/october');
  assert.equal(lines.at(-1), '5 weekly rules to re-check.');
  // December -> January wraps.
  const dec = auditRecurring({ dataDir: dir, today: '2026-12-10', maxAge: 30 });
  assert.ok(!dec.some((r) => r.id === 'recurring/dec-start'));
  assert.ok(!dec.some((r) => r.id === 'recurring/all-winter'));
  assert.deepEqual(dec.find((r) => r.id === 'recurring/nov-only')!.reasons, ['months Nov: not running Dec or Jan']);
});

test('check runs every report and the Kevin cross-check only for a post dated today', () => {
  const dir = setup({ s: show('busy', '2026-11-30', { checked: '2026-10-01' }) });
  copyFileSync(join(import.meta.dirname, '..', 'data', 'aliases.json'), join(dir, 'aliases.json'));
  const inbox = mkdtempSync(join(tmpdir(), 'inbox-'));
  writeFileSync(join(inbox, 'old.txt'), "Here's the daily post cued up on this SATURDAY 11/28.\n*  Someone @ Busy Bar (8:00)\n");
  writeFileSync(join(inbox, 'flyer.png'), 'not text');
  writeFileSync(join(inbox, 'notes.txt'), 'SUNDAY 11/29 shopping list');

  let out = morningReport({ dataDir: dir, inbox, today: TODAY });
  assert.deepEqual(out.filter((l) => l.startsWith('== ')), ['== Held items ==', '== Full-list checks ==', '== Quiet sources ==', '== Stale listings ==', '== Venue gaps ==', '== Weekly rules ==', '== Kevin cross-check ==']);
  assert.ok(out.includes('No Kevin post for today in the inbox.'));
  assert.ok(out.some((l) => /Busy Bar.*59 days/.test(l)));

  writeFileSync(join(inbox, 'today.txt'), "Here's the daily post cued up on this SUNDAY 11/29.\n...... Live Music ......\n*  New Act @ Busy Bar (9:00)\n*  Other Act @ Nowhere Lounge (7:00)\n");
  assert.deepEqual(kevinPostsFor(inbox, TODAY), [join(inbox, 'today.txt')]);
  out = morningReport({ dataDir: dir, inbox, today: TODAY });
  assert.ok(out.includes(`== Kevin cross-check (${join(inbox, 'today.txt')}) ==`));
  assert.ok(out.some((l) => l.startsWith('- New Act @ Busy Bar, 9 PM')));
  assert.ok(out.some((l) => l.startsWith('- "Nowhere Lounge": Other Act')));
  assert.deepEqual(kevinPostsFor(join(inbox, 'missing'), TODAY), []);
});
