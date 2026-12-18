// Loads the collections once per build and resolves show references.
import { readFileSync } from 'node:fs';
import { getCollection, type CollectionEntry } from 'astro:content';
import { CATEGORIES, isMusic, type Category } from './categories.ts';
import { namesNotInTitle } from './names.ts';
import { DATA_DIR } from './paths.ts';
import type { SOURCE_KINDS } from './sources.ts';
import { buildNow, byStart, dedupeRecurring, listing, nightOf, recurringDates, upcoming, WEEKDAYS } from './shows.ts';
import { addDays, chicagoDate, chicagoHour, formatDay, formatShortDay, formatTime } from './time.ts';

export type Venue = CollectionEntry<'venues'>;
export type Artist = CollectionEntry<'artists'>;

export interface Show extends Omit<CollectionEntry<'shows'>['data'], 'venue' | 'artists'> {
  id: string;
  venue: Venue;
  artists: Artist[];
  /** Set on listings expanded from a recurring rule: the rule's slug. */
  recurring?: string;
  host?: string;
}

export interface Recurring extends Omit<CollectionEntry<'recurring'>['data'], 'venue'> {
  id: string;
  venue: Venue;
  /** The next dated listing (after dedupe), if any falls in the expansion window. */
  next?: Show;
}

/**
 * How far ahead weekly rules are expanded, in weeks from the build's Chicago
 * date: each rule yields at most this many dated listings, all within the
 * next 7 x RECURRING_HORIZON_WEEKS days. The daily build moves the window
 * forward. One-off shows are not limited (they keep their show pages).
 */
export const RECURRING_HORIZON_WEEKS = 8;

/**
 * Days ahead (from today, inclusive) that get a /date/YYYY-MM-DD page: the
 * recurring horizon, so no date page is missing its weekly nights. The
 * sitemap, calendar, date picker, day strip and prev/next links all stop here.
 */
export const DATE_PAGE_DAYS = RECURRING_HORIZON_WEEKS * 7;

/** Fixed for the whole build so every page agrees on "today". */
export const NOW = buildNow();

let cache: Promise<{ venues: Venue[]; artists: Artist[]; shows: Show[]; recurring: Recurring[] }> | undefined;

export function loadAll() {
  cache ??= (async () => {
    const [venues, artists, rawShows, rules] = await Promise.all([
      getCollection('venues'),
      getCollection('artists'),
      getCollection('shows'),
      getCollection('recurring'),
    ]);
    const venueById = new Map(venues.map((v) => [v.id, v]));
    const artistById = new Map(artists.map((a) => [a.id, a]));
    const adapterChecked = readAdapterChecked();
    const oneOffs = rawShows.map(
      ({ id, data }): Show => ({
        ...data,
        id,
        checked: laterDate(data.checked, adapterChecked[data.source.uid?.split(':')[0] ?? '']),
        // reference() already validated these ids at load time.
        venue: venueById.get(data.venue.id)!,
        artists: data.artists.map((a) => artistById.get(a.id)!),
      }),
    );
    const today = chicagoDate(NOW);
    // Built between midnight and 4 AM, the home page still shows last night, so
    // its weekly events are expanded too.
    const lastNight = chicagoHour(NOW) < 4 ? addDays(today, -1) : undefined;
    const expanded = rules.flatMap(({ id, data: r }) =>
      [...(lastNight ? recurringDates(r, lastNight, 1).filter((d) => d === lastNight) : []), ...recurringDates(r, today, RECURRING_HORIZON_WEEKS)].map(
        (date): Show => ({
          id: `${date}-${id}`,
          date,
          startTime: r.startTime,
          endTime: r.endTime,
          venue: venueById.get(r.venue.id)!,
          category: r.category,
          title: r.title,
          artists: [],
          cover: r.cover,
          notes: r.notes,
          status: 'scheduled',
          lineupPartial: false,
          checked: r.checked,
          source: r.source,
          placeholder: false,
          recurring: id,
          host: r.host,
        }),
      ),
    );
    const shows = [...oneOffs, ...dedupeRecurring(oneOffs, expanded)].sort(byStart);
    // Rules with nothing in the window (out of season, all skipped) are left out.
    const recurring = rules
      .map(({ id, data }): Recurring => ({
        ...data,
        id,
        venue: venueById.get(data.venue.id)!,
        next: shows.find((s) => s.recurring === id && s.date >= today),
      }))
      .filter((r) => r.next)
      .sort((a, b) => WEEKDAYS.indexOf(a.weekday) - WEEKDAYS.indexOf(b.weekday) || a.startTime.localeCompare(b.startTime));
    const byName = (a: { data: { name: string } }, b: { data: { name: string } }) =>
      a.data.name.localeCompare(b.data.name);
    return { venues: venues.sort(byName), artists: artists.sort(byName), shows, recurring };
  })();
  return cache;
}

export async function upcomingShows() {
  return upcoming((await loadAll()).shows, NOW);
}

/** What the home and category pages show, optionally for one category. */
export async function pageListing(category?: Category) {
  const { shows, recurring } = await loadAll();
  const inCat = <T extends { category: Category }>(x: T) => !category || x.category === category;
  return {
    shows: listing(shows.filter(inCat), NOW),
    weekly: recurring.filter(inCat),
  };
}

/** "Council Oak" from a note like "On the Council Oak stage." (how a venue's rooms are noted). */
export const stageOf = (show: Show) => show.notes?.match(/^On the (.+?) stage\.?$/i)?.[1];

let pageTitles: Promise<Map<string, { title: string; stage?: string }>> | undefined;

/**
 * Each show page's title (before Base adds " | 815live"; og:title uses it as
 * is): "Act at Venue, Saturday, October 31". When indexable pages would share
 * one (two sets, or two stages the same day), each colliding page adds its
 * start time, and its stage if the times match too (returned as `stage`, so
 * the page's description can name it as well). Others never change.
 * tests/build.e2e.ts fails if any two indexable pages still share a title.
 */
export function showPageTitles(): Promise<Map<string, { title: string; stage?: string }>> {
  pageTitles ??= (async () => {
    const { shows } = await loadAll();
    const base = (s: Show) => `${showTitle(s)} at ${s.venue.data.name}, ${formatDay(s.date)}`;
    const out = new Map(shows.map((s): [string, { title: string; stage?: string }] => [s.id, { title: base(s) }]));
    const groups = new Map<string, Show[]>();
    for (const s of shows.filter((s) => !s.placeholder)) groups.set(base(s), [...(groups.get(base(s)) ?? []), s]);
    for (const group of groups.values()) {
      if (group.length < 2) continue;
      for (const s of group) {
        const sameTime = group.filter((o) => o.startTime === s.startTime).length > 1;
        const stage = (sameTime && stageOf(s)) || undefined;
        out.set(s.id, { title: `${base(s)}, ${formatTime(s.startTime)}${stage ? `, ${stage} stage` : ''}`, stage });
      }
    }
    return out;
  })();
  return pageTitles;
}

/** Music first, then the rest. Order within each is kept. */
export function splitMusic<T extends { category: Category }>(list: T[]): { music: T[]; other: T[] } {
  return { music: list.filter((x) => isMusic(x.category)), other: list.filter((x) => !isMusic(x.category)) };
}

/** Upcoming listing count per category (all expanded recurring instances included). */
export async function categoryCounts(): Promise<Record<Category, number>> {
  const counts = Object.fromEntries(CATEGORIES.map((c) => [c, 0])) as Record<Category, number>;
  for (const s of await upcomingShows()) counts[s.category]++;
  return counts;
}

/** "Headliner with Opener, Opener" */
export function billTitle(show: Show): string {
  const [head, ...rest] = show.artists.map((a) => a.data.name);
  return rest.length ? `${head} with ${rest.join(', ')}` : (head ?? '');
}

/**
 * The line-up under a titled show, minus acts the title already names
 * ("Mana Kintorso (Black Wednesday)" doesn't repeat Mana Kintorso); empty
 * when the title names them all. See names.ts.
 */
export const lineupBesideTitle = (show: Show) =>
  namesNotInTitle(show.title, show.artists.map((a) => a.data.name)).join(', ');

/** The show's own title when it has one, otherwise its bill. */
export const showTitle = (show: Show) => show.title ?? billTitle(show);

/** Calendar date the show ends on; an end time before the start means after midnight. */
export function endDate(show: Show): string {
  return show.endTime && show.endTime < show.startTime ? addDays(show.date, 1) : show.date;
}

/**
 * Dates each ingest adapter last ran clean (<data>/ingest/checked.json). Its
 * shows were checked that day even if their files didn't change.
 */
function readAdapterChecked(): Record<string, string> {
  try {
    return JSON.parse(readFileSync(`${DATA_DIR}/ingest/checked.json`, 'utf8'));
  } catch {
    return {};
  }
}

const laterDate = (a: string, b?: string) => (b && b > a ? b : a);

type SourceLink = { url: string; kind: (typeof SOURCE_KINDS)[number] };

/**
 * The source to link: the closest of source and source.also (venue, act or
 * presenter before a roundup), else the venue's own site as a fallback.
 */
export function bestSource(show: Show): (SourceLink & { label: string; fallback: boolean }) | undefined {
  const { url, kind, also } = show.source;
  const all = [...(url && kind ? [{ url, kind }] : []), ...also];
  const best = all.find((s) => s.kind !== 'roundup') ?? all[0];
  if (best) return { ...best, label: sourceLabel(best.url), fallback: false };
  const site = show.venue.data.website;
  return site ? { url: site, kind: 'venue', label: sourceLabel(site), fallback: true } : undefined;
}

/** "Facebook event", "cahootsrockford.com" */
function sourceLabel(url: string): string {
  const u = new URL(url);
  const host = u.host.replace(/^(www|m)\./, '');
  if (host === 'facebook.com' || host === 'fb.me') return u.pathname.startsWith('/events/') ? 'Facebook event' : 'Facebook post';
  if (host === 'instagram.com') return 'Instagram post';
  return host;
}

export const REPORT_EMAIL = 'shows@815live.com';

/** mailto for "Report a change", with the listing named and linked. */
export function reportHref(show: Show, site: URL): string {
  const what = `${showTitle(show)} at ${show.venue.data.name}, ${formatShortDay(show.date)}`;
  const body = `Listing: ${new URL(`/shows/${show.id}`, site)}\n\nWhat changed:\n`;
  return `mailto:${REPORT_EMAIL}?subject=${encodeURIComponent(`Change: ${what}`)}&body=${encodeURIComponent(body)}`;
}

/** null = free, undefined = unknown. */
export function coverLabel(cover: number | null | undefined): string | undefined {
  if (cover === undefined) return undefined;
  if (cover === null || cover === 0) return 'Free';
  return `$${Number.isInteger(cover) ? cover : cover.toFixed(2)}`;
}

/** Every date with a date page, today first. */
export function datePageDates(): string[] {
  const today = chicagoDate(NOW);
  return Array.from({ length: DATE_PAGE_DAYS }, (_, i) => addDays(today, i));
}

/**
 * Where a link to a day goes: /tonight and /tomorrow for the build's first
 * two days (so those pages, not the date pages, collect the links), its date
 * page otherwise. Links carry data-day-link; Base's inline script repeats this
 * for the visitor's own night.
 */
export function dayHref(date: string): string {
  const today = chicagoDate(NOW);
  return date === today ? '/tonight' : date === addDays(today, 1) ? '/tomorrow' : `/date/${date}`;
}

export function hasDatePage(date: string): boolean {
  const today = chicagoDate(NOW);
  return date >= today && date < addDays(today, DATE_PAGE_DAYS);
}

/** All listings (one-off and recurring) on each date page's night (the 4 AM rule applies), soonest first. */
export async function showsByDate(): Promise<Map<string, Show[]>> {
  const { shows } = await loadAll();
  const byDate = new Map(datePageDates().map((d): [string, Show[]] => [d, []]));
  for (const s of shows) byDate.get(nightOf(s))?.push(s);
  return byDate;
}
