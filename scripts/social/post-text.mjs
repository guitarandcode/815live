// The Facebook and Instagram posts for the daily image. THE FORMAT IS THE USER'S
// (2026-12-21): the text they post by hand. Don't change its wording or layout
// unless the user asks for that specific change in the current session (CLAUDE.md).
//
//   Tonight + Coming Up in the 815 🎶
//
//   TONIGHT
//   • Name That Tune at Screw City Tavern, 7 PM
//   • The Ginja Jesus Toy Drive at District, 6 PM: Ginja Jesus + RSN Hendo + HOPE!
//
//   COMING UP
//   • Wed, Dec 23: A Holiday Evening with Miles & Kelly (Miles Nielsen + Kelly Steward) at The Music Box, 7:30 PM
//
//   Full week: https://815live.com          (Instagram: "Full week: link in bio")
//   Got a show? shows@815live.com
//
//   #Rockford #RockfordIL #LiveMusic #815   (Instagram: town tags after #RockfordIL)
//
// TONIGHT is every listing that night (the picks and the rest), in start-time
// order, start times only. COMING UP is the poster's upcoming shows. "at", never
// "@", except real Instagram handles (and venue names that hold one).
import { groupTime } from './group-post.mjs';
import { IG_CAP } from './venue-tags.mjs';

const IG_MAX = 2200; // characters Instagram allows in a caption
// An 8 AM coffee-shop set isn't going out tonight; a 12:30 AM set is (nights run to 4 AM).
export const isMorning = (e) => e.startTime >= '04:00' && e.startTime < '12:00';

// "6 to 9 PM", "9 PM to midnight" (the image's set hours; not used in the posts).
const span = (start, end) => (end === '00:00' ? `${groupTime([start])} to midnight` : groupTime([start, end]).replace(' and ', ' to '));
/** Each set's hours, when an act plays several and every end time is known; else null. */
export function setHours(e) {
  const sets = (e.slots ?? []).filter((s, i, all) => all.findIndex((x) => x.startTime === s.startTime) === i);
  return sets.length > 1 && sets.every((s) => s.endTime) ? sets.map((s) => span(s.startTime, s.endTime)) : null;
}

// Start times only: "7 PM", "6:30 and 9 PM"; a doors time says so.
const startTimes = (e) => `${e.startIsDoors && !(e.times?.length > 1) ? 'doors ' : ''}${groupTime(e.times ?? [e.startTime])}`;

// "Rockford Public Library (Main Library)": a branch after a comma goes in parentheses.
const placeName = (name) => name.replace(/^(.+), ([^,]+ (?:Library|Branch))$/, '$1 ($2)');

const norm = (s) => ` ${String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;
// The event's name already gives every act in full: name the event once.
const titleHasActs = (e) => e.names?.length > 0 && e.names.every((n) => norm(e.eventTitle).includes(norm(n)));

const nightOrder = (e) => `${e.date}T${e.startTime}`;
const byNight = (a, b) => nightOrder(a).localeCompare(nightOrder(b)); // stable: ties keep picks first

/**
 * header: the first line (tonight.mjs's caption, as on the Reel). picks: rows in
 * image order, each with `upcoming` ("Wed, Dec 23") when it's not tonight, and
 * `ig` (a verified handle). others: the rest of that night's rows. Rows carry
 * act, names, eventTitle (set only when it adds to the act names), venueName,
 * town, city, date, startTime, times. Returns { fb, instagram } as lines.
 */
export function postText({ header, picks, others }) {
  const also = others.filter((e) => !isMorning(e));
  const later = picks.filter((e) => e.upcoming).sort(byNight);

  const post = (venue, fullWeek, alsoShown = also.length) => {
    const at = (e) => `at ${venue(e)}${e.town ? ` (${e.town})` : ''}, ${startTimes(e)}`;
    const named = (e) => e.eventTitle && e.artists.length;
    const tonightLine = (e) =>
      named(e) ? `• ${e.eventTitle} ${at(e)}${titleHasActs(e) ? '' : `: ${e.act}`}` : `• ${e.act} ${at(e)}`;
    const laterLine = (e) =>
      `• ${e.upcoming}: ${named(e) ? (titleHasActs(e) ? e.eventTitle : `${e.eventTitle} (${e.act})`) : e.act} ${at(e)}`;
    const tonight = [...picks.filter((e) => !e.upcoming), ...also.slice(0, alsoShown)].sort(byNight);
    const left = also.length - alsoShown;
    const block = (head, lines) => (lines.length ? [head, ...lines, ''] : []);
    return [
      header,
      '',
      ...block('TONIGHT', [...tonight.map(tonightLine), ...(left ? [`+ ${left} more on our site`] : [])]),
      ...block('COMING UP', later.map(laterLine)),
      `Full week: ${fullWeek}`,
      'Got a show? shows@815live.com',
      '',
    ];
  };

  // Instagram: handles for verified venues, the picks' first, at most IG_CAP.
  const tagged = new Set([...picks, ...also].filter((e) => e.ig).slice(0, IG_CAP));
  const towns = [...new Set(picks.map((e) => e.city).filter((c) => c && c !== 'Rockford'))].map((c) => `#${c.replace(/\W/g, '')}`);
  const instagram = (shown) => [
    ...post((e) => (tagged.has(e) ? `@${e.ig}` : placeName(e.venueName)), 'link in bio', shown),
    ['#Rockford', '#RockfordIL', ...towns, '#LiveMusic', '#815'].join(' '),
  ];
  let shown = also.length;
  while (shown && instagram(shown).join('\n').length > IG_MAX) shown--;
  return {
    fb: [...post((e) => placeName(e.venueName), 'https://815live.com'), '#Rockford #RockfordIL #LiveMusic #815'],
    instagram: instagram(shown),
  };
}

/**
 * The yellow bar's two lines (on the image). more: shows tonight that aren't on
 * the poster; whose: "tonight's"; kinds: categories listed in the next 7 days
 * (up to 4 are named; none, no second line); quiet: upcoming shows are on the poster.
 */
const KINDS = [['karaoke', 'karaoke'], ['comedy', 'comedy'], ['bingo', 'bingo'], ['dj', 'DJ nights'], ['trivia', 'trivia'], ['open-mic', 'open mics']];
// Quiet nights: "Karaoke, bingo, trivia + open mics too" (user's Dec 20, 2026 image).
const QUIET_KINDS = ['karaoke', 'bingo', 'trivia', 'open-mic', 'comedy', 'dj'].map((k) => KINDS.find(([c]) => c === k));
export function barLines({ more, whose, kinds, quiet = false }) {
  const names = (quiet ? QUIET_KINDS : KINDS).filter(([k]) => kinds.includes(k)).map(([, n]) => n).slice(0, 4);
  const listed = names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} + ${names.at(-1)}`;
  return [
    more > 0 ? `See ${whose} full lineup at 815live.com` : 'See the full week at 815live.com',
    !listed ? '' : quiet ? `${listed[0].toUpperCase()}${listed.slice(1)} too` : `Plus ${listed} all week`,
  ];
}
