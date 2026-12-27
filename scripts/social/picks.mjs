// The 5 shows on the daily feed image, and the alternates (user rules,
// 2026-12-19). Suggestions go in this order:
//   0. Miles Nielsen, solo or with a band, tonight or coming up: always on the
//      image, first in his section (user, 2026-12-27)
//   1. Hard Rock Casino  2. any VFW event  3. The Music Box  4. Mary's Place
//      (always listed when they have an act that night)
//   5. Big, topical or holiday events, named ones like "Final Acoustic Fest" too
//   6. Other music acts, venues that haven't been picked lately first
//   7. Other event types: comedy, bingo, karaoke, open mics, weekly nights
//   8. Upcoming live music: The Music Box and Mary's Place first, then the
//      soonest (the image shows their days, in date order)
//   9. Last resort: a bare "Live Music" with no act
// One spot per venue. Where several acts play one venue, the one with two sets
// is picked; the others are alternates.
//
// Saved in social/picks/YYYY-MM-DD.json (outside the tonight-* names, so the
// daily job's cleanup and the archive leave it alone). Saved picks stay put on
// every later run. One is only replaced when its show is cancelled, postponed,
// moved off its night or no longer listed, and the replacement is reported.
import { isMusic } from '../../src/lib/categories.ts';
import { addDays } from '../../src/lib/time.ts';
import { actKey } from './lineup.mjs';

export const PICKS = 5;
export const ALTERNATES = 3;

const HARD_ROCK = 'hard-rock-casino-rockford';
const MUSIC_BOX = 'the-music-box';
const MARYS = 'marys-place';
const VFW = /\bVFW\b/i;

const GENERIC = /^(live (music|bands?|entertainment)|music|djs?|dj night|dj and dancing|tba)( (at|@) .+)?$/i;
// Words beside an act's name that describe the act, not an event.
export const NOT_EVENT = /^(acoustic|unplugged|solo|duo|trio|band|live)$/i;
const TOPICAL = /christmas|x-?mas|holiday|santa|grinch|onesie|ugly sweater|solstice|hanukkah|new year|\bnye\b|halloween|helloween|spook|boo bash|zombie|thanksgiving|thanks ?killing|turkey day|friendsgiving|black(out)? wednesday|valentine|st\.? pat|mardi gras|july|independence|memorial day|labor day|veterans|cinco|easter|juneteenth/i;
const BIG = /\bfest(ival)?\b|fundraiser|benefit|charity|toy drive|toys for tots|anniversary|farewell|takeover|tribute|awareness/i;
const FILL_ORDER = ['comedy', 'other', 'bingo', 'trivia', 'karaoke'];

/** A Miles Nielsen show, solo or with the Rusted Hearts. Takes a listing or a row. */
export const isMiles = (e) =>
  (e.artists ?? []).some((a) => /^miles-nielsen(-|$)/.test(a)) || /\bmiles nielsen\b/i.test(`${e.act ?? ''} ${e.title ?? ''}`);

const hasAct = (e) => isMusic(e.category) && e.artists?.length > 0;
const eventOf = (e) => (hasAct(e) ? e.eventTitle : isMusic(e.category) && e.category !== 'open-mic' ? e.title : undefined);
const isBigEvent = (e) => {
  const title = eventOf(e);
  return !e.weekly && ((title && !NOT_EVENT.test(title) && !GENERIC.test(title)) || (hasAct(e) && e.artists.length >= 3));
};

function stepOf(e) {
  if (isMiles(e)) return 0;
  // An act, or a one-off music night named in its title; not their karaoke or open mic.
  const plays = hasAct(e) || isBigEvent(e);
  if (e.venue === HARD_ROCK && plays) return 1;
  if (VFW.test(e.venueName) || VFW.test(e.title ?? '')) return 2;
  if (e.venue === MUSIC_BOX && plays) return 3;
  if (e.venue === MARYS && plays) return 4;
  if (isBigEvent(e)) return 5;
  if (hasAct(e)) return 6;
  return isMusic(e.category) && GENERIC.test(e.act.trim()) ? 9 : 7;
}

// Inside a step. Big events: topical first, then size. Fills: one-offs, then by kind.
function points(e, step) {
  if (step === 7) return (e.weekly ? 0 : 3) - 2 * (FILL_ORDER.indexOf(e.category) + 1);
  if (step >= 6) return 0;
  const title = eventOf(e) ?? '';
  return (TOPICAL.test(title) ? 3 : 0) + (BIG.test(title) ? 1 : 0) + Math.max(0, Math.min(e.artists.length, 4) - 1) + (hasAct(e) ? 1 : 0);
}

// A fixed shuffle per date, so equal shows don't always sort the same way.
function shuffle(s) {
  let x = 2166136261;
  for (const c of s) x = Math.imul(x ^ c.codePointAt(0), 16777619) >>> 0;
  // Mixed once more, or names that differ only at the end would sort together.
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return (x ^ (x >>> 16)) >>> 0;
}

/**
 * Every candidate: the best show of each venue in order, then the venues' other
 * shows. `recent` maps venue -> days since it was last picked.
 */
export function rankPicks({ date, tonight, week, recent }) {
  const rows = [
    ...tonight.map((e) => ({ e, step: stepOf(e), sub: 0, first: 0, day: '' })),
    ...week.map((e) => ({ e, step: isMiles(e) ? 0 : 8, sub: stepOf(e), first: stepOf(e) === 3 || stepOf(e) === 4 ? 0 : 1, day: e.date })),
  ].map((r) => ({
    ...r,
    sets: r.e.times?.length > 1 ? 1 : 0,
    score: points(r.e, r.sub || r.step),
    // Longer ago is better; not picked in the last 7 days is best.
    rest: recent.get(r.e.venue) ?? 8,
    tie: shuffle(`${date}${r.e.id}`),
  }));
  const compare = (a, b) =>
    a.step - b.step || a.first - b.first || a.day.localeCompare(b.day) || a.sub - b.sub || b.score - a.score || b.rest - a.rest || a.tie - b.tie;
  rows.sort(compare);
  // A venue's spot goes to its act with two sets, if it has one (never ahead of Miles Nielsen).
  const twoSets = new Set(rows.filter((r) => r.sets && r.step < 8).map((r) => r.e.venue));
  const best = [];
  const others = [];
  const venues = new Set();
  for (const r of rows) {
    const second = venues.has(r.e.venue) || (r.step > 0 && twoSets.has(r.e.venue) && !r.sets);
    (second ? others : best).push(r);
    if (!second) venues.add(r.e.venue);
  }
  // Fills: a mix of kinds before a second of the same.
  const kinds = new Map();
  const nth = (r) => {
    const n = kinds.get(r.e.category) ?? 0;
    kinds.set(r.e.category, n + 1);
    return n;
  };
  const fills = best.filter((r) => r.step === 7).map((r) => ({ r, n: nth(r) })).sort((a, b) => a.n - b.n).map((x) => x.r);
  return [...best.filter((r) => r.step < 7), ...fills, ...best.filter((r) => r.step > 7), ...others].map((r) => r.e);
}

/** Venues in the last 7 days' saved picks -> days ago (nearest). `load(date)` returns a saved file or nothing. */
export function recentVenues(date, load) {
  const recent = new Map();
  for (let ago = 1; ago <= 7; ago++)
    for (const p of load(addDays(date, -ago))?.picks ?? []) if (!recent.has(p.venue)) recent.set(p.venue, ago);
  return recent;
}

const idsOf = (e) => e.slots.map((s) => s.id);
const entry = (e) => ({ ids: idsOf(e), act: e.act, venue: e.venue, venueName: e.venueName, date: e.date });
const label = (e) => `${e.act} at ${e.venueName}`;
// By listing file first, so a changed line-up keeps its spot; then by act and venue (a renamed file).
const find = (saved, rows) =>
  rows.find((e) => idsOf(e).some((id) => saved.ids.includes(id)))
  ?? rows.find((e) => e.venue === saved.venue && e.date === saved.date && actKey(e.act) === actKey(saved.act));

/**
 * Today's picks: the saved ones, or fresh suggestions. `why(saved)` says what
 * happened to a pick that's gone. `keepAlternates` holds the saved alternates
 * in place (a swap's numbers are the ones printed last). Returns { picks, alternates (rows), replaced
 * (messages new this run), leftOut (rows), state (to save) }.
 */
export function resolvePicks({ saved, date, tonight, week, recent, why, keepAlternates = false }) {
  const rows = [...tonight, ...week];
  const ranked = rankPicks({ date, tonight, week, recent });
  const found = (list) => (list ?? []).map((p) => find(p, rows));
  const picks = found(saved?.picks);
  const taken = (venue) => picks.some((p) => p?.venue === venue);
  const replaced = [];
  picks.forEach((p, i) => {
    if (p) return;
    const was = saved.picks[i];
    // Another act at the same venue ranks first again if it's an always-list one.
    picks[i] = ranked.find((e) => !taken(e.venue));
    replaced.push(`${label(was)} is ${why(was)}. ${picks[i] ? `Spot ${i + 1} is now ${label(picks[i])}.` : 'Nothing left to take its place.'}`);
  });
  const full = picks.filter(Boolean);
  for (const e of ranked) if (full.length < PICKS && !full.some((p) => p.venue === e.venue)) full.push(e);
  // Fresh suggestions list upcoming shows in date order, after Miles Nielsen. Saved spots don't move.
  if (!saved) {
    const later = full.filter((e) => week.includes(e)).sort((a, b) => isMiles(b) - isMiles(a) || a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
    full.splice(0, full.length, ...full.filter((e) => !week.includes(e)), ...later);
  }
  const free = ranked.filter((e) => !full.includes(e));
  const atPicked = (e) => full.some((p) => p.venue === e.venue) && !week.includes(e);
  const alternates = saved && keepAlternates
    ? found(saved.alternates).filter((e) => e && !full.includes(e))
    // The other acts at tonight's picked venues, then the next best shows.
    : [...free.filter(atPicked).slice(0, ALTERNATES), ...free.filter((e) => !atPicked(e)).slice(0, ALTERNATES)];
  return {
    picks: full,
    alternates,
    replaced,
    // Always-list venues and Miles Nielsen shows that saved picks leave out.
    leftOut: rankPicks({ date, tonight, week: week.filter(isMiles), recent }).filter((e, i, all) =>
      stepOf(e) <= 4 && !full.some((p) => p === e || (p.venue === e.venue && (!isMiles(e) || isMiles(p)))) && all.findIndex((x) => x.venue === e.venue) === i),
    state: {
      date,
      chosen: saved?.chosen ?? false,
      picks: full.map(entry),
      alternates: alternates.map(entry),
      replaced: [...(saved?.replaced ?? []), ...replaced],
    },
  };
}

const USAGE = 'To swap: npm run social:swap 2 6 (puts number 6 in spot 2), or npm run social:swap 2 band name';

/** `args` from the command line: a spot (1-5), then a number from the printed list or part of an act or venue name. */
export function swapPicks(state, args, rows) {
  const [spotArg, ...rest] = args;
  const want = rest.join(' ').trim();
  if (!spotArg || !want) throw new Error(USAGE);
  const spot = Number(spotArg) - 1;
  if (!state.picks[spot]) throw new Error(`The first number is the spot to change, 1 to ${state.picks.length}. ${USAGE}`);
  const picks = [...state.picks];
  const alternates = [...state.alternates];
  const all = [...picks, ...alternates];

  let from; // where the incoming show sits in the printed list, if it's there
  let incoming;
  if (/^\d+$/.test(want) && all[Number(want) - 1]) {
    from = Number(want) - 1;
    incoming = all[from];
  } else {
    const q = actKey(want);
    const exact = rows.filter((e) => actKey(e.act) === q);
    const hits = exact.length ? exact : rows.filter((e) => actKey(e.act).includes(q) || actKey(e.venueName).includes(q));
    if (!hits.length) throw new Error(`No show matches "${want}".`);
    if (hits.length > 1) throw new Error(`"${want}" matches ${hits.length} shows: ${hits.map(label).join('; ')}. Type more of the name.`);
    incoming = entry(hits[0]);
    from = all.findIndex((p) => p.ids.some((id) => incoming.ids.includes(id)));
  }
  const outgoing = picks[spot];
  picks[spot] = incoming;
  if (from >= 0 && from < picks.length) picks[from] = from === spot ? incoming : outgoing;
  else if (from >= 0) alternates[from - picks.length] = outgoing;
  else alternates.push(outgoing);
  return { ...state, chosen: true, picks, alternates };
}
