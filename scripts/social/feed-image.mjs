// The daily post's two pictures, with the same 5 acts (user, 2026-12-19 and
// 2026-12-20; DESIGN.md "Daily post"), both laid out by feedImage():
//   FEED  1080x1350, the post. Facebook and profile grids may crop it to the
//         centre 1080x1080 (y 135-1215), so the headline, the acts and the yellow
//         bar stay inside that. Shared to a group it loses about 98 px off each
//         side, so text and lines stay inside x=130-950.
//   TALL  1080x1920, the Story and the Reel's last frame (reel.mjs). Text and
//         lines stay inside x=162-918, y=220-1536, clear of the apps' buttons.
// Everything is centred; only the paper, the bar and the skyline run full width.
//
// Every block's size comes from satori before it's placed, so names shrink or
// wrap but are never cut off and never overlap. If they still can't fit, it throws.
import { groupTime } from './group-post.mjs';
import { setHours } from './post-text.mjs';
import { C, FOOTER_H, SKY_H, footer, h, lineupHeader, measure, skyline, textWidth } from './lib.mjs';

export const FEED = {
  W: 1080, H: 1350, left: 130, inner: 820,
  minTop: 135, maxBottom: 1215, // the headline to the bar: the centre square
  top: 44, // above the wordmark
  title: 94, titleGap: 27, tape: 46, tapeGap: 18, headerGap: 12, // the last: clears the tape's tilt and shadow
  name: 58, quietName: 56, twoLines: 48, sub: 36,
  row: { pitch: 170, end: 20, below: 9 }, // the most a row spreads out; room under the last one; under an act
  bar: { h: 100, big: 38, small: 32 }, // full width, right on the skyline's rule
  skyline: 1350 - FOOTER_H,
};
export const TALL = {
  W: 1080, H: 1920, left: 162, inner: 756,
  minTop: 220, maxBottom: 1536,
  top: 242,
  title: 94, titleGap: 30, tape: 50, tapeGap: 26, headerGap: 20,
  name: 63, quietName: 63, twoLines: 58, sub: 42,
  row: { pitch: 220, end: 65, below: 16 },
  bar: { h: 120, big: 42, small: 36 },
  skyline: 1534, // then black to the bottom, under the apps' caption
};
const TITLE_INSET = 3; // the headline's letters start this far into its box
const RULE = 3;
// When tonight's acts and upcoming ones share the image, each group gets a
// labelled band in place of its top rule, so later dates can't be missed (user, 2026-12-21).
const BAND = { h: 52, size: 36, gap: 10 }; // gap: extra room under the band
const NAME = { oneLine: 40, min: 28 };
const SUB = { min: 26, floor: 24 };
const GRAY = 32 / 36; // the event beside the venue, next to the venue's size
const PAD = 4; // the least room above and below an act
const LEADING = 1.04;
const SUB_LEADING = 1.2;

// ---------- wording ----------
/** "6-8 + 9-11 PM" for sets with known ends, else the starts: "6 + 9 PM", "6 PM"; "Doors 7 PM" when that's all that's known. */
export function posterTime(e) {
  const sets = setHours(e)?.map((t) => t.replace(' to ', '-'));
  if (sets) return (sets.every((t) => / PM$/.test(t) && !/M-/.test(t)) ? sets.map((t, i) => (i < sets.length - 1 ? t.replace(/ PM$/, '') : t)) : sets).join(' + ');
  const times = e.times ?? [e.startTime];
  return (e.startIsDoors && times.length < 2 ? 'Doors ' : '') + groupTime(times).replace(/, | and /g, ' + ');
}
/** "Hard Rock Casino Rockford" -> "Hard Rock Casino", "Loves Park VFW Post 9759" -> "Loves Park VFW". */
export const posterVenue = (name) => name.replace(/ Post \d+$/, '').replace(/ Rockford$/, '');

const BAND_MAX = 24; // longer names may wrap inside
/** On a shared bill ("A + B"), no-break spaces keep each band's name on one line. */
export function keepBands(name) {
  const bands = name.split(' + ');
  if (bands.length < 2) return name;
  return bands.map((b) => (b.length <= BAND_MAX ? b.replace(/ /g, '\u00a0') : b)).join('\u00a0+ ');
}

/** The event beside the venue, without the act's name the row already shows: "The Ginja Jesus Toy Drive" -> "Toy Drive". */
export function posterEvent(title, names) {
  for (const name of names) {
    const start = title?.replace(/^the /i, '').toLowerCase().startsWith(`${name.toLowerCase()} `);
    const rest = start && title.replace(/^the /i, '').slice(name.length + 1).trim();
    if (rest && !/^(and|with|\W)/i.test(rest)) return rest;
  }
  return title;
}

// ---------- one act ----------
const ANTON = { fontFamily: 'Anton', fontWeight: 400 };
const BOLD = { fontFamily: 'Atkinson', fontWeight: 700 };
const PLAIN = { fontFamily: 'Atkinson', fontWeight: 400 };

const nameEl = (f, a, size) =>
  h('div', { display: 'block', width: f.inner, textAlign: 'center', textWrap: 'balance', ...ANTON, fontSize: size, lineHeight: LEADING, color: C.ink, textTransform: 'uppercase' }, keepBands(a.name));

// Time (an upcoming show's starts with its day: "Wed, Dec 23, 6 PM"), venue, event.
const subParts = (a, size) => [
  { text: a.day ? `${a.day}, ${a.when.replace(/^Doors/, 'doors')}` : a.when, style: { ...BOLD, fontSize: size, color: C.accent }, gap: 0.64 },
  { text: a.venue, style: { ...BOLD, fontSize: size, color: C.ink }, gap: 0.5 },
  a.event && { text: a.event, style: { ...PLAIN, fontSize: size * GRAY, color: C.muted }, gap: 0 },
].filter(Boolean).map((p, i, all) => (i < all.length - 1 ? p : { ...p, gap: 0 })); // a gap after the last would push the line off centre

const subEl = (f, a, size) =>
  h('div', { width: f.inner, flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'center' },
    subParts(a, size).map((p) => h('div', { display: 'block', maxWidth: f.inner, textAlign: 'center', lineHeight: SUB_LEADING, ...p.style, marginRight: p.gap * size }, p.text)));

async function subWidth(a, size) {
  let w = 0;
  for (const p of subParts(a, size)) w += (await textWidth(p.text, { fontFamily: p.style.fontFamily, fontWeight: p.style.fontWeight, fontSize: p.style.fontSize })) + p.gap * size;
  return w;
}

const actEl = (f, r) => h('div', { width: f.inner, flexDirection: 'column' }, nameEl(f, r.a, r.name), subEl(f, r.a, r.sub));
const linesOf = async (f, a, size) => Math.round((await measure(nameEl(f, a, size), f.inner)) / (size * LEADING));

// One line down to 40 px; below that, the largest size (to twoLines) that makes two lines.
async function nameSize(f, a, max) {
  const text = keepBands(a.name).toUpperCase();
  const fit = async (t) => Math.floor((max * (f.inner - 6)) / (await textWidth(t, { ...ANTON, fontSize: max })));
  const oneLine = Math.min(max, await fit(text));
  if (oneLine >= NAME.oneLine) return oneLine;
  const words = await Promise.all(text.split(/ +/).map(fit));
  let size = Math.max(NAME.min, Math.min(f.twoLines, ...words));
  while (size > NAME.min && (await linesOf(f, a, size)) > 2) size--;
  return size;
}

async function subSize(f, a) {
  const fit = Math.floor((f.sub * (f.inner - 6)) / (await subWidth(a, f.sub)));
  // Glyph widths run a little under the laid-out ones, so check the layout too.
  for (let size = Math.min(f.sub, fit); size >= SUB.min; size--)
    if ((await measure(subEl(f, a, size), f.inner)) < size * SUB_LEADING * 1.5) return size;
  return 30; // too long for one line: wraps
}

// `max` px, or smaller if `text` would be wider than the margins.
const fitted = async (f, text, style, max) => (text ? Math.min(max, Math.floor((max * (f.inner - 6)) / (await textWidth(text, { ...style, fontSize: max })))) : max);

// ---------- the image ----------
/**
 * headline: the words; pink: the ones in pink; quiet: upcoming shows fill it
 * (slightly smaller names); bar: [big line, small line or ''];
 * acts: 1-5 of { name, when, venue, event?, extra?, day? }; `extra`
 * follows the event only if the line still fits at full size.
 * Returns { element, layers, boxes: { title, date, acts, bar, skyline } } with
 * each box's top and bottom in image px. `layers` is the same picture in pieces
 * for the Reel: { base, acts, rules }; rules[i] is the line under act i.
 */
export async function feedImage({ headline, pink, dateText, acts, bar, quiet = false }, f = FEED) {
  const { inner } = f;
  const titleSize = await fitted(f, headline.replace(/ +/g, '  ').toUpperCase(), ANTON, f.title); // double spaces: about the header's 20 px gaps
  const header = lineupHeader(inner, headline, dateText, { center: true, titleGap: f.titleGap, titleSize, pink: pink.split(' '), tapeSize: f.tape, tapeGap: f.tapeGap });
  const headerBottom = f.top + (await measure(header, inner));
  const dateTop = headerBottom - (await measure(header.props.children[2], inner));
  const titleTop = dateTop - (await measure(header.props.children[1], inner)) + f.titleGap + TITLE_INSET;

  const barTop = f.skyline - f.bar.h;
  const bodyTop = Math.ceil(headerBottom) + f.headerGap;
  // The first upcoming act after tonight's: a "Coming up" band goes above it.
  const split = acts.findIndex((a) => a.day);
  const banded = split > 0;
  const room = barTop - bodyTop - (banded ? 2 * (BAND.h - RULE + BAND.gap) : 0);
  const barSize = [await fitted(f, bar[0], BOLD, f.bar.big), await fitted(f, bar[1], PLAIN, f.bar.small)];

  const rows = [];
  for (const act of acts) {
    const full = act.extra && { ...act, event: `${act.event}, ${act.extra}` };
    const a = full && (await subWidth(full, f.sub)) <= inner - 6 ? full : act;
    const r = { a, name: await nameSize(f, a, quiet ? f.quietName : f.name), sub: await subSize(f, a) };
    r.h = await measure(actEl(f, r), inner);
    rows.push(r);
  }
  const frame = RULE + PAD * 2;
  const total = () => rows.reduce((t, r) => t + r.h + frame, 0);
  // Too tall together: take the size off the tallest first, names before times.
  while (total() > room) {
    const r = rows.filter((x) => x.name > NAME.min || x.sub > SUB.floor).sort((x, y) => y.h - x.h)[0];
    if (!r) throw new Error(`feed image: ${acts.map((a) => a.name).join(' / ')} can't fit even at the smallest size`);
    if (r.name > NAME.min) r.name -= 1;
    else r.sub -= 1;
    r.h = await measure(actEl(f, r), inner);
  }

  // Equal rows when every act fits in one, else each row gets its own height
  // plus an equal share of what's left.
  const end = Math.min(f.row.end, Math.max(0, room - total())); // clear of the yellow bar
  const pitch = Math.min(f.row.pitch, (room - end) / rows.length);
  const equal = rows.every((r) => r.h + frame <= pitch);
  const share = (room - end - total()) / rows.length;
  const place = (top, style, ...kids) => h('div', { position: 'absolute', left: f.left, top, width: inner, ...style }, ...kids);
  const rules = [];
  const actEls = [];
  const actBoxes = [];
  const band = (top, label) => place(top, { height: BAND.h, alignItems: 'center' },
    h('div', { flexGrow: 1, height: RULE, background: C.ink }),
    h('div', { background: C.ink, color: C.yellow, fontFamily: 'Anton', fontSize: BAND.size, lineHeight: 1, padding: '8px 18px 6px', textTransform: 'uppercase' }, label),
    h('div', { flexGrow: 1, height: RULE, background: C.ink }));
  let y = bodyTop;
  for (const [i, r] of rows.entries()) {
    let rowH = equal ? pitch : r.h + frame + share;
    if (banded && (i === 0 || i === split)) {
      rules.push(band(y, i === 0 ? 'Tonight' : 'Coming up'));
      rowH += BAND.h - RULE + BAND.gap;
    } else rules.push(place(y, { height: RULE, background: C.ink }));
    // Sat on the bottom of its row, so the times line up down the page.
    const below = Math.max(PAD, Math.min((rowH - RULE - r.h) / 2, f.row.below));
    const top = y + rowH - below - r.h;
    actEls.push(place(top, {}, actEl(f, r)));
    actBoxes.push({ top: Math.floor(top), bottom: Math.floor(top + r.h), nameSize: r.name, subSize: r.sub, lines: await linesOf(f, r.a, r.name), event: r.a.event });
    y += rowH;
  }

  const boxes = {
    title: { top: Math.floor(titleTop), bottom: Math.ceil(dateTop) },
    date: { top: Math.floor(dateTop), bottom: Math.ceil(headerBottom) },
    acts: actBoxes,
    bar: { top: barTop, bottom: f.skyline },
    skyline: { top: f.skyline, bottom: f.H },
  };
  if (boxes.title.top < f.minTop || boxes.bar.bottom > f.maxBottom) throw new Error('feed image: content outside the safe area');

  const fixed = [
    place(f.top, {}, header),
    rules[0],
    h('div', { position: 'absolute', left: 0, top: barTop, width: f.W, height: f.bar.h, background: C.yellow, color: C.ink, flexDirection: 'column', alignItems: 'center', justifyContent: 'center' },
      h('div', { ...BOLD, fontSize: barSize[0], lineHeight: 1.1 }, bar[0]),
      bar[1] ? h('div', { ...PLAIN, fontSize: barSize[1], lineHeight: 1.2 }, bar[1]) : null),
    h('div', { position: 'absolute', left: 0, top: f.skyline }, f === TALL
      ? h('div', { width: f.W, height: f.H - f.skyline, flexDirection: 'column', background: C.ink },
        h('div', { width: f.W, height: 6, flexShrink: 0, background: C.ink }),
        h('div', { width: f.W, height: SKY_H - 6, flexShrink: 0, background: C.bg }, skyline(f.W, SKY_H - 6)))
      : footer(f.W, { line: true, note: 'Playing soon? Send it in:' })),
  ];
  const sheet = (background, kids) => h('div', { position: 'relative', width: f.W, height: f.H, ...(background && { background }), overflow: 'hidden' }, ...kids);
  return {
    element: sheet(C.bg, [...fixed, ...rules.slice(1), ...actEls]),
    layers: { base: sheet(C.bg, fixed), acts: actEls.map((e) => sheet(null, [e])), rules: rules.slice(1).map((e) => sheet(null, [e])) },
    boxes,
  };
}
