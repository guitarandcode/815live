// The Facebook and Instagram posts for the daily image (style: the user's own
// Dec 19, 2026 posts). Every fact comes from the listing: act, event name,
// venue, town, times, and "downtown" from the venue's own record. No asides, jokes
// or sign-offs: the user adds those by hand (2026-12-19).
//
// User rules: no web address in the Facebook text (it's on the poster);
// Instagram points to the link in the bio. "at", never "@", except real
// Instagram handles.
import { namesNotInTitle } from '../../src/lib/names.ts';
import { groupTime } from './group-post.mjs';
import { IG_CAP } from './venue-tags.mjs';

const IG_MAX = 2200; // characters Instagram allows in a caption
// An 8 AM coffee-shop set isn't going out tonight; a 12:30 AM set is (nights run to 4 AM).
export const isMorning = (e) => e.startTime >= '04:00' && e.startTime < '12:00';
// Event names that read right after "the": "the Christmas Onesie Party".
const THE = /\b(party|celebration|show|showcase|fundraiser|evening|bash|fest|festival|drive|takeover|concert|ball|jam|benefit|carnival|event)$/i;
const NO_THE = /^(the|a|an|\S+['’]s?)\s/i;

const list = (a) => (a.length < 3 ? a.join(' and ') : `${a.slice(0, -1).join(', ')}, and ${a.at(-1)}`);

// "6 to 8 PM", "9 PM to midnight".
const span = (start, end) => (end === '00:00' ? `${groupTime([start])} to midnight` : groupTime([start, end]).replace(' and ', ' to '));
/** Each set's hours, when an act plays several and every end time is known; else null. */
export function setHours(e) {
  const sets = (e.slots ?? []).filter((s, i, all) => all.findIndex((x) => x.startTime === s.startTime) === i);
  return sets.length > 1 && sets.every((s) => s.endTime) ? sets.map((s) => span(s.startTime, s.endTime)) : null;
}

// "6 and 9 PM"; for a single set with a known end, "6 to 9 PM" or "9 PM to midnight".
// A doors time says so (startIsDoors).
const times = (e) => {
  const sets = setHours(e);
  return sets ? list(sets) : startTimes(e);
};
const startTimes = (e) => `${e.startIsDoors && !(e.times?.length > 1) ? 'doors ' : ''}${groupTime(e.times ?? [e.startTime])}`;
function hours(e) {
  if (!e.endTime || e.startIsDoors || e.times?.length > 1) return times(e);
  return span(e.startTime, e.endTime);
}

// "The Shifty Boys Unplugged are", "The Synergy Band is", "Carson Hall is".
function plural(e) {
  if (e.artists.length > 1) return true;
  const words = e.act.split(/\s+/);
  return /^the$/i.test(words[0]) && !/^(band|trio|duo|quartet|project|orchestra|group)$/i.test(words.at(-1)) && words.slice(1).some((w) => /[^s'’]s\W*$/i.test(w));
}

// The post's last line, one per day in turn, so none comes back for as many days
// as there are questions (the rule is 10 at least). Never ask for a like, share,
// comment or tag.
export const QUESTIONS = [
  "Who's your favorite local band right now?",
  'What was the last live show you went to?',
  'Covers or originals?',
  "What's the best show you've seen around here?",
  'Which song gets you on the dance floor every time?',
  'Early set or late set?',
  'What was your first concert?',
  "Where's your favorite place around here to hear a band?",
  'Front row or back by the bar?',
  'Which local band should more people know about?',
  'What song do you always hope the band plays?',
  "Who's your go-to person for a night out?",
  'Big stage or little corner bar?',
  'Who would you love to see play in Rockford?',
];
export const questionFor = (date) => QUESTIONS[(Date.parse(`${date}T00:00Z`) / 86_400_000) % QUESTIONS.length];

const KINDS = [['karaoke', 'karaoke'], ['comedy', 'comedy'], ['bingo', 'bingo'], ['dj', 'DJ nights'], ['trivia', 'trivia'], ['open-mic', 'open mics']];
// Quiet nights: "Karaoke, bingo, trivia + open mics too" (user's Dec 20, 2026 image).
const QUIET_KINDS = ['karaoke', 'bingo', 'trivia', 'open-mic', 'comedy', 'dj'].map((k) => KINDS.find(([c]) => c === k));
/**
 * The yellow bar's two lines. more: shows tonight that aren't on the poster;
 * whose: "tonight's"; kinds: categories listed in the next 7 days (up to 4 are
 * named; none, no second line); quiet: upcoming shows are on the poster.
 */
export function barLines({ more, whose, kinds, quiet = false }) {
  const names = (quiet ? QUIET_KINDS : KINDS).filter(([k]) => kinds.includes(k)).map(([, n]) => n).slice(0, 4);
  const listed = names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} + ${names.at(-1)}`;
  return [
    more > 0 ? `See ${whose} full lineup at 815live.com` : 'See the full week at 815live.com',
    !listed ? '' : quiet ? `${listed[0].toUpperCase()}${listed.slice(1)} too` : `Plus ${listed} all week`,
  ];
}

/**
 * picks: rows in image order, each with `upcoming` ("Wed, Dec 23") when it's not
 * tonight, `downtown` and `ig` (a verified handle). day: "tonight" or "on
 * Saturday, December 26". others: the rest of that night's rows, in order.
 * question: the closing line (questionFor). Returns { fb, instagram } as lines.
 */
export function postText({ picks, day, others, question }) {
  const tonight = picks.filter((e) => !e.upcoming);
  // The night's first named event opens the post; without one, the first act.
  const lead = tonight.find((e) => e.eventTitle && e.artists.length) ?? tonight.find((e) => e.artists.length) ?? picks[0];
  const rest = picks.filter((e) => e !== lead);
  const also = others.filter((e) => !isMorning(e));

  const post = (venue, closing, alsoShown = also.length) => {
    const inTown = lead.town ? ` in ${lead.town}` : '';
    const when = `${lead.upcoming ? `on ${lead.upcoming}` : day}, ${hours(lead)}.`;
    const event = lead.eventTitle && `${THE.test(lead.eventTitle) && !NO_THE.test(lead.eventTitle) ? 'the ' : ''}${lead.eventTitle} at `;
    // An event named after one of its acts opens the post itself: "The Ginja
    // Jesus Toy Drive is tonight at District, 6 PM, with Ginja Jesus, ...".
    const names = lead.act.split(' + ');
    const namesAct = lead.artists.length > 0 && lead.eventTitle && namesNotInTitle(lead.eventTitle, names).length < names.length;
    const opener = namesAct
      ? `${lead.eventTitle} is ${lead.upcoming ? `on ${lead.upcoming}` : day} at ${venue(lead)}${inTown}, ${hours(lead)}${names.length > 1 ? `, with ${list(names)}` : ''}.`
      : lead.artists.length
      ? `${lead.act} ${plural(lead) ? 'are' : 'is'} playing ${event || ''}${venue(lead)}${inTown} ${when}`
      : `${lead.act} is ${lead.upcoming ? `on ${lead.upcoming}` : day} at ${venue(lead)}${inTown}, ${hours(lead)}.`;
    const plain = (e) => `• ${e.act} at ${venue(e)}${e.town ? ` (${e.town})` : ''}, ${times(e)}`;
    const bullet = (e) => {
      const solo = e.eventTitle && e.artists.length === 1;
      return `• ${e.upcoming ? `${e.upcoming}: ` : ''}${e.act}${solo ? `, ${e.eventTitle}` : ''} at ${venue(e)}${e.town ? ` (${e.town})` : ''}, ${times(e)}${e.eventTitle && !solo ? ` (${e.eventTitle})` : ''}`;
    };
    const block = (head, lines) => (lines.length ? [head, ...lines, ''] : []);
    const downtown = tonight.filter((e) => e.downtown).map((e) => e.venueName);
    const left = also.length - alsoShown;
    return [
      `${opener}`,
      '',
      ...block(`More good reasons to go out ${day}:`, rest.filter((e) => !e.upcoming).map(bullet)),
      ...(tonight.some((e) => e.downtown && e !== lead)
        ? [`Downtown needs us too. ${list(downtown)} ${downtown.length === 1 ? 'is' : downtown.length === 2 ? 'are both' : 'are all'} worth the trip.`, '']
        : []),
      ...block(day === 'tonight' ? 'ALSO TONIGHT' : 'ALSO THAT NIGHT', [...also.slice(0, alsoShown).map(plain), ...(left ? [`+ ${left} more on our site`] : [])]),
      ...block('COMING UP', rest.filter((e) => e.upcoming).map(bullet)),
      closing,
      '',
      question,
    ];
  };

  // Instagram: handles for verified venues, the picks' first, at most IG_CAP.
  const tagged = new Set([lead, ...rest, ...also].filter((e) => e.ig).slice(0, IG_CAP));
  const towns = [...new Set(picks.map((e) => e.city).filter((c) => c && c !== 'Rockford'))].map((c) => `#${c.replace(/\W/g, '')}`);
  const instagram = (shown) => [
    ...post((e) => (tagged.has(e) ? `@${e.ig}` : e.venueName), 'Times, towns, and the rest of the week: link in bio.', shown),
    '',
    ['#Rockford', '#RockfordIL', ...towns, '#LiveMusic', '#815'].join(' '),
  ];
  let shown = also.length;
  while (shown && instagram(shown).join('\n').length > IG_MAX) shown--;
  return {
    fb: post((e) => e.venueName, 'Times, towns, and the rest of the week are on our site. The address is on the poster.'),
    instagram: instagram(shown),
  };
}
