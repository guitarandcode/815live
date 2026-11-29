// Shared, read-only access to data/ for the listing-health scripts (stale,
// gaps, recurring, kevin, check). Listings are expanded the way the site
// shows them: one-offs plus weekly rules (months, skip list), with a rule's
// week dropped when a one-off sits at the same venue within two hours.
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { dedupeRecurring, nightOf, recurringDates } from '../../src/lib/shows.ts';
import { addDays } from '../../src/lib/time.ts';

export const ROOT = resolve(import.meta.dirname, '..', '..');
export const DATA_DIR = resolve(ROOT, process.env.SITE_DATA ?? 'data');
export const SOURCES_DIR = join(process.env.HOME ?? '', '815live-sources');
export const DATE = /^\d{4}-\d{2}-\d{2}$/;

const loadDir = (dataDir, sub) =>
  Object.fromEntries(
    readdirSync(join(dataDir, sub))
      .filter((f) => f.endsWith('.json'))
      .map((f) => [f.slice(0, -5), JSON.parse(readFileSync(join(dataDir, sub, f), 'utf8'))]),
  );

/** { venues, artists, shows, recurring }, each keyed by file slug. */
export const loadData = (dataDir = DATA_DIR) => ({
  venues: loadDir(dataDir, 'venues'),
  artists: loadDir(dataDir, 'artists'),
  shows: loadDir(dataDir, 'shows'),
  recurring: loadDir(dataDir, 'recurring'),
});

/** Whole days from `from` to `to` (YYYY-MM-DD); negative when `to` is earlier. */
export const daysBetween = (from, to) =>
  Math.round((Date.parse(`${to}T00:00Z`) - Date.parse(`${from}T00:00Z`)) / 86_400_000);

/** A flat view of one listing, with display names resolved from venues/artists. */
const view = (data, s) => {
  const acts = (s.artists ?? []).map((a) => data.artists[a]?.name ?? a);
  return {
    id: s.id,
    date: s.date,
    startTime: s.startTime,
    venueId: s.venue.id,
    venueName: data.venues[s.venue.id]?.name ?? s.venue.id,
    category: s.category ?? 'live-music',
    title: s.title,
    acts,
    names: acts.length ? acts : [s.title ?? '(no title)'],
    status: s.status ?? 'scheduled',
    recurring: s.id.startsWith('recurring/'),
    checked: s.checked ?? null,
    source: s.source ?? {},
    where: [s.source?.url, s.source?.file].filter(Boolean),
  };
};

/**
 * Listings dated start..end (inclusive), as the site would show them, sorted
 * by date and time. Placeholders are left out; cancelled shows are kept
 * (check `status`).
 */
export function listingsBetween(data, start, end) {
  const inRange = (d) => d >= start && d <= end;
  const shows = Object.entries(data.shows)
    .filter(([, s]) => !s.placeholder && inRange(s.date))
    .map(([id, s]) => ({ ...s, id: `shows/${id}`, venue: { id: s.venue } }));
  const weeks = Math.ceil((daysBetween(start, end) + 1) / 7) + 1;
  const rules = Object.entries(data.recurring).flatMap(([id, r]) =>
    recurringDates({ ...r, skip: r.skip ?? [] }, start, weeks)
      .filter(inRange)
      .map((date) => ({ ...r, date, id: `recurring/${id}`, artists: [], venue: { id: r.venue } })),
  );
  return [...shows, ...dedupeRecurring(shows, rules)]
    .map((s) => view(data, s))
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime) || a.id.localeCompare(b.id));
}

/** Listings for one night (runs to 4 AM the next morning), like `npm run listings`. */
export const listingsForNight = (data, night) =>
  listingsBetween(data, night, addDays(night, 1)).filter((s) => nightOf(s) === night);

/** Reads `--name N` as a non-negative integer, or exits with usage. */
export function intFlag(argv, name, fallback, usage) {
  const i = argv.indexOf(name);
  if (i === -1) return fallback;
  const n = Number(argv[i + 1]);
  if (!Number.isInteger(n) || n < 0) {
    console.error(`Usage: ${usage} (bad ${name}: ${argv[i + 1]})`);
    process.exit(2);
  }
  return n;
}

/** Reads `--name YYYY-MM-DD`, or undefined; exits with usage on a bad date. */
export function dateFlag(argv, name, usage) {
  const i = argv.indexOf(name);
  if (i === -1) return undefined;
  const d = argv[i + 1];
  if (!DATE.test(d ?? '')) {
    console.error(`Usage: ${usage} (bad ${name}: ${d})`);
    process.exit(2);
  }
  return d;
}
