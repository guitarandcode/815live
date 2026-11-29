// Venues with nothing listed coming up: no one-off show and no weekly rule
// in the next --days days (default 14). A quiet venue that used to be busy
// usually means we've stopped hearing about its shows. Read-only.
//
//   npm run gaps
//   npm run gaps -- --days 21
//
// One line per venue, busiest first (one-off shows in the 90 days before
// today, then weekly rules on file, then the most recent last show):
// venue, town, last listed show, how busy it was, where to look (the last
// show's source url, else the venue website, else the last source file).
import { addDays, chicagoDate, formatShortDay } from '../src/lib/time.ts';
import { DATA_DIR, DATE, intFlag, listingsBetween, loadData } from './lib/listings.mjs';

const USAGE = 'npm run gaps -- [--days N]';
export const BUSY_DAYS = 90;

export function findGaps({ dataDir = DATA_DIR, data = loadData(dataDir), today, days = 14 }) {
  if (!DATE.test(today)) throw new Error(`Bad today: ${today}`);
  const upcoming = new Set(
    listingsBetween(data, today, addDays(today, days))
      .filter((s) => s.status !== 'cancelled')
      .map((s) => s.venueId),
  );
  const since = addDays(today, -BUSY_DAYS);
  const shows = Object.values(data.shows).filter((s) => !s.placeholder);
  const rules = Object.values(data.recurring);

  return Object.entries(data.venues)
    .filter(([id]) => !upcoming.has(id))
    .map(([id, v]) => {
      const mine = shows.filter((s) => s.venue === id);
      const past = mine.filter((s) => s.date < today).sort((a, b) => a.date.localeCompare(b.date));
      const last = past.at(-1);
      const next = mine
        .filter((s) => s.date > addDays(today, days) && s.status !== 'cancelled')
        .sort((a, b) => a.date.localeCompare(b.date))[0];
      return {
        id,
        name: v.name,
        city: v.city,
        lastShow: last?.date ?? null,
        nextShow: next?.date ?? null,
        recentShows: past.filter((s) => s.date >= since).length,
        rules: rules.filter((r) => r.venue === id).length,
        where: last?.source?.url ?? v.website ?? last?.source?.file ?? null,
      };
    })
    .sort(
      (a, b) =>
        b.recentShows - a.recentShows ||
        b.rules - a.rules ||
        (b.lastShow ?? '').localeCompare(a.lastShow ?? '') ||
        a.name.localeCompare(b.name),
    );
}

export function formatGaps(items, { today, days }) {
  const header = `Venues with nothing listed ${formatShortDay(today)} through ${formatShortDay(addDays(today, days))}:`;
  if (!items.length) return [header, 'Every venue has something coming up'];
  const lines = items.map((v) => {
    const last = v.lastShow ? `last show ${formatShortDay(v.lastShow)}` : 'no shows on file';
    const busy = [
      `${v.recentShows} show${v.recentShows === 1 ? '' : 's'} in last ${BUSY_DAYS} days`,
      v.rules ? `${v.rules} weekly rule${v.rules === 1 ? '' : 's'} (none running)` : '',
      v.nextShow ? `next listed ${formatShortDay(v.nextShow)}` : '',
    ]
      .filter(Boolean)
      .join(', ');
    return `- ${v.name}, ${v.city} | ${last} | ${busy} | ${v.where ?? '(no source)'}`;
  });
  return [header, ...lines, `${items.length} venue${items.length === 1 ? '' : 's'} with a gap.`];
}

export const gapsOptions = (argv) => ({ today: chicagoDate(), days: intFlag(argv, '--days', 14, USAGE) });

if (import.meta.main) {
  const opts = gapsOptions(process.argv);
  for (const line of formatGaps(findGaps(opts), opts)) console.log(line);
}
