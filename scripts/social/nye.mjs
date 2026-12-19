// New Year's Eve posts, built from the same listings as /new-years-eve
// (src/lib/nye.ts): numbered flyer images with the whole list, and three texts.
//
//   npm run social:nye                          # the opening line for today (Chicago)
//   npm run social:nye -- --date 2026-12-29     # as if posted that day
//   npm run social:nye -- --out /some/dir       # somewhere other than social/
//
// Writes social/nye-2026-N.png (feed, 1080x1350) and nye-2026-story-N.png
// (1080x1920), then nye-2026-fb.txt, -instagram.txt and -groups.txt, which hold
// only the post. Safe to rerun: its own old images are removed first, so a
// shorter list leaves no stale page behind. Once the night is over (4 AM on
// January 1) it writes nothing.
//
// Unlike the daily images nothing is ever dropped: the list runs over as many
// pages as it needs at full text size. Facebook crops the images of a
// multi-image post, so page 1 keeps its headline, date, counts and link inside
// the middle square and makes sense alone.
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { titleBesideNames } from '../../src/lib/names.ts';
import { NYE, NYE_GROUPS, chicagoNight, onNye } from '../../src/lib/nye.ts';
import { byStart, nightOf } from '../../src/lib/shows.ts';
import { formatDay } from '../../src/lib/time.ts';
import { DENSITY, FORMATS, GAP, INNER, TOP, itemEl, sumH } from './flyer.mjs';
import { C, SKY_H, STRIP_H, footer, h, measure, render, tape, wordmark } from './lib.mjs';
import { mergeSlots } from './lineup.mjs';
import { IG_MAX, PAGE_URL, imageRow, nyeTexts } from './nye-text.mjs';

const ROOT = join(import.meta.dirname, '../..');
const DATA = process.env.SITE_DATA ? join(ROOT, process.env.SITE_DATA) : join(ROOT, 'data');
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);
const OUT = arg('--out') ?? join(ROOT, 'social');
const night = arg('--date') ?? chicagoNight(new Date());
if (!/^\d{4}-\d{2}-\d{2}$/.test(night)) throw new Error(`Bad --date: ${night}`);
if (night > NYE) {
  console.log(`New Year's Eve (${NYE}) has passed. Nothing written.`);
  process.exit(0);
}

// ---------- data ----------
const load = (dir) =>
  Object.fromEntries(
    readdirSync(join(DATA, dir))
      .filter((f) => f.endsWith('.json'))
      .map((f) => [f.slice(0, -5), JSON.parse(readFileSync(join(DATA, dir, f), 'utf8'))]),
  );
const venues = load('venues');
const artists = load('artists');
const events = onNye(Object.values(load('shows')))
  .filter((s) => (s.status ?? 'scheduled') === 'scheduled')
  .map((s) => {
    const v = venues[s.venue];
    const names = (s.artists ?? []).map((a) => artists[a].name);
    return {
      ...s,
      category: s.category ?? 'live-music',
      act: names.length ? names.join(' + ') : s.title,
      eventTitle: names.length ? titleBesideNames(s.title, names) : undefined,
      venueName: v.name,
      city: v.city,
      town: v.city === 'Rockford' || v.name.toLowerCase().includes(v.city.toLowerCase()) ? null : v.city,
    };
  })
  .sort((a, b) => byStart(a, b) || a.venueName.localeCompare(b.venueName));
const sections = NYE_GROUPS.map(({ label, categories }) => ({
  label,
  rows: mergeSlots(events.filter((e) => categories.includes(e.category)), nightOf),
})).filter((s) => s.rows.length);
if (!sections.length) {
  console.log('Nothing listed for New Year\'s Eve. Nothing written.');
  process.exit(0);
}

// ---------- images ----------
const PADS = [12, 10, 8]; // space above and below a row
const TITLE = "New Year's Eve in the 815";
const words = (size, gap) =>
  TITLE.split(' ').map((w) => h('div', { color: w === '815' ? C.accent : C.ink, marginRight: gap, fontSize: size }, w));
const badge = (i, n) =>
  n > 1 && h('div', { background: C.ink, color: C.yellow, fontFamily: 'Anton', fontSize: 36, lineHeight: 1, padding: '10px 16px 8px' }, `${i + 1}/${n}`);

// Page 1: the headline starts 143 px down, below what a square crop takes off.
const counts = sections.map((s) => `${s.label} ${s.rows.length}`).join(' · ');
const bigHeader = (n) =>
  h('div', { width: INNER, flexDirection: 'column', flexShrink: 0 },
    h('div', { justifyContent: 'space-between', alignItems: 'center' }, wordmark(58), badge(0, n)),
    h('div', { flexDirection: 'column', marginTop: 36, fontFamily: 'Anton', lineHeight: 0.98, textTransform: 'uppercase' },
      h('div', {}, words(116, 24).slice(0, 3)),
      h('div', {}, words(116, 24).slice(3))),
    tape(formatDay(NYE), 46, { marginTop: 18, marginLeft: -4 }),
    h('div', { marginTop: 20, fontFamily: 'Atkinson', fontWeight: 700, fontSize: 30, lineHeight: 1.25, color: C.ink }, counts),
  );
const smallHeader = (i, n) =>
  h('div', { width: INNER, flexDirection: 'column', flexShrink: 0 },
    h('div', { justifyContent: 'space-between', alignItems: 'center' }, wordmark(58), badge(i, n)),
    h('div', { marginTop: 16, alignItems: 'center', justifyContent: 'space-between' },
      h('div', { fontFamily: 'Anton', lineHeight: 1, textTransform: 'uppercase' }, words(52, 12)),
      tape('Thu Dec 31', 34),
    ),
  );
const header = (i, n) => (i === 0 ? bigHeader(n) : smallHeader(i, n));
const linkBar = h('div', { width: INNER, flexShrink: 0, justifyContent: 'center', background: C.accent, color: C.white, fontFamily: 'Anton', fontSize: 40, lineHeight: 1, padding: '14px 0 10px', textTransform: 'uppercase' },
  `Full list: ${PAGE_URL.replace('https://', '')}`);
const LINK_H = await measure(linkBar, INNER);
const HEAD_H = [await measure(bigHeader(9), INNER), await measure(smallHeader(1, 9), INNER)];
const roomOn = (f, i) =>
  f.H - f.safeTop - f.safeBottom - TOP - GAP * 2 - (i === 0 ? HEAD_H[0] + LINK_H + GAP + SKY_H + STRIP_H : HEAD_H[1] + 6 + STRIP_H);

/** Every row in order, filling page 1 and then pages of `later` px at most. */
async function paginate(first, later, d) {
  const pages = [[]];
  let used = 0;
  for (const { label, rows } of sections) {
    let open = false; // this section's label is on the current page
    for (const [n, e] of rows.entries()) {
      const row = imageRow(e);
      const items = (cont) => (open ? [{ row }] : [{ label: cont ? `${label} (cont.)` : label }, { row, first: true }]);
      let add = items(n > 0);
      let need = await sumH(add, d);
      if (used + need > (pages.length === 1 ? first : later) && pages.at(-1).length) {
        pages.push([]);
        used = 0;
        open = false;
        add = items(n > 0);
        need = await sumH(add, d);
      }
      pages.at(-1).push(...add);
      used += need;
      open = true;
    }
  }
  return pages;
}
/** The fewest pages, with the ones after the first about equally full. */
async function balanced(f, d) {
  const [first, later] = [roomOn(f, 0), roomOn(f, 1)];
  let best = await paginate(first, later, d);
  const count = best.length;
  for (let room = later - 20; room > 300; room -= 20) {
    const tighter = await paginate(first, room, d);
    if (tighter.length > count) break;
    best = tighter;
  }
  return best;
}
/** Full text size always; the rows sit closer together only when that saves a page. */
async function plan(f) {
  let best;
  for (const pad of PADS) {
    const d = { ...DENSITY.normal, pad };
    const pages = await balanced(f, d);
    if (!best || pages.length < best.pages.length) best = { pages, d };
  }
  return best;
}
const pageEl = (f, items, i, n, d) =>
  h('div', { width: f.W, height: f.H, background: C.bg, flexDirection: 'column', alignItems: 'center', overflow: 'hidden' },
    h('div', { width: f.W, height: f.safeTop + TOP, flexShrink: 0 }),
    header(i, n),
    h('div', { width: INNER, flexGrow: 1, marginTop: GAP, marginBottom: GAP, flexDirection: 'column' }, items.map((it) => itemEl(it, d))),
    i === 0 && h('div', { marginBottom: GAP, flexShrink: 0 }, linkBar),
    footer(f.W, { safeBottom: f.safeBottom, note: 'Playing or hosting? Send it in:', sky: i === 0 }),
  );

const base = `nye-${NYE.slice(0, 4)}`;
mkdirSync(OUT, { recursive: true });
const stale = new RegExp(`^${base}-(story-)?\\d+\\.png$`);
for (const f of readdirSync(OUT)) if (stale.test(f)) rmSync(join(OUT, f));
const total = sections.reduce((n, s) => n + s.rows.length, 0);
for (const f of Object.values(FORMATS)) {
  const { pages, d } = await plan(f);
  for (const [i, items] of pages.entries()) {
    const used = await sumH(items, d);
    if (used > roomOn(f, i)) throw new Error(`${f.suffix || 'feed'} page ${i + 1} overflows by ${Math.ceil(used - roomOn(f, i))} px`);
    await render(pageEl(f, items, i, pages.length, d), f.W, f.H, join(OUT, `${base}${f.suffix}-${i + 1}.png`));
  }
  const shown = pages.flat().filter((it) => it.row).length;
  if (shown !== total) throw new Error(`images show ${shown} of ${total} listings`);
}

// ---------- texts ----------
for (const [name, text] of Object.entries(nyeTexts(sections, venues, night))) {
  if (name === 'instagram' && text.length > IG_MAX) console.warn(`WARNING: the Instagram caption is ${text.length} characters; the limit is ${IG_MAX}`);
  const file = join(OUT, `${base}-${name}.txt`);
  writeFileSync(file, text);
  console.log(`wrote ${file} (${text.length} characters)`);
}
console.log(`${total} listings, opening line for ${night}`);
