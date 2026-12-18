// Morning report: held items, full-list checks, quiet sources, stale listings, venue gaps and
// the weekly-rule audit in one go, each with its default settings. If the inbox holds a pasted Kevin post
// for today, the cross-check runs too (the file stays in the inbox; processing
// the inbox files it under kevin/ as usual). Read-only.
//
//   npm run check
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { chicagoDate } from '../src/lib/time.ts';
import { auditRecurring, formatRecurring } from './recurring.mjs';
import { findGaps, formatGaps } from './gaps.mjs';
import { findFullChecks, formatFullChecks } from './full-checks.mjs';
import { findHeld, formatHeld } from './held.mjs';
import { KEVIN_MARK, readPost, runKevin } from './kevin.mjs';
import { DATA_DIR, SOURCES_DIR, loadData } from './lib/listings.mjs';
import { findQuiet, formatQuiet } from './quiet.mjs';
import { findStale, formatReport } from './stale.mjs';

/** Text files in `inbox` that are Kevin posts for `today`. */
export function kevinPostsFor(inbox, today) {
  if (!existsSync(inbox)) return [];
  return readdirSync(inbox)
    .filter((f) => !f.startsWith('.') && f.toLowerCase().endsWith('.txt') && statSync(join(inbox, f)).isFile())
    .filter((f) => {
      const text = readFileSync(join(inbox, f), 'utf8');
      return KEVIN_MARK.test(text) && readPost(text, { today }).date === today;
    })
    .sort()
    .map((f) => join(inbox, f));
}

export function morningReport({ dataDir = DATA_DIR, inbox = join(SOURCES_DIR, 'inbox'), today = chicagoDate() } = {}) {
  const data = loadData(dataDir);
  const out = [];
  const section = (title, lines) => out.push(`== ${title} ==`, ...lines, '');

  const held = { today, days: 7 };
  section('Held items', formatHeld(findHeld({ dataDir, ...held }), held));
  section('Full-list checks', formatFullChecks(findFullChecks({ dataDir, data, today })));
  section('Quiet sources', formatQuiet(findQuiet({ dataDir, today })));
  const stale = { today, days: 3, maxAge: 14 };
  section('Stale listings', formatReport(findStale({ data, ...stale }), stale));
  const gaps = { today, days: 14 };
  section('Venue gaps', formatGaps(findGaps({ data, ...gaps }), gaps));
  const rec = { today, maxAge: 30 };
  section('Weekly rules', formatRecurring(auditRecurring({ data, ...rec }), rec));

  const posts = kevinPostsFor(inbox, today);
  if (!posts.length) {
    section('Kevin cross-check', ['No Kevin post for today in the inbox.']);
  }
  for (const file of posts) {
    const r = runKevin(readFileSync(file, 'utf8'), { dataDir, today });
    section(`Kevin cross-check (${file})`, r.error ? [`Couldn't read it: ${r.error}`] : r.lines);
  }
  return out.slice(0, -1);
}

if (import.meta.main) {
  for (const line of morningReport()) console.log(line);
}
