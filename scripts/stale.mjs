// Lists upcoming listings that haven't been re-checked against their source
// lately, so cancellations and changes get caught before they go out.
// Read-only: never changes data/.
//
//   npm run stale                              # today through today + 3 days, flag checked > 14 days ago
//   npm run stale -- --days 7 --max-age 10
//
// Covers one-offs in data/shows and weekly rules in data/recurring (expanded
// the way the site does: months, skip list, and rules hidden by a one-off at
// the same venue and time). Placeholder and cancelled shows are left out.
// A listing is flagged when its `checked` date is more than --max-age days
// old, or missing. One line per listing, sorted by date and time: day, time,
// venue, acts, days since checked, where to look (source url and/or file,
// files are under ~/815live-sources/), and the data file. Then a count.
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { dedupeRecurring, recurringDates } from '../src/lib/shows.ts';
import { addDays, chicagoDate, formatShortDay, formatTime } from '../src/lib/time.ts';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const ROOT = join(import.meta.dirname, '..');

const load = (dataDir, sub) =>
  Object.fromEntries(
    readdirSync(join(dataDir, sub))
      .filter((f) => f.endsWith('.json'))
      .map((f) => [f.slice(0, -5), JSON.parse(readFileSync(join(dataDir, sub, f), 'utf8'))]),
  );

/** Whole days from `from` to `to` (YYYY-MM-DD). */
const daysBetween = (from, to) => Math.round((Date.parse(`${to}T00:00Z`) - Date.parse(`${from}T00:00Z`)) / 86_400_000);

/**
 * Listings dated today..today+days (inclusive) whose `checked` is more than
 * maxAge days before today, or missing (age null). Sorted by date, then time.
 */
export function findStale({ dataDir, today, days = 3, maxAge = 14 }) {
  if (!DATE.test(today)) throw new Error(`Bad today: ${today}`);
  const end = addDays(today, days);
  const inWindow = (d) => d >= today && d <= end;

  const venues = load(dataDir, 'venues');
  const artists = load(dataDir, 'artists');
  const shows = Object.entries(load(dataDir, 'shows'))
    .filter(([, s]) => !s.placeholder && inWindow(s.date))
    .map(([id, s]) => ({ ...s, id: `shows/${id}`, venue: { id: s.venue } }));
  const weeks = Math.ceil((days + 1) / 7) + 1;
  const rules = Object.entries(load(dataDir, 'recurring')).flatMap(([id, r]) =>
    recurringDates({ ...r, skip: r.skip ?? [] }, today, weeks)
      .filter(inWindow)
      .map((date) => ({ ...r, date, id: `recurring/${id}`, artists: [], venue: { id: r.venue } })),
  );

  return [...shows, ...dedupeRecurring(shows, rules)]
    .filter((s) => (s.status ?? 'scheduled') !== 'cancelled')
    .map((s) => {
      const age = s.checked ? daysBetween(s.checked, today) : null;
      const acts = (s.artists ?? []).map((a) => artists[a]?.name ?? a);
      return {
        id: s.id,
        date: s.date,
        startTime: s.startTime,
        venueName: venues[s.venue.id]?.name ?? s.venue.id,
        names: acts.length ? acts : [s.title ?? '(no title)'],
        status: s.status ?? 'scheduled',
        checked: s.checked ?? null,
        age,
        where: [s.source?.url, s.source?.file].filter(Boolean),
      };
    })
    .filter((s) => s.age === null || s.age > maxAge)
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime) || a.id.localeCompare(b.id));
}

/** Report lines: a header, one line per item, then a count (or the fresh line). */
export function formatReport(items, { today, days, maxAge }) {
  const header = `Listings ${formatShortDay(today)} through ${formatShortDay(addDays(today, days))} not checked in over ${maxAge} days:`;
  if (!items.length) return [header, 'All upcoming listings are fresh'];
  const lines = items.map((s) => {
    const age = s.age === null ? 'never checked' : `${s.age} days`;
    const status = s.status === 'scheduled' ? '' : ` [${s.status.toUpperCase()}]`;
    const where = s.where.length ? s.where.join(' · ') : '(no source)';
    return `- ${formatShortDay(s.date)} ${formatTime(s.startTime)} | ${s.venueName} | ${s.names.join(' + ')}${status} | ${age} | ${where} | ${s.id}`;
  });
  return [header, ...lines, `${items.length} listing${items.length === 1 ? '' : 's'} to re-check.`];
}

const flag = (name, fallback) => {
  const i = process.argv.indexOf(name);
  if (i === -1) return fallback;
  const n = Number(process.argv[i + 1]);
  if (!Number.isInteger(n) || n < 0) {
    console.error(`Usage: npm run stale -- [--days N] [--max-age M] (bad ${name}: ${process.argv[i + 1]})`);
    process.exit(2);
  }
  return n;
};

if (import.meta.main) {
  const opts = { today: chicagoDate(), days: flag('--days', 3), maxAge: flag('--max-age', 14) };
  const dataDir = resolve(ROOT, process.env.SITE_DATA ?? 'data');
  for (const line of formatReport(findStale({ dataDir, ...opts }), opts)) console.log(line);
}
