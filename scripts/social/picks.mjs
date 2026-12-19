// The 3 shows on the daily feed image, and 3 alternates (user, 2026-12-19).
//
// Suggestions, best first:
//   1. Tonight's music with a named act: multi-band bills, touring acts and
//      special events lead; venues picked in the last 7 days step back.
//   2. Tonight's other events, and music nights that have a name but no act
//      (an open mic, a fest). One-offs lead; a mix of kinds before repeats.
//   3. Upcoming live music, soonest first, then as in 1 (labelled with its day on the image).
//   4. Last resort: a bare "Live Music" with no act.
// One show per venue within each step, as long as there are enough venues.
//
// Saved in social/picks/YYYY-MM-DD.json (outside the tonight-* names, so the
// daily job's cleanup and the archive leave it alone). Saved picks stay put on
// every later run. One is only replaced when its show is cancelled, postponed,
// moved off its night or no longer listed, and the replacement is reported.
import { isMusic } from '../../src/lib/categories.ts';
import { addDays } from '../../src/lib/time.ts';
import { actKey } from './lineup.mjs';

export const PICKS = 3;
export const ALTERNATES = 3;

const GENERIC = /^(live (music|bands?|entertainment)|music|djs?|dj night|dj and dancing|tba)( (at|@) .+)?$/i;
const FILL_ORDER = ['comedy', 'other', 'bingo', 'trivia', 'karaoke'];
// Home turf (CLAUDE.md, "815 area only"); an act from any other "City, ST" is touring.
const LOCAL = new Set([
  'Rockford', 'Loves Park', 'Machesney Park', 'Belvidere', 'Roscoe', 'Rockton', 'South Beloit', 'Beloit', 'Freeport',
  'Oregon', 'Davis', 'Cherry Valley', 'Winnebago', 'Pecatonica', 'Durand', 'Poplar Grove', 'Byron',
]);
const isTouring = (town) => /, [A-Z]{2}$/.test(town) && !LOCAL.has(town.replace(/, [A-Z]{2}$/, ''));

// Points off for a venue picked this many days ago.
const recentCost = (days) => (!days ? 0 : days === 1 ? 10 : days === 2 ? 6 : days === 3 ? 3 : 1);

// A fixed shuffle per date, so equal shows don't always sort the same way.
function shuffle(s) {
  let x = 2166136261;
  for (const c of s) x = Math.imul(x ^ c.codePointAt(0), 16777619) >>> 0;
  // Mixed once more, or names that differ only at the end would sort together.
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return (x ^ (x >>> 16)) >>> 0;
}

const hasAct = (e) => isMusic(e.category) && e.artists?.length > 0;
const stepOf = (e, upcoming) => {
  if (upcoming) return 3;
  if (hasAct(e)) return 1;
  return isMusic(e.category) && GENERIC.test(e.act.trim()) ? 4 : 2;
};

function points(e, step) {
  if (step === 1 || step === 3) {
    return (e.artists.length > 1 ? Math.min(e.artists.length, 4) * 2 : 0)
      + (e.hometowns?.some(isTouring) ? 3 : 0)
      + (e.eventTitle && !e.weekly ? 2 : 0)
      + (e.ticketUrl || e.cover > 0 ? 1 : 0)
      + (e.weekly ? 0 : 1);
  }
  if (step === 2) return (e.weekly ? 0 : 3) - 2 * (FILL_ORDER.indexOf(e.category) + 1);
  return 0;
}

/** Every candidate, best first. `recent` maps venue -> days since it was last picked. */
export function rankPicks({ date, tonight, week, recent }) {
  const out = [];
  const venues = new Set();
  const kinds = new Set();
  const all = [...tonight.map((e) => ({ e, upcoming: false })), ...week.map((e) => ({ e, upcoming: true }))];
  for (const step of [1, 2, 3, 4]) {
    const pool = all
      .filter((x) => stepOf(x.e, x.upcoming) === step)
      .map(({ e }) => ({ e, score: points(e, step) - recentCost(recent.get(e.venue)), tie: shuffle(`${date}${e.id}`) }));
    while (pool.length) {
      const rank = ({ e, score }) => score - (venues.has(e.venue) ? 100 : 0) - (step === 2 && kinds.has(e.category) ? 20 : 0);
      pool.sort((a, b) => (step === 3 ? a.e.date.localeCompare(b.e.date) : 0) || rank(b) - rank(a) || a.tie - b.tie);
      const { e } = pool.shift();
      out.push(e);
      venues.add(e.venue);
      kinds.add(e.category);
    }
  }
  return out;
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
 * (messages new this run), state (to save) }.
 */
export function resolvePicks({ saved, date, tonight, week, recent, why, keepAlternates = false }) {
  const rows = [...tonight, ...week];
  const ranked = rankPicks({ date, tonight, week, recent });
  const picks = (saved?.picks ?? []).map((p) => find(p, rows));
  const keep = (list) => list.filter(Boolean);
  let alternates = saved && keepAlternates ? keep(saved.alternates.map((a) => find(a, rows))) : [];
  const next = () => {
    const free = (e) => !picks.includes(e);
    const old = keep((saved?.alternates ?? []).map((a) => find(a, rows))).find(free);
    return old ?? ranked.find((e) => free(e) && !picks.some((p) => p?.venue === e.venue)) ?? ranked.find(free);
  };
  const replaced = [];
  picks.forEach((p, i) => {
    if (p) return;
    const was = saved.picks[i];
    picks[i] = next();
    replaced.push(`${label(was)} is ${why(was)}. ${picks[i] ? `Spot ${i + 1} is now ${label(picks[i])}.` : 'Nothing left to take its place.'}`);
  });
  const full = keep(picks);
  for (const e of ranked) if (full.length < PICKS && !full.includes(e)) full.push(e);
  alternates = alternates.filter((e) => !full.includes(e));
  for (const e of ranked) if (alternates.length < ALTERNATES && !full.includes(e) && !alternates.includes(e)) alternates.push(e);
  return {
    picks: full,
    alternates,
    replaced,
    state: {
      date,
      chosen: saved?.chosen ?? false,
      picks: full.map(entry),
      alternates: alternates.map(entry),
      replaced: [...(saved?.replaced ?? []), ...replaced],
    },
  };
}

const USAGE = 'To swap: npm run social:swap 2 5 (puts number 5 in spot 2), or npm run social:swap 2 band name';

/** `args` from the command line: a spot (1-3), then a number from the printed list or part of an act or venue name. */
export function swapPicks(state, args, rows) {
  const [spotArg, ...rest] = args;
  const want = rest.join(' ').trim();
  if (!spotArg || !want) throw new Error(USAGE);
  const spot = Number(spotArg) - 1;
  if (!state.picks[spot]) throw new Error(`The first number is the spot to change: 1, 2 or 3. ${USAGE}`);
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
  return { ...state, chosen: true, picks, alternates };
}
