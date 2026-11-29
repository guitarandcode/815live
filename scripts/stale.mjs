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
import { addDays, chicagoDate, formatShortDay, formatTime } from '../src/lib/time.ts';
import { DATA_DIR, DATE, daysBetween, intFlag, listingsBetween, loadData } from './lib/listings.mjs';

const USAGE = 'npm run stale -- [--days N] [--max-age M]';

/**
 * Listings dated today..today+days (inclusive) whose `checked` is more than
 * maxAge days before today, or missing (age null). Sorted by date, then time.
 */
export function findStale({ dataDir = DATA_DIR, data = loadData(dataDir), today, days = 3, maxAge = 14 }) {
  if (!DATE.test(today)) throw new Error(`Bad today: ${today}`);
  return listingsBetween(data, today, addDays(today, days))
    .filter((s) => s.status !== 'cancelled')
    .map((s) => ({ ...s, age: s.checked ? daysBetween(s.checked, today) : null }))
    .filter((s) => s.age === null || s.age > maxAge);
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

export const staleOptions = (argv) => ({
  today: chicagoDate(),
  days: intFlag(argv, '--days', 3, USAGE),
  maxAge: intFlag(argv, '--max-age', 14, USAGE),
});

if (import.meta.main) {
  const opts = staleOptions(process.argv);
  for (const line of formatReport(findStale(opts), opts)) console.log(line);
}
