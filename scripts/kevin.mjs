// Cross-checks a pasted copy of Kevin's "Rockford's Local Music Scene" daily
// post against our listings for that night. Read-only: every result is a
// lead to verify, never something to write into data/ (CLAUDE.md: his list
// has errors and never overrides a venue's own source).
//
//   npm run kevin -- path/to/post.txt
//   npm run kevin -- path/to/post.txt --date 2026-11-28   # when the header has no date
//
// The date comes from the header ("... on this SATURDAY 11/28."), with the
// year that puts it nearest today and the weekday checked. Lines look like
//   *  Act @ Venue (7:00)
//   *  Act @ Venue in Town (8:00)
//   *  (CANCELED) Act @ Venue (7:00)
//   *  Act A (6:30), Act B (7:20) @ Venue (6:00)
// Times are PM unless they say AM. A leading "(next Saturday)" or other
// parenthetical (anything but CANCELED) means not tonight: skipped. Lines
// that name no act or activity ("Stop in tonight @ X", "Free Pool @ Y") are
// filler and skipped.
//
// Venues match on data/aliases.json (Kevin's names -> our slugs) first, then
// a venue's name or `aliases`, then fuzzily (his name's main words all in
// one venue's name). Anything else is listed under "Unknown venues".
//
// Groups printed:
//   1. CANCELED by Kevin but still active for us
//   2. Live music he has that we don't (new act, or new venue)
//   3. Same venue, different act or time (possible conflict)
//   4. Karaoke/DJ/trivia/bingo/open mic/comedy he has at venues we track
//      but don't list that night
//   plus Unknown venues.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { namesOverlap, normName } from '../src/lib/names.ts';
import { chicagoDate, formatDay, formatTime, weekday } from '../src/lib/time.ts';
import { WEEKDAYS } from '../src/lib/shows.ts';
import { DATA_DIR, dateFlag, daysBetween, listingsForNight, loadData } from './lib/listings.mjs';

const USAGE = 'npm run kevin -- path/to/post.txt [--date YYYY-MM-DD]';
export const KEVIN_MARK = /^\s*Here's the daily post cued up/i;
/** How far apart his time and ours can be and still agree. */
export const TIME_SLACK_MINUTES = 30;

// ---------- parsing ----------

const ACTIVITY = [
  ['karaoke', /\bkaraoke\b/i],
  ['dj', /\bdj'?s?\b|\bdjs\b/i],
  ['trivia', /\btrivia\b|name that tune/i],
  ['bingo', /\bbingo\b/i],
  ['open-mic', /\bopen (mic|stage|jam)\b|\bjam session\b/i],
  ['comedy', /\bcomedy\b|\bcomedian\b/i],
];
const activityOf = (text) => ACTIVITY.find(([, re]) => re.test(text))?.[0];

// Filler in the live-music section (the other section needs an activity word).
const FILLER =
  /^(stop in|stop by|come (on )?(in|out|down|by)|relax|have (some )?fun|fun times|always|cool and fun|groovy|hot slots|see all|free (pool|darts)|saturday night is|it'?s .* night|dancing tonight|open (today|tonight))/i;

const TIME = /^(\d{1,2})(?::(\d{2}))?\s*([ap]\.?m\.?)?$/i;

/** '7:00' -> '19:00' (PM unless AM is written); '12:00' -> '12:00'. Null if not a time. */
export function parseTime(text) {
  const m = TIME.exec(text.trim());
  if (!m) return null;
  let h = Number(m[1]);
  const min = m[2] ?? '00';
  const ampm = m[3]?.[0]?.toLowerCase();
  if (h > 23 || Number(min) > 59) return null;
  if (ampm === 'a') h = h === 12 ? 0 : h;
  else if (h >= 1 && h <= 11) h += 12;
  return `${String(h).padStart(2, '0')}:${min}`;
}

/** { weekday: 'saturday', month: 11, day: 28 } from the header, or null. */
export function parseHeaderDate(text) {
  const m = /\b(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\s+(\d{1,2})\/(\d{1,2})\b/i.exec(text);
  return m ? { weekday: m[1].toLowerCase(), month: Number(m[2]), day: Number(m[3]) } : null;
}

/**
 * The YYYY-MM-DD within six months of `today` for a header date, or an error
 * when its weekday doesn't match (a typo; never jump to another year for it).
 */
export function resolveHeaderDate(header, today) {
  const year = Number(today.slice(0, 4));
  const pad = (n) => String(n).padStart(2, '0');
  const candidates = [year - 1, year, year + 1]
    .map((y) => `${y}-${pad(header.month)}-${pad(header.day)}`)
    .filter((d) => !Number.isNaN(Date.parse(`${d}T00:00Z`)) && Math.abs(daysBetween(today, d)) <= 183)
    .filter((d) => WEEKDAYS[weekday(d)] === header.weekday)
    .sort((a, b) => Math.abs(daysBetween(today, a)) - Math.abs(daysBetween(today, b)));
  if (!candidates.length) {
    return { error: `header says ${header.weekday} ${header.month}/${header.day}, but ${header.month}/${header.day} within six months of ${today} isn't a ${header.weekday}` };
  }
  return { date: candidates[0] };
}

/** One line of the post, or null for headers, hashtags and other non-entries. */
export function parseLine(raw, section = 'live') {
  const line = raw.replace(/^\s*[*•·-]\s*/, '').trim();
  const at = line.lastIndexOf('@');
  if (at < 1 || !/^\s*[*•·-]/.test(raw)) return null;
  let actText = line.slice(0, at).trim();
  let venueText = line.slice(at + 1).trim();

  // Trailing "(7:00)" or "(All Day)" on the venue side.
  let time = null;
  const tail = /\s*\(([^)]*)\)\s*$/.exec(venueText);
  if (tail) {
    time = parseTime(tail[1]);
    venueText = venueText.slice(0, tail.index).trim();
  }
  let town = null;
  const inTown = /\s+in\s+([A-Z][A-Za-z.' ]+)$/.exec(venueText);
  if (inTown) {
    town = inTown[1].trim();
    venueText = venueText.slice(0, inTown.index).trim();
  }
  venueText = venueText.replace(/^the famed\s+/i, '');

  // A leading "(CANCELED)" cancels; any other leading parenthetical means not tonight.
  let canceled = false;
  let skip = null;
  const lead = /^\(([^)]*)\)\s*/.exec(actText);
  if (lead) {
    if (/cancel/i.test(lead[1])) {
      canceled = true;
      actText = actText.slice(lead[0].length).trim();
    } else {
      skip = `not tonight: (${lead[1]})`;
    }
  }

  // Several acts with their own times: "A (6:30), B (7:20)". Otherwise the
  // act text stays whole ("Wait, What?" is one act); commas split it only
  // as extra candidates for matching.
  let acts;
  const timed = [...actText.matchAll(/([^(),][^()]*?)\s*\(([^)]*)\)\s*(?:,|$)/g)];
  if (timed.length > 1 || (timed.length === 1 && timed[0][0].length === actText.length)) {
    acts = timed.map((m) => ({ name: m[1].replace(/^[,\s]+/, '').trim(), time: parseTime(m[2]) })).filter((a) => a.name);
  } else {
    acts = [{ name: actText.replace(/\s+/g, ' '), time: null }];
  }

  const activity = activityOf(actText);
  const category = activity ?? (section === 'live' ? 'live-music' : null);
  if (!skip && (!category || (!activity && FILLER.test(actText)))) skip = 'filler';
  return { raw: raw.trim(), section, actText, acts, venueText, town, time, canceled, category, skip };
}

/** Section headers look like " ...... Live Music ...... " and "...... Karaoke/Open Mic/DJ's ......". */
const sectionOf = (line) => {
  if (!/\.{3,}/.test(line) || /@/.test(line)) return null;
  return /live music/i.test(line) ? 'live' : 'other';
};

/** { header: {weekday, month, day} | null, entries: [...] } */
export function parseKevin(text) {
  const lines = text.split(/\r?\n/);
  const header = parseHeaderDate(lines.find((l) => KEVIN_MARK.test(l)) ?? lines[0] ?? '');
  let section = 'live';
  const entries = [];
  for (const raw of lines) {
    const s = sectionOf(raw);
    if (s) {
      section = s;
      continue;
    }
    const e = parseLine(raw, section);
    if (e) entries.push(e);
  }
  return { header, entries };
}

// ---------- venue matching ----------

const STOP = new Set(['the', 'and', 'at', 'in', 'of', 'on', 'bar', 'grill', 'pub', 'tavern', 'lounge', 'club', 'cafe', 'restaurant', 'co', 'company']);

/** 'Benny's @ Nest' -> 'bennys at nest'; 'The Mill Saloon' -> 'mill saloon'. */
export const venueKey = (s) =>
  normName(s.replace(/['’]/g, '').replace(/@/g, ' at ')).replace(/^the /, '');

const coreWords = (s, cities) => {
  const words = venueKey(s).split(' ').filter((w) => w && !STOP.has(w));
  const noCity = words.filter((w) => !cities.has(w));
  return noCity.length ? noCity : words;
};

/** Returns a matcher: Kevin's venue text -> { id } | { ambiguous: [ids] } | null. */
export function venueMatcher(venues, aliases = {}) {
  const cities = new Set(Object.values(venues).flatMap((v) => venueKey(v.city ?? '').split(' ')));
  const aliasKeys = new Map(Object.entries(aliases).map(([k, id]) => [venueKey(k), id]));
  const names = Object.entries(venues).flatMap(([id, v]) => [v.name, ...(v.aliases ?? [])].map((n) => ({ id, key: venueKey(n), core: coreWords(n, cities) })));
  return (text) => {
    const key = venueKey(text);
    if (!key) return null;
    if (aliasKeys.has(key)) return { id: aliasKeys.get(key) };
    const exact = new Set(names.filter((n) => n.key === key).map((n) => n.id));
    if (exact.size === 1) return { id: [...exact][0] };
    const core = coreWords(text, cities);
    const fuzzy = new Set(names.filter((n) => core.length && core.every((w) => n.core.includes(w))).map((n) => n.id));
    if (fuzzy.size === 1) return { id: [...fuzzy][0] };
    if (fuzzy.size > 1) return { ambiguous: [...fuzzy].sort() };
    return null;
  };
}

// ---------- comparison ----------

const minutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
/** Minutes apart on a night that runs past midnight ('01:00' is after '23:00'). */
const apart = (a, b) => {
  const m = (t) => (t < '04:00' ? minutes(t) + 1440 : minutes(t));
  return Math.abs(m(a) - m(b));
};

/** Names to try for one of his entries: the whole act text, each act, comma pieces. */
const candidates = (e) => [
  ...new Set([e.actText, ...e.acts.map((a) => a.name), ...e.actText.split(/,\s+|\s+with\s+/i)].map((s) => s.trim()).filter(Boolean)),
];
const sameAct = (e, ours) =>
  candidates(e).some((c) => [...ours.names, ...(ours.title ? [ours.title] : [])].some((n) => namesOverlap(c, n)));
const times = (e) => [e.time, ...e.acts.map((a) => a.time)].filter(Boolean);
const timeAgrees = (e, ours) => !times(e).length || times(e).some((t) => apart(t, ours.startTime) <= TIME_SLACK_MINUTES);

/**
 * Compares a parsed post with our listings for `date`.
 * Returns { date, canceled, missing, conflicts, untracked, unknown, matched, skipped }.
 * @returns {any}
 */
export function crossCheck(post, { data, aliases = {}, date }) {
  const match = venueMatcher(data.venues, aliases);
  const ours = listingsForNight(data, date);
  const active = (o) => o.status !== 'cancelled';
  const used = new Set();
  const out = { date, canceled: [], missing: [], conflicts: [], untracked: [], unknown: [], matched: [], skipped: [] };

  const live = [];
  for (const e of post.entries) {
    if (e.skip) {
      out.skipped.push(e);
      continue;
    }
    const v = match(e.venueText);
    const item = { ...e, venueId: v?.id ?? null, ambiguous: v?.ambiguous ?? null };
    if (!v?.id) {
      out.unknown.push(item);
      if (!e.canceled && e.category === 'live-music') out.missing.push({ ...item, note: 'unknown venue' });
      continue;
    }
    live.push(item);
  }

  // Pass 1: same venue and same act (or same activity for karaoke/DJ/etc.).
  const rest = [];
  for (const e of live) {
    const here = ours.filter((o) => o.venueId === e.venueId && !used.has(o.id));
    const o =
      here.find((o) => sameAct(e, o)) ??
      (e.category !== 'live-music' ? here.find((o) => o.category === e.category && timeAgrees(e, o)) : undefined);
    if (!o) {
      rest.push(e);
      continue;
    }
    used.add(o.id);
    if (e.canceled) {
      if (active(o)) out.canceled.push({ ...e, ours: o });
    } else if (!active(o)) {
      out.conflicts.push({ ...e, ours: o, note: `we have it ${o.status.toUpperCase()}` });
    } else if (!timeAgrees(e, o)) {
      out.conflicts.push({ ...e, ours: o, note: 'different time' });
    } else {
      out.matched.push({ ...e, ours: o });
    }
  }

  // Pass 2: what's left. A canceled line with no listing of ours needs nothing.
  for (const e of rest) {
    if (e.canceled) continue;
    const o = ours.find((o) => o.venueId === e.venueId && !used.has(o.id) && active(o));
    if (o && o.acts.length) {
      // We name a different act at the same venue.
      used.add(o.id);
      out.conflicts.push({ ...e, ours: o, note: 'different act' });
    } else if (e.category === 'live-music') {
      const note = o ? `we list "${o.names.join(' + ')}" at ${formatTime(o.startTime)} with no act named` : undefined;
      out.missing.push({ ...e, note });
    } else {
      out.untracked.push(e);
    }
  }
  const byTime = (a, b) => (times(a)[0] ?? '99').localeCompare(times(b)[0] ?? '99');
  for (const list of [out.missing, out.conflicts, out.untracked, out.unknown]) list.sort(byTime);
  return out;
}

// ---------- report ----------

const hisTime = (e) => (e.time ? formatTime(e.time) : times(e)[0] ? formatTime(times(e)[0]) : 'no time');
const venueLabel = (e, data) => (e.venueId ? data.venues[e.venueId].name : e.venueText) + (e.town ? ` (${e.town})` : '');
const ourLine = (o) =>
  `${o.names.join(' + ')} ${formatTime(o.startTime)}${o.status === 'scheduled' ? '' : ` [${o.status.toUpperCase()}]`} (${o.id}${o.where.length ? `; ${o.where.join(' · ')}` : ''})`;

export function formatCrossCheck(r, data) {
  const lines = [`Kevin's post vs our listings, ${formatDay(r.date)} (leads to verify; nothing here changes data/):`];
  const group = (title, items, fmt) => {
    lines.push('', `${title}: ${items.length || 'none'}`);
    for (const e of items) lines.push(`- ${fmt(e)}`);
  };
  group('CANCELED by Kevin but still active for us', r.canceled, (e) => `${e.actText} @ ${venueLabel(e, data)} | ours: ${ourLine(e.ours)}`);
  group('Live music he has that we don\'t', r.missing, (e) => `${e.actText} @ ${venueLabel(e, data)}, ${hisTime(e)}${e.note ? ` (${e.note})` : ''}`);
  group('Same venue, different act or time', r.conflicts, (e) => `${venueLabel(e, data)}: his "${e.actText}" ${hisTime(e)} | ours: ${ourLine(e.ours)} (${e.note})`);
  group('Karaoke/DJ/trivia/bingo at venues we track, not listed that night', r.untracked, (e) => `${e.category}: ${e.actText} @ ${venueLabel(e, data)}, ${hisTime(e)}`);
  group('Unknown venues (add to data/aliases.json or as a new venue)', r.unknown, (e) =>
    `"${e.venueText}"${e.town ? ` in ${e.town}` : ''}${e.ambiguous ? ` (could be ${e.ambiguous.join(', ')})` : ''}: ${e.canceled ? '(CANCELED) ' : ''}${e.actText}, ${hisTime(e)}`,
  );
  lines.push('', `${r.matched.length} of his lines match our listings; ${r.skipped.length} skipped (filler or not tonight).`);
  return lines;
}

export const loadAliases = (dataDir = DATA_DIR) => {
  try {
    return JSON.parse(readFileSync(join(dataDir, 'aliases.json'), 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return {};
    throw err;
  }
};

/**
 * Parses a post file and resolves its date: { post, date } or { error }.
 * @param {string} text
 * @param {{ today?: string, date?: string }} [opts]
 * @returns {{ post?: any, date?: string, warning?: string, error?: string }}
 */
export function readPost(text, { today = chicagoDate(), date } = {}) {
  const post = parseKevin(text);
  if (!post.header) {
    return date ? { post, date } : { error: 'no "WEEKDAY M/D" in the header; pass --date YYYY-MM-DD' };
  }
  const resolved = resolveHeaderDate(post.header, today);
  if (resolved.error) return date ? { post, date, warning: resolved.error } : { error: resolved.error };
  if (date && date !== resolved.date) return { post, date, warning: `header date is ${resolved.date}; using --date ${date}` };
  return { post, date: resolved.date };
}

/**
 * Reads a post and cross-checks it: { lines, result } or { error }.
 * @param {string} text
 * @param {{ dataDir?: string, today?: string, date?: string }} [opts]
 * @returns {{ lines?: string[], result?: any, error?: string }}
 */
export function runKevin(text, { dataDir = DATA_DIR, today, date } = {}) {
  const r = readPost(text, { today, date });
  if (r.error) return { error: r.error };
  const data = loadData(dataDir);
  const result = crossCheck(r.post, { data, aliases: loadAliases(dataDir), date: r.date });
  return { lines: [...(r.warning ? [`Warning: ${r.warning}`] : []), ...formatCrossCheck(result, data)], result };
}

if (import.meta.main) {
  const file = process.argv.slice(2).find((a, i, all) => !a.startsWith('--') && all[i - 1] !== '--date');
  if (!file) {
    console.error(`Usage: ${USAGE}`);
    process.exit(2);
  }
  const out = runKevin(readFileSync(file, 'utf8'), { date: dateFlag(process.argv, '--date', USAGE) });
  if (out.error) {
    console.error(`kevin: ${out.error}`);
    process.exit(1);
  }
  for (const line of out.lines) console.log(line);
}
