// Held items coming up soon: shows we know about but haven't published
// because something is missing, soonest first, so there's still time to ask.
// Read-only.
//
//   npm run held                  # today through today + 7 days
//   npm run held -- --days 30
//
// Reads data/held.json (the site doesn't). One entry per date:
//   id         unique slug
//   date       YYYY-MM-DD, Chicago
//   startTime  HH:MM, if known (endTime too)
//   venue      name as given, with the town if known
//   act        who or what
//   category   as in data/shows, if known
//   missing    what has to be answered before it can be published (1 or more)
//   files      originals under ~/815live-sources/, if any
// The full story stays in docs/needs-review.md. Delete an entry once it's
// published or dropped; past ones are ignored.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CATEGORIES } from '../src/lib/categories.ts';
import { addDays, chicagoDate, formatShortDay, formatTimeRange } from '../src/lib/time.ts';
import { DATA_DIR, DATE, intFlag } from './lib/listings.mjs';

const USAGE = 'npm run held -- [--days N]';
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const FIELDS = ['id', 'date', 'startTime', 'endTime', 'venue', 'act', 'category', 'missing', 'files'];
const text = (s) => typeof s === 'string' && s.trim() !== '';
const realDate = (d) => DATE.test(d ?? '') && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d);

/** Problems with the held list, one line each; empty when it's fine. */
export function heldProblems(items) {
  if (!Array.isArray(items)) return ['held.json must be a list'];
  const seen = new Set();
  return items.flatMap((h, i) => {
    const out = [];
    const need = (ok, msg) => ok || out.push(`${h?.id ?? `entry ${i + 1}`}: ${msg}`);
    need(text(h?.id), 'id required');
    need(!seen.has(h?.id), 'duplicate id');
    seen.add(h?.id);
    need(realDate(h?.date), `bad date ${h?.date}`);
    need(h?.startTime === undefined || TIME.test(h.startTime), `bad startTime ${h?.startTime}`);
    need(h?.endTime === undefined || (TIME.test(h.endTime) && h.startTime), `bad endTime ${h?.endTime}`);
    need(text(h?.venue), 'venue required');
    need(text(h?.act), 'act required');
    need(h?.category === undefined || CATEGORIES.includes(h.category), `bad category ${h?.category}`);
    need(Array.isArray(h?.missing) && h.missing.length > 0 && h.missing.every(text), 'missing must say what is missing');
    need(h?.files === undefined || (Array.isArray(h.files) && h.files.every(text)), 'files must be a list of paths');
    for (const k of Object.keys(h ?? {})) need(FIELDS.includes(k), `unknown field ${k}`);
    return out;
  });
}

/** The held list, checked. A data folder without held.json has nothing held. */
export function loadHeld(dataDir = DATA_DIR) {
  const path = join(dataDir, 'held.json');
  if (!existsSync(path)) return [];
  const items = JSON.parse(readFileSync(path, 'utf8'));
  const problems = heldProblems(items);
  if (problems.length) throw new Error(`Bad ${path}:\n  ${problems.join('\n  ')}`);
  return items;
}

/** Held items dated today..today+days (inclusive), by date, then time (no time last). */
export function findHeld({ dataDir = DATA_DIR, items = loadHeld(dataDir), today, days = 7 }) {
  if (!DATE.test(today)) throw new Error(`Bad today: ${today}`);
  const end = addDays(today, days);
  const key = (h) => `${h.date} ${h.startTime ?? '99:99'} ${h.id}`;
  return items.filter((h) => h.date >= today && h.date <= end).sort((a, b) => key(a).localeCompare(key(b)));
}

export function formatHeld(items, { today, days }) {
  const header = `Held, not published, ${formatShortDay(today)} through ${formatShortDay(addDays(today, days))}:`;
  if (!items.length) return [header, 'Nothing held in this window'];
  const lines = items.map((h) => {
    const time = h.startTime ? formatTimeRange(h.startTime, h.endTime) : 'no time';
    const files = h.files?.length ? h.files.join(' · ') : '(no file)';
    return `- ${formatShortDay(h.date)}, ${time} | ${h.venue} | ${h.act} | MISSING: ${h.missing.join('; ')} | ${files} | ${h.id}`;
  });
  return [header, ...lines, `${items.length} held item${items.length === 1 ? '' : 's'}; details in docs/needs-review.md.`];
}

export const heldOptions = (argv) => ({ today: chicagoDate(), days: intFlag(argv, '--days', 7, USAGE) });

if (import.meta.main) {
  const opts = heldOptions(process.argv);
  for (const line of formatHeld(findHeld(opts), opts)) console.log(line);
}
