// One night, laid out by type: the groups, start times and rows that the home
// page, /tonight, /tomorrow, /this-weekend and the date pages all share.
// Counts come from the same rows the pages print, so they can't disagree.
import { mergeSlots, slotTimes } from '../../scripts/social/lineup.mjs';
import { MUSIC_CATEGORIES, type Category } from './categories.ts';
import { byStart, nightOf } from './shows.ts';
import { formatTime } from './time.ts';

/** A type's bar and the categories under it. */
export interface GroupDef {
  id: string;
  label: string;
  categories: readonly Category[];
}

/** Page order. 'music' holds live music, DJ nights and open mics. */
export const GROUPS: GroupDef[] = [
  { id: 'music', label: 'Music', categories: MUSIC_CATEGORIES },
  { id: 'karaoke', label: 'Karaoke', categories: ['karaoke'] },
  { id: 'bingo', label: 'Bingo', categories: ['bingo'] },
  { id: 'trivia', label: 'Trivia', categories: ['trivia'] },
  { id: 'comedy', label: 'Comedy', categories: ['comedy'] },
  { id: 'other', label: 'Other', categories: ['other'] },
];

/** What the layout needs to know about a show (data.ts Show fits). */
export interface NightShow {
  id: string;
  date: string;
  startTime: string;
  category: Category;
  status: string;
  title?: string;
  venue: { id: string };
  artists: { data: { name: string } }[];
}

export interface Row<T extends NightShow> {
  /** The act's first slot: what the row shows and links to. */
  show: T;
  /** Its other start times, "9" or "12:30 AM", each with that slot's own show. */
  also: { show: T; time: string }[];
}

export interface Group<T extends NightShow> {
  id: string;
  label: string;
  count: number;
  times: { start: string; rows: Row<T>[] }[];
}

const actOf = (s: NightShow) => s.artists.map((a) => a.data.name).join(' + ') || s.title;

/**
 * One row per act per venue per night (scripts/social/lineup.mjs, the rule the
 * social images use). A cancelled or postponed slot keeps its own row, so its
 * label never lands on a set that's still on.
 */
export function mergeRows<T extends NightShow>(shows: T[]): Row<T>[] {
  const slots = [...shows].sort(byStart).map((show) => ({
    show,
    act: `${actOf(show)} ${show.status === 'scheduled' ? '' : show.status}`,
    venue: show.venue.id,
    date: show.date,
    startTime: show.startTime,
  }));
  return mergeSlots(slots, nightOf).map((m: { slots: typeof slots }) => {
    const first = m.slots[0].show;
    const seen = new Set([first.startTime]);
    const also = m.slots.slice(1).flatMap(({ show }) => {
      if (seen.has(show.startTime)) return []; // two stages at once
      seen.add(show.startTime);
      const sameHalf = show.startTime < '12:00' === first.startTime < '12:00';
      return [{ show, time: sameHalf ? slotTimes([show.startTime]).replace(/^at /, '') : formatTime(show.startTime) }];
    });
    return { show: first, also };
  });
}

/** A night's shows as groups in page order; types with nothing on are left out. */
export function groupNight<T extends NightShow>(shows: T[], groups: GroupDef[] = GROUPS): Group<T>[] {
  return groups.flatMap(({ id, label, categories }) => {
    const rows = mergeRows(shows.filter((s) => categories.includes(s.category)));
    if (!rows.length) return [];
    const times: Group<T>['times'] = [];
    for (const row of rows) {
      const last = times.at(-1);
      if (last?.start === row.show.startTime) last.rows.push(row);
      else times.push({ start: row.show.startTime, rows: [row] });
    }
    return [{ id, label, count: rows.length, times }];
  });
}

/** Rows a night prints: the number behind every "N events". */
export const rowCount = (shows: NightShow[]) => groupNight(shows).reduce((n, g) => n + g.count, 0);

export const eventCount = (n: number) => `${n} ${n === 1 ? 'event' : 'events'}`;
