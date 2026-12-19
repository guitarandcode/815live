// The Facebook and Instagram posts for the daily image (style: the user's own
// Dec 19, 2026 posts). Every fact comes from the listing: act, event name,
// venue, town, times, and "downtown" from the venue's own record. Nothing about
// what a band sounds like or who a night is for, unless its name says so.
//
// User rules: no web address in the Facebook text (it's on the poster);
// Instagram points to the link in the bio. "at", never "@", except real
// Instagram handles.
import { groupTime } from './group-post.mjs';
import { IG_CAP } from './venue-tags.mjs';

const IG_MAX = 2200; // characters Instagram allows in a caption
// An 8 AM coffee-shop set isn't going out tonight; a 12:30 AM set is (nights run to 4 AM).
const isMorning = (e) => e.startTime >= '04:00' && e.startTime < '12:00';
const CAUSE = /fundraiser|benefit|charity|toy drive|toys for tots|diaper drive|food drive/i;
// Event names that read right after "the": "the Christmas Onesie Party".
const THE = /\b(party|celebration|show|showcase|fundraiser|evening|bash|fest|festival|drive|takeover|concert|ball|jam|benefit|carnival|event)$/i;
const NO_THE = /^(the|a|an|\S+['’]s?)\s/i;

const list = (a) => (a.length < 3 ? a.join(' and ') : `${a.slice(0, -1).join(', ')}, and ${a.at(-1)}`);

// "6 and 9 PM"; for a single set with a known end, "6 to 9 PM" or "9 PM to midnight".
const times = (e) => groupTime(e.times ?? [e.startTime]);
function hours(e) {
  if (!e.endTime || e.times?.length > 1) return times(e);
  if (e.endTime === '00:00') return `${times(e)} to midnight`;
  return groupTime([e.startTime, e.endTime]).replace(' and ', ' to ');
}

// "The Shifty Boys Unplugged are", "The Synergy Band is", "Carson Hall is".
function plural(e) {
  if (e.artists.length > 1) return true;
  const words = e.act.split(/\s+/);
  return /^the$/i.test(words[0]) && !/^(band|trio|duo|quartet|project|orchestra|group)$/i.test(words.at(-1)) && words.slice(1).some((w) => /[^s'’]s\W*$/i.test(w));
}

/**
 * picks: rows in image order, each with `upcoming` ("Wed, Dec 23") when it's not
 * tonight, `downtown` and `ig` (a verified handle). day: "tonight" or "on
 * Saturday, December 26". others: the rest of that night's rows, in order.
 * Returns { fb, instagram } as lines.
 */
export function postText({ picks, day, others }) {
  const tonight = picks.filter((e) => !e.upcoming);
  // The night's first named event opens the post; without one, the first act.
  const lead = tonight.find((e) => e.eventTitle && e.artists.length) ?? tonight.find((e) => e.artists.length) ?? picks[0];
  const rest = picks.filter((e) => e !== lead);
  const also = others.filter((e) => !isMorning(e));

  const post = (venue, closing, alsoShown = also.length) => {
    const inTown = lead.town ? ` in ${lead.town}` : '';
    const when = `${lead.upcoming ? `on ${lead.upcoming}` : day}, ${hours(lead)}.`;
    const event = lead.eventTitle && `${THE.test(lead.eventTitle) && !NO_THE.test(lead.eventTitle) ? 'the ' : ''}${lead.eventTitle} at `;
    const opener = lead.artists.length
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
      `${opener}${CAUSE.test(lead.eventTitle ?? lead.act) ? ' Good music, good cause.' : ''}`,
      '',
      ...block(`More good reasons to go out ${day}:`, rest.filter((e) => !e.upcoming).map(bullet)),
      ...(tonight.some((e) => e.downtown && e !== lead)
        ? [`Downtown needs us too. ${list(downtown)} ${downtown.length === 1 ? 'is' : downtown.length === 2 ? 'are both' : 'are all'} worth the trip.`, '']
        : []),
      ...block(day === 'tonight' ? 'ALSO TONIGHT' : 'ALSO THAT NIGHT', [...also.slice(0, alsoShown).map(plain), ...(left ? [`+ ${left} more on our site`] : [])]),
      ...block('COMING UP', rest.filter((e) => e.upcoming).map(bullet)),
      closing,
      '',
      `I'm Zach. I play guitar around here and I run 815live. What's your favorite memory at ${/\bVFW\b/.test(lead.venueName) ? 'the VFW' : lead.venueName}?`,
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
