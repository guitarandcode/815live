// "Tonight in the 815": the daily lineup as a show flyer (DESIGN.md), built
// from data/: one 1080x1350 feed image with 3 picks, 1080x1920 Stories with
// the whole lineup, and ready-to-paste captions with tags.
//
//   node scripts/social/tonight.mjs                 # today (Chicago)
//   node scripts/social/tonight.mjs --date 2026-10-31
//   node scripts/social/tonight.mjs --date 2026-10-31 --out /some/dir   # samples
//   node scripts/social/tonight.mjs --swap 2 5      # npm run social:swap 2 5
//
// Feed post (user, 2026-12-19): social/tonight-YYYY-MM-DD.jpg, always exactly
// one image (Facebook crops several into a collage): 3 acts in large type and
// "22 more shows tonight at 815live.com" (feed-image.mjs). picks.mjs suggests
// the 3 and 3 alternates; they're printed, written to -notes.txt and saved in
// social/picks/YYYY-MM-DD.json, which later runs keep. --swap changes one and
// rewrites the files. Suggestions for a date ahead aren't saved until the day
// itself, or until you swap one.
//
// Text: the Instagram caption -instagram.txt and the Facebook caption -fb.txt
// (the 3 picks and the link), the full lineup as the first Facebook comment
// -fb-comment.txt, the image-tag list -tags.txt, the Facebook venues to tag by
// hand -fb-tag-by-hand.txt and the Facebook group post -rockford-group.txt
// (group-post.mjs), then a report of venues missing social handles or addresses.
//
// Stories (-story.png; content stays out of the top and bottom 250 px) and the
// Reel carry the whole lineup. The Reel's pages are working files in
// social/reel-frames/YYYY-MM-DD[-N].png, not for posting; reel.mjs reads them.
// Busy nights first switch to a tighter layout, then spill onto more pages:
// -story-1.png, -story-2.png, each marked "1 of 2".
// Quiet nights (fewer than QUIET music listings) get one "Tonight + Coming Up"
// page instead: tonight's listings on top, then up to WEEK_MAX one-off shows
// from the next 7 days in the room left, soonest first. Coming-up highlights
// are one-off live music: no weekly nights, and no open mics, jams or DJs.
//
// On those pages, tonight is everything on the site's /tonight (same 4 AM
// rule), grouped by category in CATEGORIES order, so music leads and other
// events (trivia, bingo, karaoke, comedy; see src/lib/categories.ts) follow.
// Music always fits (busy nights spill onto more pages); other events take the
// room left on the last page, and when they don't fit, rows are dropped in
// DROP_FIRST order and a "+ N more at 815live.com" line is added. Shows are
// never cut off: acts wrap to as many lines as they need, every block is
// measured by satori before it's placed, and a page that would still overflow
// stops the run with an error instead of clipping.
//
// One entry per act per venue per night on the images and in the captions
// (lineup.mjs): an act with two slots at one venue gets one row or caption
// line, "at 6:30 and 9". The site and data/ keep one listing per slot.
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { CATEGORIES, CATEGORY_LABEL, isMusic } from '../../src/lib/categories.ts';
import { titleBesideNames } from '../../src/lib/names.ts';
import { buildNow, nightOf } from '../../src/lib/shows.ts';
import { addDays, chicagoDate } from '../../src/lib/time.ts';
import { FEED, feedImage } from './feed-image.mjs';
import { groupPost } from './group-post.mjs';
import { mergeSlots, slotTimes } from './lineup.mjs';
import { C, FOOTER_H, footer, h, lineupHeader, measure, render } from './lib.mjs';
import { recentVenues, resolvePicks, swapPicks } from './picks.mjs';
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

const QUIET = 3;
const WEEK_MAX = 6;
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
    .filter((r) => !oneOffs.some((s) => s.date === d && s.venue === r.venue && Math.abs(mins(s.startTime) - mins(r.startTime)) < 120))
    .map((r) => ({ ...r, date: d, weekly: true }));
const recurring = [date, nextDate].flatMap(rulesOn);

const toEvent = (e) => {
  const v = venues[e.venue];
  if (!v) throw new Error(`Unknown venue "${e.venue}"`);
  const names = (e.artists ?? []).map((a) => artists[a]?.name ?? a);
  return {
    ...e,
    category: e.category ?? 'live-music',
    act: names.length ? names.join(' + ') : e.title,
    // The title beside the acts, minus any act it repeats (names.ts):
    // "Mana Kintorso (Black Wednesday)" shows as "Black Wednesday".
    eventTitle: names.length ? titleBesideNames(e.title, names) : undefined,
    venueName: v.name,
    city: v.city,
    // Town shown after the venue: none for Rockford or when the name already says it.
    town: v.city === 'Rockford' || v.name.toLowerCase().includes(v.city.toLowerCase()) ? null : v.city,
    hometowns: (e.artists ?? []).map((a) => artists[a]?.hometown).filter(Boolean),
    artistPages: (e.artists ?? []).map((a) => artists[a]?.socials?.facebook).filter(Boolean),
  };
};
const byStart = (a, b) =>
  a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime) || a.venueName.localeCompare(b.venueName);

const all = [...oneOffs, ...recurring].filter((s) => nightOf(s) === date).map(toEvent).sort(byStart);
const events = all.filter((e) => isMusic(e.category));
const others = all.filter((e) => !isMusic(e.category));
// The images' rows: one per act per venue per night (lineup.mjs).
const imgEvents = mergeSlots(events, nightOf);
const imgOthers = mergeSlots(others, nightOf);
const quiet = events.length < QUIET;
const weekEnd = addDays(date, WEEK_DAYS);
const weekAll = quiet
  ? allShows.filter((s) => nightOf(s) > date && nightOf(s) <= weekEnd && isHighlight(s)).map(toEvent).sort(byStart)
  : [];
// Merged before the cap, so a double-slot act takes one place, not two.
const week = mergeSlots(weekAll, nightOf).slice(0, WEEK_MAX);

if (!events.length && !week.length && !others.length) {
  console.log(`Nothing listed for ${date} or the 7 days after. No image made.`);
  process.exit(0);
}

// ---------- formatting ----------
// Music first (live music leads), then the other events.
const SECTIONS = CATEGORIES.map((c) => [c, c === 'other' ? 'Other events' : CATEGORY_LABEL[c]]);
// When other events don't fit, rows go in this order (the latest first within each).
const DROP_FIRST = ['karaoke', 'trivia', 'bingo', 'other', 'comedy'];

function clock(t) {
  let hr = Number(t.slice(0, 2));
  const m = t.slice(3, 5);
  const ampm = hr >= 12 ? 'PM' : 'AM';
  hr = hr % 12 || 12;
  return m === '00' ? `${hr} ${ampm}` : `${hr}:${m} ${ampm}`;
}

// A row's time: "8 PM", or "at 6:30 and 9" for an act merged from more slots (lineup.mjs).
const timeText = (e) => (e.times?.length > 1 ? slotTimes(e.times) : clock(e.startTime));

const longDate = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(noon);
const dayFmt = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
const shortDay = (d) => dayFmt.format(new Date(`${d}T12:00:00Z`)); // 'Thu, Oct 29'
const isToday = date === today;
const heading = isToday ? 'Tonight' : longDate.split(',')[0];

// ---------- layout ----------
// A show flyer (DESIGN.md): newsprint, the date on a yellow tape strip, acts
// in Anton, time and venue in Atkinson Hyperlegible, heavy black rules
// between shows, the Rockford skyline with 815live.com at the bottom.
// Every block is measured by satori before packing, so nothing is clipped.
const FRAMES = join(OUT, 'reel-frames');
const FORMATS = {
  // The Reel's pages (reel.mjs), kept apart from the files to post.
  reel: { W: 1080, H: 1350, safeTop: 0, safeBottom: 0, file: (n) => join(FRAMES, `${date}${n}.png`) },
  // Stories: the apps cover the top and bottom 250 px, so content stays out of them.
  story: { W: 1080, H: 1920, safeTop: 250, safeBottom: 250, file: (n) => join(OUT, `tonight-${date}-story${n}.png`) },
};
const PAD = 64; // side margins
const TOP = 44; // above the wordmark (inside the safe area)
const GAP = 18; // header → body, body → footer
const INNER = 1080 - PAD * 2;
// Two densities: the tight one is tried before a busy night splits onto more images.
const DENSITY = {
  normal: { act: 42, sub: 26, pad: 12, rule: 4, label: 28, more: 26 },
  tight: { act: 34, sub: 23, pad: 7, rule: 3, label: 24, more: 23 },
};

const dayShort = (d) => shortDay(d).replace(',', ''); // 'Thu Oct 29'

function subLine(e, d, withDay) {
  // Venues with more than one room note it like "On the Council Oak stage."
  // A merged row (lineup.mjs) shows a stage only when every slot shares it.
  const stageOf = (s) => s.notes?.match(/^On the (.+?) stage\.?$/i)?.[1];
  const stages = [...new Set((e.slots ?? [e]).map(stageOf))];
  const stage = stages.length === 1 ? stages[0] : undefined;
  const time = timeText(e);
  const when = withDay ? `${dayShort(e.date)} · ${time}` : time;
  // The venue stands out: Atkinson 700 in ink like the time, at the same size;
  // the event title, stage and town stay 400 and muted (DESIGN.md).
  const parts = [
    e.eventTitle && { text: e.eventTitle },
    { text: e.venueName, venue: true },
    stage && { text: stage },
    e.town && { text: e.town },
  ].filter(Boolean);
  // One block of plain inline spans (h() would make them flex boxes), so a
  // wrapped line starts at the left edge, not under the venue (2026-11-23).
  // The time's spaces don't break, so it always stays on one line.
  const bold = { fontWeight: 700, color: C.ink };
  const span = (text, style = {}) => ({ type: 'span', props: { style, children: text } });
  return h('div', { display: 'block', fontFamily: 'Atkinson', fontSize: d.sub, lineHeight: 1.3, color: C.muted, marginTop: 4 },
    span(when.replace(/ /g, '\u00a0'), bold),
    parts.map((p, i) => [span(i ? ' · ' : '\u00a0· '), span(p.text, p.venue ? bold : {})]));
}

// A show: act(s) in Anton, wrapping as needed (never clamped), then time and venue.
// `first` rows in a section get no rule above them (the label sits there).
function rowEl(e, d, { withDay = false, first = false } = {}) {
  return h(
    'div',
    { width: INNER, flexShrink: 0, flexDirection: 'column', paddingTop: d.pad, paddingBottom: d.pad, borderTop: first ? 'none' : `${d.rule}px solid ${C.ink}` },
    h('div', { display: 'block', fontFamily: 'Anton', fontSize: d.act, lineHeight: 1.02, color: C.ink, textTransform: 'uppercase' }, e.act),
    subLine(e, d, withDay),
  );
}
const labelEl = (text, d) =>
  h('div', { width: INNER, flexShrink: 0, paddingTop: d.pad + 4, paddingBottom: 2, fontFamily: 'Anton', fontSize: d.label, lineHeight: 1.1, color: C.accent, textTransform: 'uppercase', borderTop: `${d.rule}px solid ${C.ink}` }, text);
const moreEl = (n, d) =>
  h('div', { width: INNER, flexShrink: 0, paddingTop: d.pad, paddingBottom: d.pad, borderTop: `${d.rule}px solid ${C.ink}`, fontFamily: 'Atkinson', fontWeight: 700, fontSize: d.more, color: C.ink }, `+ ${n} more at 815live.com`);

// Items: { label }, { row, withDay?, first? } or { more }. Labels open with a rule,
// so the row right after a label skips its own.
const itemEl = (it, d) => (it.label ? labelEl(it.label, d) : it.more ? moreEl(it.more, d) : rowEl(it.row, d, it));
const heights = new Map();
async function itemH(it, d) {
  const key = `${d.act}|${it.label ?? ''}|${it.more ?? ''}|${it.row ? `${it.row.venue}|${it.row.date}|${it.row.times?.join(',') ?? it.row.startTime}|${it.row.act}|${!!it.withDay}|${!!it.first}` : ''}`;
  if (!heights.has(key)) heights.set(key, await measure(itemEl(it, d), INNER));
  return heights.get(key);
}
const sumH = async (items, d) => {
  let n = 0;
  for (const it of items) n += await itemH(it, d);
  return n;
};
// Mark the first row after each label.
const firstAfterLabels = (items) => items.map((it, i) => (it.row && items[i - 1]?.label ? { ...it, first: true } : it));

const sectionItems = (list, { withDay = false } = {}) => {
  const items = [];
  for (const [cat, label] of SECTIONS) {
    const rows = list.filter((e) => e.category === cat);
    if (rows.length) items.push({ label }, ...rows.map((row) => ({ row, withDay })));
  }
  return firstAfterLabels(items);
};

// Other events in `room`: drop rows (DROP_FIRST, latest first) until they and
// the "+ N more" line fit. Music is never dropped.
async function fitOthers(room, d) {
  const kept = [...imgOthers];
  const build = () => {
    const items = sectionItems(kept);
    const more = imgOthers.length - kept.length;
    return more ? [...items, { more }] : items;
  };
  while (kept.length && (await sumH(build(), d)) > room) {
    const cat = DROP_FIRST.find((c) => kept.some((e) => e.category === c));
    kept.splice(kept.findLastIndex((e) => e.category === cat), 1);
  }
  let items = build();
  if (!kept.length && (await sumH(items, d)) > room) {
    console.warn(`no room for the "+ ${imgOthers.length} more" line`);
    items = [];
  }
  return { items, height: await sumH(items, d) };
}

const headerEl = (title, dateText, i, total) =>
  lineupHeader(INNER, title, dateText, { badge: total > 1 ? `${i + 1} of ${total}` : null });
const headerH = (title, dateText) => measure(headerEl(title, dateText, 0, 2), INNER);

const footerEl = (f) => footer(f.W, { safeBottom: f.safeBottom, note: 'Playing soon? Send it in:' });

const bodyRoom = (f, hdr) => f.H - f.safeTop - f.safeBottom - TOP - hdr - GAP * 2 - FOOTER_H;

function pageEl(f, title, dateText, items, d, i, total) {
  return h(
    'div',
    { width: f.W, height: f.H, background: C.bg, flexDirection: 'column', alignItems: 'center', overflow: 'hidden' },
    h('div', { width: f.W, height: f.safeTop + TOP, flexShrink: 0 }),
    headerEl(title, dateText, i, total),
    h('div', { width: INNER, flexGrow: 1, marginTop: GAP, marginBottom: GAP, flexDirection: 'column' }, items.map((it) => itemEl(it, d))),
    footerEl(f),
  );
}

// Busy and average nights: everything on one image if it fits, at normal size
// and then tight; then music on one tight image with other events in the room
// left; then music split over images (tight), other events on the last one.
async function planNight(room) {
  const music = sectionItems(imgEvents);
  for (const d of [DENSITY.normal, DENSITY.tight]) {
    const all = [...music, ...sectionItems(imgOthers)];
    if ((await sumH(all, d)) <= room) return { d, pages: [all] };
  }
  const d = DENSITY.tight;
  const musicH = await sumH(music, d);
  if (musicH <= room) return { d, pages: [[...music, ...(await fitOthers(room - musicH, d)).items]] };

  const pages = [];
  let page = [];
  let used = 0;
  const moreRoom = imgOthers.length ? await itemH({ more: imgOthers.length }, d) : 0;
  // The last music row also leaves room under it for a "+ N more" line.
  const lastMusic = sectionItems(imgEvents).filter((it) => it.row).at(-1)?.row;
  for (const [cat, label] of SECTIONS.filter(([c]) => isMusic(c))) {
    const rows = imgEvents.filter((e) => e.category === cat);
    let first = true; // the next row opens this section on this image (label above it)
    let continued = false;
    for (const row of rows) {
      const labelH = await itemH({ label }, d);
      const need = (first ? labelH : 0) + (await itemH({ row, first }, d)) + (row === lastMusic ? moreRoom : 0);
      // Start a new image rather than overflow (and never strand a label at the bottom).
      if (used + need > room && page.length) {
        pages.push(page);
        page = [];
        used = 0;
        continued = !first;
        first = true;
      }
      if (first) {
        const l = { label: continued ? `${label} (cont.)` : label };
        page.push(l);
        used += await itemH(l, d);
      }
      const it = { row, first };
      page.push(it);
      used += await itemH(it, d);
      first = false;
    }
  }
  page.push(...(await fitOthers(room - used, d)).items);
  pages.push(page);
  return { d, pages };
}

const reelRoomFor = async (title, dateText) => bodyRoom(FORMATS.reel, await headerH(title, dateText));

// Quiet nights (fewer than QUIET music listings): one image with tonight, then
// as much of the coming week as fits. The week list is chosen on the
// Reel's page (the texts use it); the taller Story shows the same list.
const nothingTonight = !all.length;
const dateLine = longDate;
let weekShown = [];
let quietItems = [];
let qTitle = '';
if (quiet) {
  const d = DENSITY.normal;
  const tonightItems = sectionItems(imgEvents);
  // Room is figured with the longest title this night could get.
  const room = await reelRoomFor(nothingTonight ? 'Coming up in the 815' : `${heading} + coming up`, dateLine);
  const musicH = await sumH(tonightItems, d);
  const qOthers = await fitOthers(room - musicH, d);
  let weekRoom = room - musicH - qOthers.height - (nothingTonight ? 0 : await itemH({ label: 'Coming up' }, d));
  for (const [n, e] of week.entries()) {
    const it = { row: e, withDay: true, first: n === 0 };
    const rh = await itemH(it, d);
    if (rh > weekRoom) break;
    weekShown.push(e);
    weekRoom -= rh;
  }
  // Posts never say "No live music listed" (user rule, 2026-11-07): a night with
  // nothing on it posts only "Coming up", and with nothing coming up, nothing.
  if (nothingTonight && !weekShown.length) {
    console.log(`Nothing listed for ${date} and no room for the week. No image made.`);
    process.exit(0);
  }
  qTitle = nothingTonight ? 'Coming up in the 815' : weekShown.length ? `${heading} + coming up` : `${heading} in the 815`;
  const weekItems = weekShown.map((row, n) => ({ row, withDay: true, first: n === 0 && nothingTonight }));
  quietItems = firstAfterLabels([
    ...tonightItems,
    ...qOthers.items,
    ...(weekShown.length && !nothingTonight ? [{ label: 'Coming up' }] : []),
    ...weekItems,
  ]);
}

// ---------- the feed post's 3 picks (picks.mjs) ----------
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
mkdirSync(OUT, { recursive: true });
// Old Reel pages go first: this date's (there may be fewer now) and past days'.
mkdirSync(FRAMES, { recursive: true });
for (const f of readdirSync(FRAMES)) {
  const d = f.match(/^(\d{4}-\d{2}-\d{2})(-\d+)?\.png$/)?.[1];
  if (d && (d === date || d < today)) rmSync(join(FRAMES, f));
}
for (const [name, f] of Object.entries(FORMATS)) {
  const title = quiet ? qTitle : `${heading} in the 815`;
  const hdr = await headerH(title, dateLine);
  const room = bodyRoom(f, hdr);
  const plan = quiet ? { d: DENSITY.normal, pages: [quietItems] } : await planNight(room);
  for (const [i, items] of plan.pages.entries()) {
    // Checked after packing too: nothing may run off the image.
    const used = await sumH(items, plan.d);
    if (used > room) throw new Error(`${name} page ${i + 1} overflows by ${Math.ceil(used - room)} px`);
    const n = plan.pages.length > 1 ? `-${i + 1}` : '';
    await render(pageEl(f, title, dateLine, items, plan.d, i, plan.pages.length), f.W, f.H, f.file(n));
  }
}

// ---------- the feed image ----------
const feedTitle = !picked.picks.some(isUpcoming) ? `${heading} in the 815`
  : picked.picks.every(isUpcoming) ? 'Coming up in the 815' : `${heading} + coming up`;
const longDay = (d) => new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`));
const moreCount = tonightRows.length - picked.picks.filter((e) => !isUpcoming(e)).length;
const feed = await feedImage({
  title: feedTitle,
  dateText: dateLine,
  acts: picked.picks.map((e) => ({
    name: e.act,
    when: timeText(e),
    venue: e.venueName,
    town: e.town,
    label: isUpcoming(e) ? `Coming up ${longDay(nightOf(e))}` : undefined,
  })),
  more: moreCount,
  moreWhen: heading,
});
await render(feed.element, FEED.W, FEED.H, join(OUT, `tonight-${date}.jpg`));

// ---------- caption ----------
// Post files hold ONLY the post text, ready to paste (user rule, 2026-11-07):
// tonight-DATE-instagram.txt is the Instagram caption (verified venues as
// @handle; reel.mjs reads its hashtag line) and -fb.txt the Facebook caption
// (plain venue names, never IG handles; pasted @mentions don't link there).
// Both lead with the top pick, then the other two, then the link (user,
// 2026-12-19). -fb-comment.txt is the full lineup, for the first comment;
// reel.mjs reads its title line. Anything meant for the poster goes elsewhere:
// -notes.txt (the picks, how to swap, artist Facebook Pages to tag; also
// printed here), -tags.txt the Instagram handles to tag on the image, and
// -fb-tag-by-hand.txt the top FB_TOP venues to tag by hand on Facebook (name
// and page URL, one per line; empty when none). All start with tonight-DATE so
// the daily job's cleanup removes them. See venue-tags.mjs for the order.
const captionRows = [];
// The texts list the merged rows too: one line per act per venue per night.
const captionAll = [...imgEvents, ...imgOthers];
for (const [cat] of SECTIONS) for (const e of captionAll.filter((e) => e.category === cat)) captionRows.push(e);
const appearances = [
  ...captionRows.map((e) => ({ venue: e.venue, category: e.category })),
  ...weekShown.map((e) => ({ venue: e.venue, category: e.category, coming: true })),
];
const plan = planTags(appearances, venues);

const townText = (e) => (e.town ? ` (${e.town})` : '');
// Facebook: "at", never "@" (every @ fires FB's Page search; user rule 2026-11-07).
const line = (e, where = e.venueName) => `• ${isUpcoming(e) ? `${shortDay(e.date)}: ` : ''}${e.act} at ${where}${townText(e)}, ${timeText(e)}`;

// The picks: the top one opens the post, then the other two, then the link.
function caption(where, calendar) {
  const [top, ...rest] = picked.picks;
  const day = isUpcoming(top) ? longDay(nightOf(top)) : isToday ? 'tonight' : longDate;
  const time = top.times?.length > 1 ? timeText(top) : `at ${timeText(top)}`;
  const block = (head, rows) => (rows.length ? [head, ...rows.map((e) => line(e, where(e))), ''] : []);
  return [
    `${top.act} at ${where(top)}${townText(top)}, ${day} ${time} 🎶`,
    '',
    ...block(isToday ? 'Also tonight:' : `Also ${heading}:`, rest.filter((e) => !isUpcoming(e))),
    ...block('Coming up:', rest.filter(isUpcoming)),
    `Full calendar: ${calendar}`,
    'Got a show? shows@815live.com',
    '',
    '#Rockford #RockfordIL #LiveMusic #815',
  ];
}
// Instagram: a verified venue is its @handle. Lines read "Act at Venue" so a
// handle never follows a bare @. Links don't work in IG captions, so the
// calendar line says "link in bio".
const igWhere = (e) => (igHandle(venues[e.venue]) ? `@${igHandle(venues[e.venue])}` : e.venueName);
const igLines = caption(igWhere, 'link in bio');
const fbLines = caption((e) => e.venueName, 'https://815live.com');

// The whole lineup, ready to paste as the first comment on the Facebook post.
const commentLines = [nothingTonight ? 'Coming Up in the 815 🎶' : `${isToday ? 'Tonight' : longDate}${weekShown.length ? ' + Coming Up' : ''} in the 815 🎶`, ''];
for (const [cat, label] of SECTIONS) {
  const rows = tonightRows.filter((e) => e.category === cat);
  if (rows.length) commentLines.push(label.toUpperCase(), ...rows.map((e) => line(e)), '');
}
const comingUp = weekShown.filter(on);
if (comingUp.length) commentLines.push('COMING UP', ...comingUp.map((e) => line(e)), '');
commentLines.push('Full calendar: https://815live.com');

const pagesToTag = [...new Set([...events, ...weekShown].flatMap((e) => e.artistPages))];
const pickLine = (e, n) => `  ${n}. ${isUpcoming(e) ? `${shortDay(e.date)}: ` : ''}${e.act} at ${e.venueName}, ${timeText(e)}`;
const dateFlag = isToday ? '' : ` -- --date ${date}`;
const noteLines = [
  ...picked.state.replaced.map((r) => `PICK REPLACED: ${r}`),
  `Picks on the image${picked.state.chosen ? ' (your choice, saved)' : ''}:`,
  ...picked.picks.map((e, i) => pickLine(e, i + 1)),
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
write(join(OUT, `tonight-${date}-fb-comment.txt`), commentLines);
// Tag order: venues the caption doesn't mention first.
const inCaption = new Set(picked.picks.map((e) => e.venue));
plan.imageTags.sort((a, b) => inCaption.has(a) - inCaption.has(b));
write(join(OUT, `tonight-${date}-tags.txt`), plan.imageTags.map((h) => `@${igHandle(venues[h])}`));
write(join(OUT, `tonight-${date}-fb-tag-by-hand.txt`), fbTagLines);
// The "What's Happening in Rockford IL?" group post: the -fb-comment.txt lineup (tonight,
// then the coming-up rows), every line with its venue's address and town.
const groupRows = [...captionRows, ...weekShown];
const group = groupPost(groupRows, venues, {
  tonightOnly: !weekShown.length,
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
