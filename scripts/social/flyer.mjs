// The pieces of the lineup flyers (DESIGN.md), shared by tonight.mjs and
// nye.mjs: header, section labels, rows, footer, and their measured heights.
import { slotTimes } from './lineup.mjs';
import { C, FOOTER_H, footer, h, measure, tape, wordmark } from './lib.mjs';

export function clock(t) {
  let hr = Number(t.slice(0, 2));
  const m = t.slice(3, 5);
  const ampm = hr >= 12 ? 'PM' : 'AM';
  hr = hr % 12 || 12;
  return m === '00' ? `${hr} ${ampm}` : `${hr}:${m} ${ampm}`;
}

// A row's time: "8 PM", "doors 7 PM" when only that is known, or "at 6:30 and 9" for an act merged from more slots (lineup.mjs).
export const timeText = (e) => (e.times?.length > 1 ? slotTimes(e.times) : `${e.startIsDoors ? 'doors ' : ''}${clock(e.startTime)}`);

const dayFmt = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
export const shortDay = (d) => dayFmt.format(new Date(`${d}T12:00:00Z`)); // 'Thu, Oct 29'

// A show flyer (DESIGN.md): newsprint, the date on a yellow tape strip, acts
// in Anton, time and venue in Atkinson Hyperlegible, heavy black rules
// between shows, the Rockford skyline with 815live.com at the bottom.
// Every block is measured by satori before packing, so nothing is clipped.
export const FORMATS = {
  // Feed posts (Instagram and Facebook portrait).
  feed: { W: 1080, H: 1350, safeTop: 0, safeBottom: 0, suffix: '' },
  // Stories: the apps cover the top and bottom 250 px, so content stays out of them.
  story: { W: 1080, H: 1920, safeTop: 250, safeBottom: 250, suffix: '-story' },
};
export const PAD = 64; // side margins
export const TOP = 44; // above the wordmark (inside the safe area)
export const GAP = 18; // header → body, body → footer
export const INNER = 1080 - PAD * 2;
// Two densities: the tight one is tried before a busy night splits onto more images.
export const DENSITY = {
  normal: { act: 42, sub: 26, pad: 12, rule: 4, label: 28, more: 26 },
  tight: { act: 34, sub: 23, pad: 7, rule: 3, label: 24, more: 23 },
};

export const dayShort = (d) => shortDay(d).replace(',', ''); // 'Thu Oct 29'

function subLine(e, d, withDay) {
  // Venues with more than one room note it like "On the Council Oak stage."
  // A merged row (lineup.mjs) shows a stage only when every slot shares it.
  const stageOf = (s) => s.notes?.match(/^On the (.+?) stage\.?$/i)?.[1];
  const stages = [...new Set((e.slots ?? [e]).map(stageOf))];
  const stage = stages.length === 1 ? stages[0] : undefined;
  const time = timeText(e);
  const when = withDay ? `${dayShort(e.date)} · ${time}` : time.replace(/^doors/, 'Doors');
  // The venue stands out: Atkinson 700 in ink like the time, at the same size;
  // the event title, stage and town stay 400 and muted (DESIGN.md).
  const parts = [
    e.eventTitle && { text: e.eventTitle },
    e.venueName && { text: e.venueName, venue: true },
    stage && { text: stage },
    e.town && { text: e.town },
    e.price && { text: e.price }, // nye.mjs only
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
export const itemEl = (it, d) => (it.label ? labelEl(it.label, d) : it.more ? moreEl(it.more, d) : rowEl(it.row, d, it));
const heights = new Map();
export async function itemH(it, d) {
  const key = `${d.act}|${d.pad}|${it.label ?? ''}|${it.more ?? ''}|${it.row ? `${it.row.venue}|${it.row.date}|${it.row.times?.join(',') ?? it.row.startTime}|${it.row.act}|${!!it.withDay}|${!!it.first}` : ''}`;
  if (!heights.has(key)) heights.set(key, await measure(itemEl(it, d), INNER));
  return heights.get(key);
}
export const sumH = async (items, d) => {
  let n = 0;
  for (const it of items) n += await itemH(it, d);
  return n;
};
// Mark the first row after each label.
export const firstAfterLabels = (items) => items.map((it, i) => (it.row && items[i - 1]?.label ? { ...it, first: true } : it));

// The header: wordmark (and "1 of 2"), the title in Anton with 815 in pink,
// the date on a strip of tape.
export function headerEl(title, dateText, i, total) {
  const words = title.split(' ');
  return h(
    'div',
    { width: INNER, flexDirection: 'column', flexShrink: 0 },
    h('div', { justifyContent: 'space-between', alignItems: 'center' },
      wordmark(58),
      total > 1 ? h('div', { background: C.ink, color: C.yellow, fontFamily: 'Anton', fontSize: 36, lineHeight: 1, padding: '10px 16px 8px', textTransform: 'uppercase' }, `${i + 1} of ${total}`) : null,
    ),
    h('div', { flexWrap: 'wrap', marginTop: 20, fontFamily: 'Anton', fontSize: 88, lineHeight: 0.95, textTransform: 'uppercase' },
      words.map((w, n) => h('div', { color: w === '815' ? C.accent : C.ink, marginRight: n < words.length - 1 ? 20 : 0 }, w)),
    ),
    tape(dateText, 42, { marginTop: 18, marginLeft: -4 }),
  );
}
export const headerH = (title, dateText) => measure(headerEl(title, dateText, 0, 2), INNER);

export const footerEl = (f) => footer(f.W, { safeBottom: f.safeBottom, note: 'Playing soon? Send it in:' });

export const bodyRoom = (f, hdr) => f.H - f.safeTop - f.safeBottom - TOP - hdr - GAP * 2 - FOOTER_H;

export function pageEl(f, title, dateText, items, d, i, total) {
  return h(
    'div',
    { width: f.W, height: f.H, background: C.bg, flexDirection: 'column', alignItems: 'center', overflow: 'hidden' },
    h('div', { width: f.W, height: f.safeTop + TOP, flexShrink: 0 }),
    headerEl(title, dateText, i, total),
    h('div', { width: INNER, flexGrow: 1, marginTop: GAP, marginBottom: GAP, flexDirection: 'column' }, items.map((it) => itemEl(it, d))),
    footerEl(f),
  );
}

