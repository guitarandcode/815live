// RPL Nordlof Center: concerts in the Rockford Public Library's arts center
// (mostly Crossroads Blues Society's Music Off the Rock series). Source: the
// library's RSS feed filtered to the Nordlof Center (location 930). The library
// asked us to use it instead of its calendar feed (2026-12-27), so nothing here
// may request the old one; read at most once a day (run.ts, oncePerDay). The
// link says "days":1, but the feed lists about a year ahead (50 events).
// It has no event types, so music is picked by keywords and everything skipped
// is logged. Library times are often door times; a hand-entered show
// on the same date (usually from the presenter) wins and the mismatch is logged.
import { emptySourceError, fetchResponse } from '../lib/http.ts';
import { decode } from '../lib/html.ts';
import { matchArtist } from '../lib/artists.ts';
import { deferToHandEntered, type IngestedShow } from '../lib/store.ts';

export const id = 'rpl-nordlof';
const VENUE = 'rpl-nordlof-center';
export const oncePerDay = true;
// The exact link the library gave us.
export const FEED =
  'https://rockford.libnet.info/feeds?data=eyJmZWVkVHlwZSI6InJzcyIsImZpbHRlcnMiOnsibG9jYXRpb24iOlsiOTMwIl0sImFnZXMiOlsiYWxsIl0sInR5cGVzIjpbImFsbCJdLCJ0YWdzIjpbXSwidGVybSI6IiIsImRheXMiOjF9fQ==';

export interface FeedEvent {
  /** The number in the event page's address. */
  uid: string;
  url: string;
  summary: string;
  description: string;
  /** Chicago date and HH:MM; missing when the feed's date line can't be read. */
  start?: { date: string; time: string };
  endTime?: string;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WHEN = /^\w+day, (\w+) (\d{1,2}),? (\d{4}) (\d{1,2}):(\d{2})([ap])m(?: - (\d{1,2}):(\d{2})([ap])m)?/i;
const clock = (h: string, m: string, half: string) =>
  `${String((Number(h) % 12) + (half.toLowerCase() === 'p' ? 12 : 0)).padStart(2, '0')}:${m}`;

/**
 * The feed's items. Times come from the description's first line ("Saturday,
 * January 30 2027 5:00pm - 10:00pm"): pubDate has the same local start time but
 * labels it +0000, and has no end.
 */
export function parseFeed(xml: string): FeedEvent[] {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].flatMap(([, item]) => {
    const get = (tag: string) => {
      const raw = item.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`))?.[1].trim() ?? '';
      const cdata = raw.match(/^<!\[CDATA\[([\s\S]*)\]\]>$/);
      return decode(cdata ? cdata[1] : raw).trim();
    };
    const url = get('link');
    const uid = url.match(/\/event\/(\d+)$/)?.[1];
    if (!uid) return [];
    const [when, ...rest] = get('description').split('\n');
    const m = when.match(WHEN);
    const month = m ? MONTHS.indexOf(m[1]) + 1 : 0;
    return [{
      uid,
      url,
      summary: get('title'),
      description: rest.join('\n').trim(),
      ...(m && month && {
        start: { date: `${m[3]}-${String(month).padStart(2, '0')}-${m[2].padStart(2, '0')}`, time: clock(m[4], m[5], m[6]) },
        ...(m[7] && { endTime: clock(m[7], m[8], m[9]) }),
      }),
    }];
  });
}

const NOT_MUSIC = /\b(film|screening|movie|workshops?|game|gaming|slam|poetry|class|creative jam|tournament|rumble)\b/i;
const MUSIC = /\b(music off the rock|crossroads blues|concerts?|blues|jazz|band|trio|quartet|orchestra|choir|recital|symphony)\b/i;
const SERIES = /\b(music off the rock|crossroads blues)\b/i;

export function isMusic(ev: Pick<FeedEvent, 'summary' | 'description'>): boolean {
  const text = `${ev.summary}\n${ev.description}`;
  return !NOT_MUSIC.test(ev.summary) && MUSIC.test(text);
}

/** "Anthony Geraci: Where Were You" -> Anthony Geraci (the rest is an album or tour name). */
export const actsOf = (summary: string) =>
  summary
    .replace(/:.*$/, '')
    .split(/\s+with\s+/i)
    .map((s) => s.trim())
    .filter(Boolean);

export function toShow(ev: FeedEvent & { start: { date: string; time: string } }): IngestedShow {
  const artists = actsOf(ev.summary).map((a) => matchArtist(a));
  const text = `${ev.summary}\n${ev.description}`;
  return {
    id: `${ev.start.date}-rpl-nordlof-${artists[0].slug}`,
    uid: `${id}:${ev.uid}:${ev.start.date}T${ev.start.time}`,
    date: ev.start.date,
    startTime: ev.start.time,
    ...(ev.endTime && ev.endTime > ev.start.time && { endTime: ev.endTime }),
    venue: VENUE,
    category: 'live-music',
    ...(SERIES.test(text) && { title: 'Music Off The Rock' }),
    artists: artists.map((a) => ({ slug: a.slug, name: a.name })),
    ...(/\bfree\b/i.test(text) && { cover: null }),
    sourceUrl: ev.url,
  };
}

export interface RunResult {
  /** Newest event date the source lists, past or not (npm run quiet). */
  newest?: string;
  refetched: Map<string, IngestedShow[]>;
  alive: Set<string>;
  state: Record<string, string>;
  log: string[];
}

/** The feed is one request, so every run re-reads everything; no state. */
export async function run(_state: Record<string, string>, today: string): Promise<RunResult> {
  const feed = await fetchResponse(FEED);
  const events = parseFeed(feed.text);
  if (events.length === 0) throw emptySourceError('feed had no events', feed);
  const refetched = new Map<string, IngestedShow[]>();
  const log: string[] = [`${events.length} Nordlof Center events in feed`];
  const skipped = new Set<string>();
  for (const ev of events) {
    const { start } = ev;
    if (start && start.date < today) continue;
    if (/\bcancell?ed\b/i.test(ev.summary) || !isMusic(ev)) {
      skipped.add(ev.summary);
      refetched.set(ev.uid, []);
      continue;
    }
    if (!start) {
      log.push(`WARN ${ev.url}: can't read the date of "${ev.summary}"`); // an existing listing stays as it is
      continue;
    }
    for (const a of actsOf(ev.summary).map((a) => matchArtist(a)))
      if (!a.existing && a.near.length) log.push(`ASK ${ev.uid}: "${a.name}" is new; same as ${a.near.join(', ')}?`);
    refetched.set(ev.uid, deferToHandEntered([toShow({ ...ev, start })], log));
  }
  if (skipped.size) log.push(`not music: ${[...skipped].join('; ')}`);
  return { refetched, alive: new Set(events.map((e) => e.uid)), state: {}, log, newest: events.flatMap((e) => e.start?.date ?? []).sort().at(-1) };
}
