// "Tonight in the 815": the daily post (DESIGN.md), built from data/: one
// 1080x1350 feed image and one 1080x1920 Story with the same 5 picks, and
// ready-to-paste captions with tags.
//
//   node scripts/social/tonight.mjs                 # today (Chicago)
//   node scripts/social/tonight.mjs --date 2026-10-31
//   node scripts/social/tonight.mjs --date 2026-10-31 --out /some/dir   # samples
//   node scripts/social/tonight.mjs --swap 2 6      # npm run social:swap 2 6
//
// Images (feed-image.mjs): social/tonight-YYYY-MM-DD.jpg, always exactly one
// (Facebook crops several into a collage), and tonight-YYYY-MM-DD-story.png, which
// is also the Reel's last frame. What they show is saved for reel.mjs in
// social/reel-frames/YYYY-MM-DD.json. The whole lineup is in the post texts and
// on the site. Short nights fill up with other events, then upcoming shows, and
// the headline becomes "Tonight + coming up".
//
// Picks: picks.mjs suggests the 5 and the alternates; they're printed, written
// to -notes.txt and saved in social/picks/YYYY-MM-DD.json, which later runs
// keep. --swap changes one and rewrites the files. Suggestions for a date ahead
// aren't saved until the day itself, or until you swap one.
//
// Text: the Instagram caption -instagram.txt and the Facebook caption -fb.txt
// (post-text.mjs: the user's own format; tonight's whole lineup, then the poster's upcoming shows),
// the image-tag list -tags.txt, the Facebook venues to tag by
// hand -fb-tag-by-hand.txt and the Facebook group post -rockford-group.txt
// (group-post.mjs), then a report of venues missing social handles or addresses.
//
// Tonight is everything on the site's /tonight (same 4 AM rule). Upcoming shows
// are one-off live music in the next 7 days: no weekly nights, open mics, jams or DJs.
//
// One entry per act per venue per night on the images and in the captions
// (lineup.mjs): an act with two slots at one venue gets one row or caption
// line, "at 6:30 and 9". The site and data/ keep one listing per slot.
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { CATEGORIES, isMusic } from '../../src/lib/categories.ts';
import { eventName } from '../../src/lib/names.ts';
import { buildNow, nightOf } from '../../src/lib/shows.ts';
import { addDays, chicagoDate } from '../../src/lib/time.ts';
import { FEED, TALL, feedImage, posterEvent, posterTime, posterVenue } from './feed-image.mjs';
import { groupPost } from './group-post.mjs';
import { mergeSlots } from './lineup.mjs';
import { shortDay, timeText } from './flyer.mjs';
import { render } from './lib.mjs';
import { NOT_EVENT, recentVenues, resolvePicks, swapPicks } from './picks.mjs';
import { barLines, isMorning, postText } from './post-text.mjs';
import { FB_TOP, IG_CAP, fbPage, handleStatus, igHandle, noEmDash, planTags } from './venue-tags.mjs';

const ROOT = join(import.meta.dirname, '../..');
// --out DIR writes somewhere else (samples); the daily job uses social/.
const argOut = process.argv.indexOf('--out');
const OUT = argOut > -1 ? process.argv[argOut + 1] : join(ROOT, 'social');

// ---------- data ----------
const DATA = resolve(ROOT, process.env.SITE_DATA ?? 'data'); // SITE_DATA: tests, like the site build
const load = (dir) =>
  Object.fromEntries(
    readdirSync(join(DATA, dir))
      .filter((f) => f.endsWith('.json'))
      .map((f) => [f.slice(0, -5), { id: `${dir}/${f.slice(0, -5)}`, ...JSON.parse(readFileSync(join(DATA, dir, f), 'utf8')) }]),
  );

const today = chicagoDate(buildNow());
const argDate = process.argv.indexOf('--date');
const date = argDate > -1 ? process.argv[argDate + 1] : today;
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`Bad --date: ${date}`);

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const noon = new Date(`${date}T12:00:00Z`);
const mins = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

const WEEK_DAYS = 7;

const venues = load('venues');
const artists = load('artists');
const showFiles = load('shows');
const allShows = Object.values(showFiles).filter((s) => !s.placeholder && (s.status ?? 'scheduled') !== 'cancelled');

// Tonight runs until 4 AM, so the next date's early-morning shows count too.
const nextDate = addDays(date, 1);
const oneOffs = allShows.filter((s) => s.date === date || s.date === nextDate);
const HIGHLIGHT_CATEGORIES = ['live-music'];
const isHighlight = (s) =>
  HIGHLIGHT_CATEGORIES.includes(s.category ?? 'live-music') && !/\bjam\b/i.test(s.title ?? '');
// Recurring nights, minus any that a one-off at the same venue replaces (same rule as the site).
const rules = Object.values(load('recurring')).filter((r) => !r.placeholder);
const rulesOn = (d) =>
  rules
    .filter((r) => r.weekday === WEEKDAYS[new Date(`${d}T12:00:00Z`).getUTCDay()])
    .filter((r) => !r.months || r.months.includes(Number(d.slice(5, 7))))
    .filter((r) => !(r.skip ?? []).includes(d))
    .filter((r) => !allShows.some((s) => s.date === d && s.venue === r.venue && Math.abs(mins(s.startTime) - mins(r.startTime)) < 120))
    .map((r) => ({ ...r, date: d, weekly: true }));
const recurring = [date, nextDate].flatMap(rulesOn);

const toEvent = (e) => {
  const v = venues[e.venue];
  if (!v) throw new Error(`Unknown venue "${e.venue}"`);
  const names = (e.artists ?? []).map((a) => artists[a]?.name ?? a);
  return {
    ...e,
    artists: e.artists ?? [],
    category: e.category ?? 'live-music',
    act: names.length ? names.join(' + ') : e.title,
    // The title beside the acts, minus any act it repeats (names.ts):
    // "Mana Kintorso (Black Wednesday)" shows as "Black Wednesday", and
    // "The Ginja Jesus Toy Drive" stays whole.
    names,
    eventTitle: names.length ? eventName(e.title, names) : undefined,
    venueName: v.name,
    city: v.city,
    // Town shown after the venue: none for Rockford or when the name already says it.
    town: v.city === 'Rockford' || v.name.toLowerCase().includes(v.city.toLowerCase()) ? null : v.city,
    downtown: v.city === 'Rockford' && /\bdowntown Rockford\b/i.test(v.description ?? ''),
    ig: igHandle(v),
    artistPages: (e.artists ?? []).map((a) => artists[a]?.socials?.facebook).filter(Boolean),
  };
};
const byStart = (a, b) =>
  a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime) || a.venueName.localeCompare(b.venueName);

const all = [...oneOffs, ...recurring].filter((s) => nightOf(s) === date).map(toEvent).sort(byStart);
const events = all.filter((e) => isMusic(e.category));
const weekEnd = addDays(date, WEEK_DAYS);

// ---------- formatting ----------
// Music first (live music leads), then the other events.
const SECTIONS = CATEGORIES.map((c) => [c]);

const longDate = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(noon);
const isToday = date === today;
const heading = isToday ? 'Tonight' : longDate.split(',')[0];

// ---------- the feed post's 5 picks (picks.mjs) ----------
const on = (e) => e.status !== 'postponed'; // cancelled ones are already out
const tonightRows = mergeSlots(all.filter(on), nightOf);
const weekRows = mergeSlots(
  allShows.filter((s) => on(s) && nightOf(s) > date && nightOf(s) <= weekEnd && isHighlight(s) && s.artists?.length).map(toEvent).sort(byStart),
  nightOf,
);
const picksFile = (d) => join(OUT, 'picks', `${d}.json`);
const loadPicks = (d) => {
  if (!existsSync(picksFile(d))) return null;
  try {
    return JSON.parse(readFileSync(picksFile(d), 'utf8'));
  } catch (err) {
    throw new Error(`Can't read the saved picks in ${picksFile(d)} (left as it is): ${err.message}`);
  }
};
// What happened to a saved pick that isn't on its night any more.
function why(p) {
  const shows = p.ids.map((id) => id.startsWith('shows/') && showFiles[id.slice(6)]).filter(Boolean);
  const status = shows.map((s) => s.status).find((s) => s === 'cancelled' || s === 'postponed');
  if (status) return status;
  const moved = shows.find((s) => nightOf(s) !== nightOf({ ...s, date: p.date }));
  return moved ? `now on ${shortDay(moved.date)}` : 'no longer listed';
}
const picksFor = (saved, keepAlternates) =>
  resolvePicks({ saved, date, tonight: tonightRows, week: weekRows, recent: recentVenues(date, loadPicks), why, keepAlternates });

const argSwap = process.argv.indexOf('--swap');
let picked = picksFor(loadPicks(date), argSwap > -1);
if (argSwap > -1) {
  const words = process.argv.slice(argSwap + 1).filter((a, i, list) => !a.startsWith('--') && !['--date', '--out'].includes(list[i - 1]));
  try {
    picked = picksFor(swapPicks(picked.state, words, [...tonightRows, ...weekRows]), true);
  } catch (err) {
    console.error(err.message); // a typo, not a crash: nothing was changed
    process.exit(1);
  }
}
if (!picked.picks.length) {
  console.log(`Nothing on for ${date} or the 7 days after. No image made.`);
  process.exit(0);
}
// Made by hand: always saved. Suggestions: only on the day, when the listings are in.
if (picked.state.chosen || isToday) {
  mkdirSync(join(OUT, 'picks'), { recursive: true });
  writeFileSync(picksFile(date), `${JSON.stringify(picked.state, null, 2)}\n`);
}
const isUpcoming = (e) => nightOf(e) > date;
// Shows as the image and posts name them: "Long-Shot Unplugged" is the act, not an event called "Unplugged".
const named = (e) => (e.eventTitle && NOT_EVENT.test(e.eventTitle) ? { ...e, act: `${e.act} ${e.eventTitle}`, eventTitle: undefined } : e);
const shown = picked.picks.map((e) => ({
  ...named(e),
  upcoming: isUpcoming(e) ? shortDay(nightOf(e)) : undefined,
}));
const upcoming = picked.picks.filter(isUpcoming);
mkdirSync(OUT, { recursive: true });
// The Reel's working files: this date's and past days' go first.
const FRAMES = join(OUT, 'reel-frames');
mkdirSync(FRAMES, { recursive: true });
for (const f of readdirSync(FRAMES)) {
  const d = f.match(/^(\d{4}-\d{2}-\d{2})(-\d+\.png|\.png|-title\.txt|\.json)$/)?.[1];
  if (d && (d === date || d < today)) rmSync(join(FRAMES, f));
}

// ---------- the images ----------
// Categories with anything on from tonight through the 7 days after (the same week "Coming up" uses).
const weekDates = Array.from({ length: WEEK_DAYS + 1 }, (_, i) => addDays(date, i));
const kinds = [...allShows.filter((s) => on(s) && weekDates.includes(nightOf(s))), ...weekDates.flatMap(rulesOn)].map((s) => s.category ?? 'live-music');
const notPicked = SECTIONS.flatMap(([cat]) => tonightRows.filter((e) => e.category === cat)).filter((e) => !picked.picks.includes(e));
const bar = barLines({ more: notPicked.filter((e) => !isMorning(e)).length, whose: isToday ? "tonight's" : `${heading}'s`, kinds, quiet: upcoming.length > 0 });
const noneTonight = upcoming.length === picked.picks.length;
const someLater = !noneTonight && upcoming.length > 0; // tonight, filled up with upcoming shows
const poster = {
  headline: someLater ? `${heading} + coming up` : `Going out ${noneTonight ? 'this week?' : `${heading}?`}`,
  pink: someLater ? heading : noneTonight ? 'this week?' : `${heading}?`,
  quiet: someLater || noneTonight,
  dateText: longDate,
  acts: shown.map((e) => ({
    name: e.act,
    day: e.upcoming,
    when: posterTime(e),
    venue: posterVenue(e.venueName),
    event: [e.upcoming ? undefined : posterEvent(e.eventTitle, e.names), e.town].filter(Boolean).join(', '),
    extra: e.eventTitle && e.downtown && !someLater ? 'downtown' : undefined,
  })),
  bar,
};
// The same words for both, and for the Reel (reel.mjs), plus its caption's first line.
const caption = `${noneTonight ? 'Coming Up' : `${isToday ? 'Tonight' : longDate}${someLater ? ' + Coming Up' : ''}`} in the 815 🎶`;
await render((await feedImage(poster)).element, FEED.W, FEED.H, join(OUT, `tonight-${date}.jpg`));
await render((await feedImage(poster, TALL)).element, TALL.W, TALL.H, join(OUT, `tonight-${date}-story.png`));
writeFileSync(join(FRAMES, `${date}.json`), `${JSON.stringify({ caption, poster }, null, 2)}\n`);
console.log(`Yellow bar: ${bar.filter(Boolean).join(' / ')}`);

// ---------- caption ----------
// Post files hold ONLY the post text, ready to paste (user rule, 2026-11-07):
// tonight-DATE-instagram.txt is the Instagram caption (verified venues as
// @handle) and -fb.txt the Facebook caption (plain venue names, never IG
// handles; pasted @mentions don't link there). Their wording is post-text.mjs,
// the user's format: never change it unless asked (CLAUDE.md). Anything meant for the poster goes elsewhere:
// -notes.txt (the picks, how to swap, artist Facebook Pages to tag; also
// printed here), -tags.txt the Instagram handles to tag on the image, and
// -fb-tag-by-hand.txt the top FB_TOP venues to tag by hand on Facebook (name
// and page URL, one per line; empty when none). All start with tonight-DATE so
// the daily job's cleanup removes them. See venue-tags.mjs for the order.
const captionRows = [];
// The texts list the merged rows too: one line per act per venue per night.
for (const [cat] of SECTIONS) for (const e of tonightRows.filter((e) => e.category === cat)) captionRows.push(e);
const appearances = [
  ...captionRows.map((e) => ({ venue: e.venue, category: e.category })),
  ...upcoming.map((e) => ({ venue: e.venue, category: e.category, coming: true })),
];
const plan = planTags(appearances, venues);

// The post (the user's format, post-text.mjs): the Reel's headline, TONIGHT with
// every listing that night in start-time order, then the poster's COMING UP.
const { fb: fbLines, instagram: igLines } = postText({
  header: caption,
  picks: shown,
  others: notPicked.map(named),
});
const pagesToTag = [...new Set([...events, ...upcoming].flatMap((e) => e.artistPages))];
const pickLine = (e, n) => `  ${n}. ${isUpcoming(e) ? `${shortDay(e.date)}: ` : ''}${e.act} at ${e.venueName}, ${timeText(e)}`;
const dateFlag = isToday ? '' : ` -- --date ${date}`;
const noteLines = [
  ...picked.state.replaced.map((r) => `PICK REPLACED: ${r}`),
  `Picks on the image${picked.state.chosen ? ' (your choice, saved)' : ''}:`,
  ...picked.picks.map((e, i) => pickLine(e, i + 1)),
  ...picked.leftOut.map((e) => `NOT ON THE IMAGE: ${e.act} at ${e.venueName}, ${timeText(e)} (a venue you always list). Add it: npm run social:swap ${picked.picks.length} "${e.act}"${dateFlag}`),
  ...(picked.alternates.length
    ? ['Alternates:', ...picked.alternates.map((e, i) => pickLine(e, picked.picks.length + i + 1)),
      `To swap: npm run social:swap 1 ${picked.picks.length + 1}${dateFlag} (puts number ${picked.picks.length + 1} in spot 1), or use part of a name instead of the second number`]
    : []),
  ...(pagesToTag.length ? ['', 'Artist Facebook Pages to tag when you post:', ...pagesToTag] : []),
];
// The venues named in the post first, then the rest of the lineup's.
const fbTop = [...new Set([...picked.picks.map((e) => e.venue).filter((v) => fbPage(venues[v])), ...plan.fbTop])].slice(0, FB_TOP);
const fbTagLines = fbTop.map((s) => `${venues[s].name}: ${fbPage(venues[s])}`);

const write = (path, lines) => {
  writeFileSync(path, noEmDash(lines.length ? lines.join('\n') + '\n' : ''));
  console.log(`wrote ${path}`);
};
write(join(OUT, `tonight-${date}-instagram.txt`), igLines);
write(join(OUT, `tonight-${date}-fb.txt`), fbLines);
// Tag order: venues the caption doesn't mention first.
const inCaption = new Set(picked.picks.map((e) => e.venue));
plan.imageTags.sort((a, b) => inCaption.has(a) - inCaption.has(b));
write(join(OUT, `tonight-${date}-tags.txt`), plan.imageTags.map((h) => `@${igHandle(venues[h])}`));
write(join(OUT, `tonight-${date}-fb-tag-by-hand.txt`), fbTagLines);
// The "What's Happening in Rockford IL?" group post: the whole lineup (tonight, then the
// coming-up rows), every line with its venue's address and town.
const groupRows = [...captionRows, ...upcoming];
const group = groupPost(groupRows, venues, {
  tonightOnly: !upcoming.length,
  musicOnly: groupRows.every((e) => isMusic(e.category)),
});
write(join(OUT, `tonight-${date}-rockford-group.txt`), group.lines);
write(join(OUT, `tonight-${date}-notes.txt`), noteLines);
console.log(noteLines.join('\n'));
if (plan.imageTags.length > IG_CAP) console.log(`note: ${plan.imageTags.length} image tags; Instagram allows ${IG_CAP} per image, so use the first ${IG_CAP}`);

// Report: tonight's venues with missing or unverified handles.
const todo = plan.needsWork.map((s) => handleStatus(s, venues[s])).filter(Boolean);
console.log(`venue tags: ${plan.imageTags.length} image tags, ${fbTop.length} Facebook to tag by hand`);
if (group.missingAddress.length)
  console.log(`venues with no street address (left off the group post; add "address" in data/venues):\n${group.missingAddress.map((s) => `  - ${venues[s].name} (data/venues/${s}.json)`).join('\n')}`);
if (todo.length) console.log(`venues to fill in (npm run social:handles for all):\n${todo.map((t) => `  - ${t}`).join('\n')}`);
