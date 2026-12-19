// The daily feed post: one 1080x1350 image with 3 acts in large type (user,
// 2026-12-19; DESIGN.md "Daily post"). Facebook and profile grids may crop it
// to the centre 1080x1080 (y 135-1215), so the title, the acts and the yellow
// bar stay inside that; only the wordmark and the bottom strip are outside.
//
// Every block's height comes from satori before it's placed, so names shrink or
// wrap but are never cut off and never overlap. If they still can't fit, it throws.
import { C, FOOTER_H, footer, h, lineupHeader, measure, textWidth } from './lib.mjs';

export const FEED = { W: 1080, H: 1350 };
const CROP_TOP = (FEED.H - FEED.W) / 2;
const PAD = 64;
const INNER = FEED.W - PAD * 2;
const TOP = 44; // above the wordmark
const TITLE_GAP = 36; // wordmark to title: puts the title's box 8 px inside the crop
const RULE = 5;
const BAR_H = 84;
const BAR_GAP = 16; // bar to skyline
const NAME = { max: 92, min: 36, oneLine: 72 }; // a name that fits one line at 72+ shrinks instead of wrapping
const SUB = { max: 46, min: 30, oneLine: 38 };
const ROW_PAD = 10;

const BAND_MAX = 24; // longer names may wrap inside

/** On a shared bill ("A + B"), no-break spaces keep each band's name on one line. */
export function keepBands(name) {
  const bands = name.split(' + ');
  if (bands.length < 2) return name;
  return bands.map((b) => (b.length <= BAND_MAX ? b.replace(/ /g, '\u00a0') : b)).join('\u00a0+ ');
}

const nameStyle = (fontSize) => ({ fontFamily: 'Anton', fontSize, lineHeight: 1.04, color: C.ink, textTransform: 'uppercase' });
const span = (text, style = {}) => ({ type: 'span', props: { style, children: text } });

function actEl(a, nameSize, subSize) {
  const bold = { fontWeight: 700, color: C.ink };
  return h('div', { width: INNER, flexShrink: 0, flexDirection: 'column' },
    // Upcoming shows carry their day, in pink, so they can't be taken for tonight's.
    a.label ? h('div', { fontFamily: 'Anton', fontSize: 34, lineHeight: 1.15, color: C.accent, textTransform: 'uppercase' }, a.label) : null,
    h('div', { display: 'block', ...nameStyle(nameSize) }, keepBands(a.name)),
    h('div', { display: 'block', fontFamily: 'Atkinson', fontSize: subSize, lineHeight: 1.2, color: C.muted, marginTop: 4 },
      // The time and the first dot never break apart.
      span(`${a.when.replace(/ /g, '\u00a0')}\u00a0· `, bold), span(a.venue, bold), a.town ? span(` · ${a.town}`) : []));
}

/** Largest size that keeps `text` on one line if that's `oneLine` or more, else the largest whose longest word fits. */
async function startSize(text, style, { max, oneLine }) {
  const at = async (t) => Math.floor((INNER * max) / Math.max(INNER, (await textWidth(t, { ...style, fontSize: max })) + 4));
  const whole = await at(text);
  if (whole >= oneLine) return whole;
  return Math.min(max, ...(await Promise.all(text.split(/ +/).map(at))));
}

/**
 * acts: 1-3 of { name, when, venue, town?, label? }. `more` shows are left for
 * the bar ("22 more shows tonight at 815live.com"; none, no bar).
 * Returns { element, barText, boxes: { title, date, acts, bar, skyline } } with
 * each box's top and bottom in image px.
 */
export async function feedImage({ title, dateText, acts, more, moreWhen }) {
  const header = lineupHeader(INNER, title, dateText, { titleGap: TITLE_GAP });
  const headerBottom = TOP + (await measure(header, INNER));
  const dateH = await measure(header.props.children[2], INNER);
  const titleH = await measure(header.props.children[1], INNER);
  const titleTop = headerBottom - dateH - titleH;
  const titleGlyphs = { top: Math.floor(titleTop + TITLE_GAP), bottom: Math.ceil(headerBottom - dateH) };

  const skylineTop = FEED.H - FOOTER_H;
  const barText = more > 0 ? `${more} more ${more === 1 ? 'show' : 'shows'} ${moreWhen} at 815live.com` : '';
  const barTop = skylineTop - BAR_GAP - BAR_H;
  const bodyTop = Math.ceil(headerBottom) + 20; // clears the tape's tilt and shadow
  const bodyBottom = barText ? barTop - 14 : skylineTop - 18;

  const rows = [];
  for (const a of acts) {
    const row = {
      a,
      name: await startSize(keepBands(a.name).toUpperCase(), nameStyle(0), NAME),
      sub: await startSize(`${a.when} · ${a.venue}${a.town ? ` · ${a.town}` : ''}`, { fontFamily: 'Atkinson', fontWeight: 700 }, SUB),
    };
    row.h = await measure(actEl(a, row.name, row.sub), INNER);
    rows.push(row);
  }
  // Too tall together: take the size off the tallest block first, names before times.
  const room = bodyBottom - bodyTop - rows.length * (RULE + ROW_PAD * 2);
  while (rows.reduce((t, r) => t + r.h, 0) > room) {
    const can = (r) => r.name > NAME.min || r.sub > SUB.min;
    const r = rows.filter(can).sort((x, y) => y.h - x.h)[0];
    if (!r) throw new Error(`feed image: ${acts.map((a) => a.name).join(' / ')} can't fit even at the smallest size`);
    if (r.name > NAME.min) r.name = Math.max(NAME.min, r.name - 2);
    else r.sub = Math.max(SUB.min, r.sub - 2);
    r.h = await measure(actEl(r.a, r.name, r.sub), INNER);
  }

  // Share the room left over above and below each act (up to a point, so one act doesn't float).
  const spare = Math.min(40, (room - rows.reduce((t, r) => t + r.h, 0)) / (rows.length * 2));
  const place = (top, style, ...kids) => h('div', { position: 'absolute', left: PAD, top, width: INNER, ...style }, ...kids);
  const els = [];
  const actBoxes = [];
  let y = bodyTop;
  for (const r of rows) {
    els.push(place(y, { height: RULE, background: C.ink }));
    const top = y + RULE + ROW_PAD + spare;
    els.push(place(top, {}, actEl(r.a, r.name, r.sub)));
    actBoxes.push({ top: Math.floor(top), bottom: Math.ceil(top + r.h), nameSize: r.name, subSize: r.sub });
    y = top + r.h + ROW_PAD + spare;
  }
  const barSize = barText ? Math.floor(Math.min(56, (56 * (INNER - 56)) / (await textWidth(barText.toUpperCase(), { fontFamily: 'Anton', fontSize: 56 })))) : 0;

  const boxes = {
    title: titleGlyphs,
    date: { top: Math.floor(headerBottom - dateH), bottom: Math.ceil(headerBottom) },
    acts: actBoxes,
    bar: barText ? { top: barTop, bottom: barTop + BAR_H } : null,
    skyline: { top: skylineTop, bottom: FEED.H },
  };
  const last = boxes.bar ?? actBoxes.at(-1);
  if (boxes.title.top < CROP_TOP || last.bottom > FEED.H - CROP_TOP) throw new Error('feed image: content outside the centre square');

  const element = h('div', { position: 'relative', width: FEED.W, height: FEED.H, background: C.bg, overflow: 'hidden' },
    place(TOP, {}, header),
    els,
    barText
      ? place(barTop, { height: BAR_H, background: C.yellow, alignItems: 'center', justifyContent: 'center', ...{ fontFamily: 'Anton', fontSize: barSize, lineHeight: 1, color: C.ink, textTransform: 'uppercase' } }, barText)
      : null,
    h('div', { position: 'absolute', left: 0, top: skylineTop }, footer(FEED.W, { note: 'Playing soon? Send it in:' })),
  );
  return { element, barText, boxes };
}
