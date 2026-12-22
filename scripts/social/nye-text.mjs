// The words of the New Year's Eve posts (nye.mjs): the opening line for each
// posting date and the three post texts. No files, no clock: tested in
// tests/nye.test.ts.
//
// Rules: "at" between act and venue, never "@"; one line per act per venue,
// with every start time; never "no live music listed"; no em-dashes; the page
// link in every text; nothing in a text but the post itself.
import { timeText } from './flyer.mjs';
import { clean, groupTime, townOf } from './group-post.mjs';
import { IG_CAP, igHandle, noEmDash, planTags } from './venue-tags.mjs';

export const PAGE_URL = 'https://815live.com/new-years-eve';
const PAGE_SHORT = PAGE_URL.replace('https://', '');
/** Instagram's caption limit. */
export const IG_MAX = 2200;

const OPENERS = [
  // From this posting date on (Dec 22, the first post, then Dec 26, 29 and 31).
  ['2026-12-31', "It's New Year's Eve! Here's what's on around the 815 tonight."],
  ['2026-12-29', "New Year's Eve is this Thursday. Still deciding? Here's the list."],
  ['2026-12-26', "New Year's Eve plans? Here's who's playing around the 815 on Thursday, December 31."],
  ['', "Our New Year's Eve guide is here! Get a jump on your plans: here's who's playing around the 815 on Thursday, December 31."],
];
/** The opening line for a post made on `night` ('YYYY-MM-DD', Chicago). */
export const openerFor = (night) => OPENERS.find(([from]) => night >= from)[1];

/** "$10", "free", or undefined when the cover isn't known. */
export const priceText = (cover) =>
  cover === undefined ? undefined : cover === null || cover === 0 ? 'free' : `$${Number.isInteger(cover) ? cover : cover.toFixed(2)}`;

/** True for a title that says only that it's New Year's Eve ("NYE Bash", "New Year's Eve Karaoke"). */
export const onlyNye = (title) =>
  !String(title ?? '')
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/\b(new years?|eve|nye|karaoke|party|bash|celebration)\b/g, '')
    .trim();

const bare = (e) => e.category === 'karaoke' && !e.artists?.length && onlyNye(e.title);
/** The act as a post names it: a plain karaoke night is just "Karaoke". */
export const actText = (e) => (bare(e) ? 'Karaoke' : e.act);

/**
 * The same row as the images show it. A plain karaoke night leads with its
 * venue (six rows reading "New Year's Eve Karaoke" say nothing), and a title
 * that only says New Year's Eve isn't repeated beside the act.
 */
export const imageRow = (e) => ({
  ...e,
  ...(bare(e) ? { act: e.venueName, venueName: undefined, town: e.city } : {}),
  eventTitle: onlyNye(e.eventTitle) ? undefined : e.eventTitle,
  price: priceText(e.cover),
});

const tail = (e, time) => [time, priceText(e.cover)].filter(Boolean).join(', ');

/** sections: [{ label, rows }] in guide order, rows merged by lineup.mjs. Returns the lines of each text. */
export function nyeTexts(sections, venues, night) {
  const opener = openerFor(night);
  const rows = sections.flatMap((s) => s.rows);
  const list = (line) => sections.flatMap(({ label, rows }) => [label.toUpperCase(), ...rows.map(line), '']);
  // "Easy Tiger (Loves Park)", but "The Overflowing Cup (Josiah's Place), Beloit".
  const town = (e) => (!e.town ? '' : e.venueName.endsWith(')') ? `, ${e.town}` : ` (${e.town})`);
  // "8 PM", "doors 7 PM", or "6:30 and 9 PM" for two sets.
  const when = (e) => (e.times?.length > 1 ? groupTime(e.times) : timeText(e));

  // Facebook: plain venue names.
  const fb = [
    `${opener} 🎉`,
    '',
    ...list((e) => `• ${actText(e)} at ${e.venueName}${town(e)}, ${tail(e, when(e))}`),
    `Details for every show: ${PAGE_URL}`,
    'Times can change, so check with the venue before you go.',
    'Playing or hosting? shows@815live.com',
    '',
    '#Rockford #RockfordIL #NewYearsEve #LiveMusic #815',
  ];

  // Instagram: verified venues as @handles, IG_CAP mentions at most.
  const plan = planTags(rows.map((e) => ({ venue: e.venue, category: e.category })), venues);
  let left = IG_CAP;
  const seen = new Set();
  const igVenue = (e) => {
    const firstsToCome = [...plan.igTagged].filter((v) => !seen.has(v)).length;
    if (!plan.igTagged.has(e.venue) || (seen.has(e.venue) && left <= firstsToCome)) return e.venueName;
    seen.add(e.venue);
    left--;
    return `@${igHandle(venues[e.venue])}`;
  };
  const instagram = [
    `${opener} 🎉`,
    '',
    ...list((e) => `• ${actText(e)} at ${igVenue(e)}${town(e)}, ${tail(e, when(e))}`),
    `Details for every show: ${PAGE_SHORT} (link in bio)`,
    'Times can change, so check with the venue before you go.',
    'Playing or hosting? shows@815live.com',
    '',
    '#Rockford #RockfordIL #NewYearsEve #LiveMusic #815',
  ];

  // Facebook groups: every line with the street address and town (some groups
  // decline posts without them), no hashtags or emoji.
  const groups = [
    opener,
    '',
    ...list((e) => {
      const v = venues[e.venue];
      return `${clean(actText(e))} at ${[clean(v.name), clean(v.address), townOf(v)].join(', ')}: ${tail(e, when(e))}`;
    }),
    `Details for every show: ${PAGE_SHORT}`,
    'Times can change, so check with the venue before you go.',
  ];

  return Object.fromEntries(Object.entries({ fb, instagram, groups }).map(([k, lines]) => [k, noEmDash(lines.join('\n')) + '\n']));
}
