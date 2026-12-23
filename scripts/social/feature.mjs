// A single-act feature post (1080x1350), in the style of the Rollin' Whiskey
// post of Dec 19, 2026: wordmark and the date on tape, the act in big Anton,
// a photo (or, with no photo we have the rights to, a text panel), then a black
// band with the time, venue and town. Facts come from the listing in data/.
//
//   node scripts/social/feature.mjs --show 2026-12-23-poison-ivy-pub-emilio-salinas \
//     [--photo path.jpg] [--when Tomorrow] [--fact "Acoustic singer-songwriter"]... \
//     [--also 2026-12-31-beloit-club-emilio-salinas] [--out social/features]
//
// --fact lines go in the text panel (no --photo only); keep them to what the
// listing or the act's own pages say. --also adds a "Also" strip for another
// listing; one on New Year's Eve points at the NYE guide. Writes
// social/features/815live-feature-<artist>.jpg, plus a .json of the same name
// holding the show's id and date: that's how social:archive knows when the show
// has passed. The post texts are written by hand next to them, named
// 815live-feature-<artist>-fb.txt and -instagram.txt.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { NYE, NYE_PATH } from '../../src/lib/nye.ts';
import { clock } from './flyer.mjs';
import { C, h, render, wordmark } from './lib.mjs';

const ROOT = join(import.meta.dirname, '../..');
const args = process.argv.slice(2);
const arg = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const all = (name) => args.flatMap((a, i) => (a === name ? [args[i + 1]] : []));
const id = arg('--show');
if (!id) throw new Error('usage: feature.mjs --show SHOW_ID [--photo FILE] [--when WORD] [--fact TEXT]... [--also SHOW_ID] [--out DIR]');
const read = (dir, slug) => JSON.parse(readFileSync(join(ROOT, 'data', dir, `${slug}.json`), 'utf8'));
const show = read('shows', id);
const venue = read('venues', show.venue);
const artist = show.artists?.length ? read('artists', show.artists[0]) : null;
const act = show.title ?? artist?.name;
const W = 1080;
const H = 1350;
const PAD = 64;

const day = (d, opts) => new Intl.DateTimeFormat('en-US', { ...opts, timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`));
const when = arg('--when');
const dateText = `${when ? `${when}, ` : ''}${day(show.date, { weekday: when ? 'short' : 'long' })} ${day(show.date, { month: 'short', day: 'numeric' })}`;
const town = `${venue.city}, ${venue.state}`;

const header = h(
  'div',
  { width: W, flexDirection: 'column', flexShrink: 0, padding: `40px ${PAD}px 28px` },
  h('div', { width: W - PAD * 2, justifyContent: 'space-between', alignItems: 'center' }, wordmark(54), h('div', { padding: '10px 18px 6px', background: C.yellow, color: C.ink, fontFamily: 'Anton', fontSize: 44, lineHeight: 1.1, textTransform: 'uppercase' }, dateText)),
  h('div', { marginTop: 22, fontFamily: 'Anton', fontSize: act.length > 16 ? 120 : 150, lineHeight: 1, color: C.ink, textTransform: 'uppercase' }, act),
);

function textPanel() {
  const facts = all('--fact');
  return h(
    'div',
    { flex: 1, flexDirection: 'column', justifyContent: 'center', padding: `0 ${PAD}px`, borderTop: `8px solid ${C.ink}` },
    ...facts.map((f, i) =>
      h('div', { fontFamily: i ? 'Atkinson' : 'Anton', fontWeight: i ? 700 : 400, fontSize: i ? 44 : 76, lineHeight: 1.15, color: i ? C.ink : C.accent, textTransform: i ? 'none' : 'uppercase', marginTop: i ? 18 : 0 }, f),
    ),
  );
}

const photo = arg('--photo');
const middle = photo
  ? h('img', { width: W, flex: 1, objectFit: 'cover', borderTop: `8px solid ${C.ink}` }, null)
  : textPanel();
if (photo) {
  const buf = readFileSync(photo);
  middle.props.src = `data:image/${photo.endsWith('.png') ? 'png' : 'jpeg'};base64,${buf.toString('base64')}`;
  middle.props.style.height = 560;
}

const alsoId = arg('--also');
let also = null;
if (alsoId) {
  const s = read('shows', alsoId);
  const v = read('venues', s.venue);
  const nye = s.date === NYE;
  also = h(
    'div',
    { flexDirection: 'column', margin: `0 ${PAD}px 36px`, padding: '22px 28px', background: C.yellow, border: `4px solid ${C.ink}` },
    h('div', { fontFamily: 'Anton', fontSize: 46, lineHeight: 1.05, color: C.ink, textTransform: 'uppercase' }, `Also ${nye ? "New Year's Eve" : day(s.date, { weekday: 'long', month: 'short', day: 'numeric' })}: ${v.name}, ${clock(s.startTime)}`),
    h('div', { marginTop: 8, fontFamily: 'Atkinson', fontWeight: 700, fontSize: 32, color: C.ink }, nye ? `Every NYE show: 815live.com${NYE_PATH}` : '815live.com'),
  );
}

const band = h(
  'div',
  { flexDirection: 'column', padding: `34px ${PAD}px 40px`, background: C.ink },
  h('div', { alignItems: 'baseline' },
    h('div', { fontFamily: 'Anton', fontSize: 84, lineHeight: 1, color: C.yellow }, clock(show.startTime)),
    h('div', { marginLeft: 40, fontFamily: 'Anton', fontSize: 84, lineHeight: 1, color: C.bg, textTransform: 'uppercase' }, venue.name)),
  h('div', { marginTop: 14, fontFamily: 'Atkinson', fontWeight: 700, fontSize: 36, color: C.bg }, town),
  h('div', { marginTop: 14, fontFamily: 'Atkinson', fontSize: 34, color: C.yellow }, 'See the full lineup at 815live.com'),
);

const page = h('div', { width: W, height: H, flexDirection: 'column', background: C.bg },
  header,
  h('div', { flex: 1, flexDirection: 'column' }, middle, also),
  band);

const slug = show.artists?.[0] ?? id;
const base = join(arg('--out') ?? join(ROOT, 'social/features'), `815live-feature-${slug}`);
await render(page, W, H, `${base}.jpg`);
writeFileSync(`${base}.json`, `${JSON.stringify({ show: id, date: show.date }, null, 2)}\n`);
