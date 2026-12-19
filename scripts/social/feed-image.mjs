// The daily feed post: one 1080x1350 image with up to 5 acts (user, 2026-12-19;
// DESIGN.md "Daily post"). Facebook and profile grids may crop it to the centre
// 1080x1080 (y 135-1215), so the headline, the acts and the yellow bar stay
// inside that; only the wordmark and the bottom strip are outside. Shared to a
// group it loses about 98 px off each side, so everything is centred and text and
// lines stay inside SIDES; only the paper, the bar and the skyline run full width.
//
// Every block's size comes from satori before it's placed, so names shrink or
// wrap but are never cut off and never overlap. If they still can't fit, it throws.
import { groupTime } from './group-post.mjs';
import { setHours } from './post-text.mjs';
import { C, FOOTER_H, footer, h, lineupHeader, measure, textWidth } from './lib.mjs';

export const FEED = { W: 1080, H: 1350 };
const CROP_TOP = (FEED.H - FEED.W) / 2;
/** Text and lines stay between x=130 and 950 (user, 2026-12-19); the Stories too. */
export const SIDES = { left: 130, width: 820 };
const INNER = SIDES.width;
const TOP = 44; // above the wordmark
const TITLE = { size: 94, gap: 30 }; // the gap puts the headline just inside the crop
const RULE = 3;
const BAR = { h: 100, big: 38, small: 32 }; // full width, right on the skyline's rule
const NAME = { max: 62, oneLine: 40, twoLines: 48, min: 28 };
const SUB = { max: 36, min: 26, floor: 24 };
const GRAY = 32 / 36; // the event beside the venue, next to the venue's size
const ROW = { pad: 4, pitch: 170 }; // the least room around an act; the most a row spreads out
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

// ---------- one act ----------
const ANTON = { fontFamily: 'Anton', fontWeight: 400 };
const BOLD = { fontFamily: 'Atkinson', fontWeight: 700 };
const PLAIN = { fontFamily: 'Atkinson', fontWeight: 400 };

const nameEl = (a, size) =>
  h('div', { display: 'block', width: INNER, textAlign: 'center', textWrap: 'balance', ...ANTON, fontSize: size, lineHeight: LEADING, color: C.ink, textTransform: 'uppercase' }, keepBands(a.name));

// Day (upcoming shows, on yellow so it can't be taken for tonight), time, venue, event.
const subParts = (a, size) => [
  a.day && { text: a.day.toUpperCase(), style: { ...ANTON, fontSize: size * 0.8, color: C.ink, background: C.yellow, padding: `${size * 0.1}px ${size * 0.25}px 0` }, gap: 0.4 },
  { text: a.when, style: { ...BOLD, fontSize: size, color: C.accent }, gap: 0.64 },
  { text: a.venue, style: { ...BOLD, fontSize: size, color: C.ink }, gap: 0.5 },
  a.event && { text: a.event, style: { ...PLAIN, fontSize: size * GRAY, color: C.muted }, gap: 0 },
].filter(Boolean);

const subEl = (a, size) =>
  h('div', { width: INNER, flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'center' },
    subParts(a, size).map((p) => h('div', { display: 'block', maxWidth: INNER, textAlign: 'center', lineHeight: SUB_LEADING, ...p.style, marginRight: p.gap * size }, p.text)));

async function subWidth(a, size) {
  let w = 0;
  for (const p of subParts(a, size)) w += (await textWidth(p.text, { fontFamily: p.style.fontFamily, fontWeight: p.style.fontWeight, fontSize: p.style.fontSize })) + p.gap * size;
  return w + (a.day ? size * 0.5 : 0);
}

const actEl = (r) => h('div', { width: INNER, flexDirection: 'column' }, nameEl(r.a, r.name), subEl(r.a, r.sub));
const linesOf = async (a, size) => Math.round((await measure(nameEl(a, size), INNER)) / (size * LEADING));

// One line down to 40 px; below that, the largest size (to 48) that makes two lines.
async function nameSize(a) {
  const text = keepBands(a.name).toUpperCase();
  const fit = async (t) => Math.floor((NAME.max * (INNER - 6)) / (await textWidth(t, { ...ANTON, fontSize: NAME.max })));
  const oneLine = Math.min(NAME.max, await fit(text));
  if (oneLine >= NAME.oneLine) return oneLine;
  const words = await Promise.all(text.split(/ +/).map(fit));
  let size = Math.max(NAME.min, Math.min(NAME.twoLines, ...words));
  while (size > NAME.min && (await linesOf(a, size)) > 2) size--;
  return size;
}

async function subSize(a) {
  const fit = Math.floor((SUB.max * (INNER - 6)) / (await subWidth(a, SUB.max)));
  return fit >= SUB.min ? Math.min(SUB.max, fit) : 30; // too long for one line: wraps
}

// `max` px, or smaller if `text` would be wider than the margins.
const fitted = async (text, style, max) => (text ? Math.min(max, Math.floor((max * (INNER - 6)) / (await textWidth(text, { ...style, fontSize: max })))) : max);

// ---------- the image ----------
/**
 * headline: [black words, pink words]; bar: [big line, small line or ''];
 * acts: 1-5 of { name, when, venue, event?, extra?, day? }; `extra`
 * follows the event only if the line still fits at full size.
 * Returns { element, boxes: { title, date, acts, bar, skyline } } with each
 * box's top and bottom in image px.
 */
export async function feedImage({ headline, dateText, acts, bar }) {
  const titleSize = await fitted(headline.join('  ').replace(/ +/g, '  ').toUpperCase(), ANTON, TITLE.size); // double spaces: about the header's 20 px gaps
  const header = lineupHeader(INNER, headline.join(' '), dateText, { center: true, titleGap: TITLE.gap, titleSize, pink: headline[1].split(' ') });
  const headerBottom = TOP + (await measure(header, INNER));
  const dateTop = headerBottom - (await measure(header.props.children[2], INNER));
  const titleTop = dateTop - (await measure(header.props.children[1], INNER)) + TITLE.gap;

  const skylineTop = FEED.H - FOOTER_H;
  const barTop = skylineTop - BAR.h;
  const bodyTop = Math.ceil(headerBottom) + 12; // clears the tape's tilt and shadow
  const room = barTop - bodyTop;

  const barSize = [await fitted(bar[0], BOLD, BAR.big), await fitted(bar[1], PLAIN, BAR.small)];

  const rows = [];
  for (const act of acts) {
    const full = act.extra && { ...act, event: `${act.event}, ${act.extra}` };
    const a = full && (await subWidth(full, SUB.max)) <= INNER - 6 ? full : act;
    const r = { a, name: await nameSize(a), sub: await subSize(a) };
    r.h = await measure(actEl(r), INNER);
    rows.push(r);
  }
  const frame = RULE + ROW.pad * 2;
  const total = () => rows.reduce((t, r) => t + r.h + frame, 0);
  // Too tall together: take the size off the tallest first, names before times.
  while (total() > room) {
    const r = rows.filter((x) => x.name > NAME.min || x.sub > SUB.floor).sort((x, y) => y.h - x.h)[0];
    if (!r) throw new Error(`feed image: ${acts.map((a) => a.name).join(' / ')} can't fit even at the smallest size`);
    if (r.name > NAME.min) r.name -= 1;
    else r.sub -= 1;
    r.h = await measure(actEl(r), INNER);
  }

  // Equal rows when every act fits in one, else each row gets its own height
  // plus an equal share of what's left.
  const pitch = Math.min(ROW.pitch, room / rows.length);
  const equal = rows.every((r) => r.h + frame <= pitch);
  const share = (room - total()) / rows.length;
  const place = (top, style, ...kids) => h('div', { position: 'absolute', left: SIDES.left, top, width: INNER, ...style }, ...kids);
  const els = [];
  const actBoxes = [];
  let y = bodyTop;
  for (const r of rows) {
    const rowH = equal ? pitch : r.h + frame + share;
    els.push(place(y, { height: RULE, background: C.ink }));
    // Sat on the bottom of its row, so the times line up down the page.
    const below = Math.max(ROW.pad, Math.min((rowH - RULE - r.h) / 2, 9));
    const top = y + rowH - below - r.h;
    els.push(place(top, {}, actEl(r)));
    actBoxes.push({ top: Math.floor(top), bottom: Math.floor(top + r.h), nameSize: r.name, subSize: r.sub, lines: await linesOf(r.a, r.name), event: r.a.event });
    y += rowH;
  }

  const boxes = {
    title: { top: Math.floor(titleTop), bottom: Math.ceil(dateTop) },
    date: { top: Math.floor(dateTop), bottom: Math.ceil(headerBottom) },
    acts: actBoxes,
    bar: { top: barTop, bottom: skylineTop },
    skyline: { top: skylineTop, bottom: FEED.H },
  };
  if (boxes.title.top < CROP_TOP || boxes.bar.bottom > FEED.H - CROP_TOP) throw new Error('feed image: content outside the centre square');

  const element = h('div', { position: 'relative', width: FEED.W, height: FEED.H, background: C.bg, overflow: 'hidden' },
    place(TOP, {}, header),
    els,
    h('div', { position: 'absolute', left: 0, top: barTop, width: FEED.W, height: BAR.h, background: C.yellow, color: C.ink, flexDirection: 'column', alignItems: 'center', justifyContent: 'center' },
      h('div', { ...BOLD, fontSize: barSize[0], lineHeight: 1.1 }, bar[0]),
      bar[1] ? h('div', { ...PLAIN, fontSize: barSize[1], lineHeight: 1.2 }, bar[1]) : null),
    h('div', { position: 'absolute', left: 0, top: skylineTop }, footer(FEED.W, { line: true, note: 'Playing soon? Send it in:' })),
  );
  return { element, boxes };
}
