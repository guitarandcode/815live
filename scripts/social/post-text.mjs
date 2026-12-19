// The Facebook and Instagram posts for the daily image (style: the user's own
// Dec 19, 2026 posts). Every fact comes from the listing: act, event name,
// venue, town, times, and "downtown" from the venue's own record. Nothing about
// what a band sounds like or who a night is for, unless its name says so.
//
// User rules: no web address in the Facebook text (it's on the poster);
// Instagram points to the link in the bio. "at", never "@", except real
// Instagram handles.
import { groupTime } from './group-post.mjs';

const NUMBER = ['', '', 'two', 'three', 'four', 'five'];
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
 * Saturday, December 26". more: other shows that night. kinds: categories listed
 * in the next 7 days. Returns { fb, instagram } as lines.
 */
export function postText({ picks, day, more, kinds }) {
  const tonight = picks.filter((e) => !e.upcoming);
  // The night's first named event opens the post; without one, the first act.
  const lead = tonight.find((e) => e.eventTitle && e.artists.length) ?? tonight.find((e) => e.artists.length) ?? picks[0];
  const rest = picks.filter((e) => e !== lead);

  const post = (venue, lineup) => {
    const inTown = lead.town ? ` in ${lead.town}` : '';
    const when = `${lead.upcoming ? `on ${lead.upcoming}` : day}, ${hours(lead)}.`;
    const event = lead.eventTitle && `${THE.test(lead.eventTitle) && !NO_THE.test(lead.eventTitle) ? 'the ' : ''}${lead.eventTitle} at `;
    const opener = lead.artists.length
      ? `${lead.act} ${plural(lead) ? 'are' : 'is'} playing ${event || ''}${venue(lead)}${inTown} ${when}`
      : `${lead.act} is ${lead.upcoming ? `on ${lead.upcoming}` : day} at ${venue(lead)}${inTown}, ${hours(lead)}.`;
    const bullet = (e) => {
      const solo = e.eventTitle && e.artists.length === 1;
      return `• ${e.upcoming ? `${e.upcoming}: ` : ''}${e.act}${solo ? `, ${e.eventTitle}` : ''} at ${venue(e)}${e.town ? ` (${e.town})` : ''}, ${times(e)}${e.eventTitle && !solo ? ` (${e.eventTitle})` : ''}`;
    };
    const block = (head, rows) => (rows.length ? [head, ...rows.map(bullet), ''] : []);
    const downtown = tonight.filter((e) => e.downtown).map((e) => e.venueName);
    const favorite = /\bVFW\b/.test(lead.venueName) ? 'the VFW' : lead.venueName;
    return [
      `${opener}${CAUSE.test(lead.eventTitle ?? lead.act) ? ' Good music, good cause.' : ''}`,
      '',
      ...block(`More good reasons to go out ${day}:`, rest.filter((e) => !e.upcoming)),
      ...block('Coming up:', rest.filter((e) => e.upcoming)),
      ...(tonight.some((e) => e.downtown && e !== lead)
        ? [`Downtown needs us too. ${list(downtown)} ${downtown.length === 1 ? 'is' : downtown.length === 2 ? 'are both' : 'are all'} worth the trip.`, '']
        : []),
      `${picks.length > 1 ? `These ${NUMBER[picks.length]} are` : "That's"} just the start. ${lineup}`,
      '',
      `I'm Zach. I play guitar around here and I run 815live. What's your favorite memory at ${favorite}?`,
    ];
  };

  const names = [['karaoke', 'karaoke'], ['comedy', 'comedy'], ['bingo', 'bingo'], ['dj', 'DJ nights']].filter(([k]) => kinds.includes(k)).map(([, n]) => n);
  const plus = names.length ? `, plus ${list(names)} all week.` : '.';
  const full = more > 0 ? (day === 'tonight' ? "tonight's full lineup" : 'the full lineup') : 'the full calendar';
  const towns = [...new Set(picks.map((e) => e.city).filter((c) => c && c !== 'Rockford'))].map((c) => `#${c.replace(/\W/g, '')}`);
  return {
    fb: post((e) => e.venueName, `${full[0].toUpperCase()}${full.slice(1)} is on our site (the address is on the poster)${plus}`),
    instagram: [
      ...post((e) => (e.ig ? `@${e.ig}` : e.venueName), `Tap the link in our bio for ${full}${plus}`),
      '',
      ['#Rockford', '#RockfordIL', ...towns, '#LiveMusic', '#815'].join(' '),
    ],
  };
}
