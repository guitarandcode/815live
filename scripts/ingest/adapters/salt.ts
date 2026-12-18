// SALT. (Spring Creek Rd, Rockford): live music Fridays and Saturdays, 6–8 PM.
// The site is WordPress/Elementor with no calendar feed. /events/ has an
// "Upcoming Artists:" list, one line per night: "Friday, November 6th >>
// Trio Salata". Lines carry no year, so each date gets the year (last, this
// or next) whose weekday matches the line, nearest to today.
// The list is often a month behind; when every line is past, nothing is
// listed and the recurring Friday/Saturday rules (data/recurring/salt-*)
// cover those nights. A named act on a night hides the rule (recurring dedupe).
import { matchArtist } from '../lib/artists.ts';
import { textLines } from '../lib/html.ts';
import { emptySourceError, fetchResponse } from '../lib/http.ts';
import { deferToHandEntered, type IngestedShow } from '../lib/store.ts';
import { weekday } from '../../../src/lib/time.ts';

export const id = 'salt';
const VENUE = 'salt';
export const URL_EVENTS = 'https://www.saltrockford.com/events/';
const GROUP = 'events';

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const LINE = /^(sun|mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?)[a-z]*\.?,?\s+([a-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s*(?:>>|»|–|—|-|:)\s*(.+)$/i;

export interface Night { date: string; act: string; line: string }

const pad = (n: number) => String(n).padStart(2, '0');
const dayIndex = (s: string) => DAYS.findIndex((d) => d.startsWith(s.toLowerCase().slice(0, 3)));

/**
 * The year whose weekday matches, nearest to today and within 200 days of it;
 * null otherwise (a weekday typo shouldn't land a night in another year).
 */
export function resolveDate(month: number, day: number, wd: number, today: string): string | null {
  const y0 = Number(today.slice(0, 4));
  const cands = [y0 - 1, y0, y0 + 1]
    .map((y) => `${y}-${pad(month)}-${pad(day)}`)
    .filter((d) => weekday(d) === wd);
  const dist = (d: string) => Math.abs(Date.parse(d) - Date.parse(today));
  return cands.filter((d) => dist(d) <= 200 * 86_400_000).sort((a, b) => dist(a) - dist(b))[0] ?? null;
}

/** "6–8 PM" from the page's "Fridays & Saturdays | 6–8 PM" line, as 24h times. */
export function parseHours(lines: string[]): { start: string; end: string } {
  for (const l of lines) {
    const m = l.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*[–—-]\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i);
    if (!m || !/fri|sat/i.test(l)) continue;
    const to24 = (h: string, min: string | undefined, ap: string) => `${pad((Number(h) % 12) + (ap.toLowerCase() === 'pm' ? 12 : 0))}:${min ?? '00'}`;
    return { start: to24(m[1], m[2], m[3] ?? m[6]), end: to24(m[4], m[5], m[6]) };
  }
  return { start: '18:00', end: '20:00' };
}

/**
 * The page still has its live-music section (the "Fridays & Saturdays | 6–8 PM"
 * line). Salt sometimes takes the "Upcoming Artists" list down entirely
 * (2026-12-15); that's a quiet stretch, not a broken page.
 */
export function hasLiveMusicSection(lines: string[]): boolean {
  return lines.some((l) => /fridays?\s*(?:&|and)\s*saturdays?/i.test(l) && /\d\s*(?:am|pm)/i.test(l));
}

export function parseNights(lines: string[], today: string, log: string[]): Night[] {
  const out: Night[] = [];
  for (const line of lines) {
    const m = line.match(LINE);
    if (!m) continue;
    const month = MONTHS.findIndex((x) => x.startsWith(m[2].toLowerCase().slice(0, 3))) + 1;
    const wd = dayIndex(m[1]);
    if (month < 1 || wd < 0) continue;
    const date = resolveDate(month, Number(m[3]), wd, today);
    if (!date) { log.push(`WARN no year makes "${line}" fall on that weekday`); continue; }
    out.push({ date, act: m[4].trim(), line });
  }
  return out;
}

export async function run(_state: Record<string, unknown>, today: string) {
  const page = await fetchResponse(URL_EVENTS);
  const lines = textLines(page.text);
  const log: string[] = [];
  const nights = parseNights(lines, today, log);
  if (!nights.length && hasLiveMusicSection(lines)) {
    // Nothing reparsed, page still alive: already-listed shows are kept and
    // the recurring Friday/Saturday rules cover the open nights.
    log.push('no acts posted on /events/ (live-music section still there); recurring rules cover those nights');
    return { refetched: new Map<string, IngestedShow[]>(), alive: new Set([GROUP]), state: {}, log };
  }
  if (!nights.length) throw emptySourceError('no "Weekday, Month Nth >> Act" lines on /events/', page);
  const hours = parseHours(lines);
  const upcoming = nights.filter((n) => n.date >= today);
  log.push(`${nights.length} nights listed, ${upcoming.length} upcoming (latest ${nights.map((n) => n.date).sort().at(-1)})`);
  if (!upcoming.length) log.push('page not updated for upcoming weekends yet; recurring rules cover them');
  const shows: IngestedShow[] = upcoming.map((n) => {
    const a = matchArtist(n.act);
    if (!a.existing && a.near.length) log.push(`ASK "${a.name}" is new; same as ${a.near.join(', ')}?`);
    return {
      id: `${n.date}-salt-${a.slug}`,
      uid: `${id}:${GROUP}:${n.date}`,
      date: n.date,
      startTime: hours.start,
      endTime: hours.end,
      venue: VENUE,
      category: 'live-music',
      ...(weekday(n.date) === 5 && { title: 'Jazz Friday' }),
      artists: [{ slug: a.slug, name: a.name }],
      sourceUrl: URL_EVENTS,
    };
  });
  return { refetched: new Map([[GROUP, deferToHandEntered(shows, log)]]), alive: new Set([GROUP]), state: {}, log, newest: nights.map((n) => n.date).sort().at(-1) };
}
