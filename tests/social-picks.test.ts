import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rankPicks, resolvePicks, swapPicks, recentVenues } from '../scripts/social/picks.mjs';

const D = '2026-12-19';
let n = 0;
const row = (act: string, o: Record<string, unknown> = {}) => {
  const id = (o.id as string) ?? `shows/${act.toLowerCase().replace(/\W+/g, '-')}`;
  const base = { id, act, artists: [act], venue: `venue-${n++}`, venueName: 'V', category: 'live-music', date: D, startTime: '20:00', ...o };
  return { ...base, slots: [{ id }] };
};
const event = (act: string, category: string, o = {}) => row(act, { artists: [], category, title: act, ...o });
const acts = (rows: { act: string }[]) => rows.map((r) => r.act);
const rank = (tonight: object[], week: object[] = [], recent = new Map()) => rankPicks({ date: D, tonight, week, recent });

test('picks: multi-band bills, touring acts and special events lead a busy night', () => {
  const plain = Array.from({ length: 20 }, (_, i) => row(`Band ${i}`));
  const got = rank([
    ...plain,
    row('A + B + C', { artists: ['A', 'B', 'C'] }),
    row('Tourer', { hometowns: ['Nashville, TN'] }),
    row('Partiers', { eventTitle: 'Christmas Party' }),
  ]);
  assert.deepEqual(new Set(acts(got.slice(0, 3))), new Set(['A + B + C', 'Tourer', 'Partiers']));
  assert.equal(got[0].act, 'A + B + C');
});

test('picks: a local hometown is not touring', () => {
  const got = rank([row('Local', { hometowns: ['Rockford, IL'] }), row('Away', { hometowns: ['Chicago, IL'] })]);
  assert.equal(got[0].act, 'Away');
});

test('picks: "Live Music" with no act is skipped while anything better is listed', () => {
  const got = rank([event('Live Music', 'live-music'), row('One'), row('Two'), event('Karaoke', 'karaoke')], [row('Later', { date: '2026-12-21' })]);
  assert.deepEqual(acts(got).slice(0, 4).sort(), ['Karaoke', 'Later', 'One', 'Two']);
  assert.equal(got.at(-1)!.act, 'Live Music');
});

test('picks: 1 or 2 music acts are filled with other events before upcoming shows', () => {
  const week = [row('Later', { date: '2026-12-21' })];
  assert.deepEqual(acts(rank([row('One'), event('Karaoke', 'karaoke'), event('Comedy Night', 'comedy')], week).slice(0, 3)), ['One', 'Comedy Night', 'Karaoke']);
  assert.deepEqual(acts(rank([event('Bingo', 'bingo')], week)), ['Bingo', 'Later']);
});

test('picks: upcoming fills come soonest first; nothing listed gives nothing', () => {
  const week = [row('Wed', { date: '2026-12-23' }), row('Mon', { date: '2026-12-21' })];
  assert.deepEqual(acts(rank([], week)), ['Mon', 'Wed']);
  assert.deepEqual(rank([]), []);
});

test('picks: one show per venue, and venues from the last days step back', () => {
  const got = rank([row('A1', { venue: 'a', eventTitle: 'Party' }), row('A2', { venue: 'a', eventTitle: 'Party' }), row('B', { venue: 'b' }), row('C', { venue: 'c' })]);
  assert.equal(new Set(got.slice(0, 3).map((r) => r.venue)).size, 3);
  const tonight = [row('X + Y', { venue: 'x', artists: ['X', 'Y'] }), row('Z', { venue: 'z' })];
  assert.equal(rank(tonight)[0].act, 'X + Y');
  assert.equal(rank(tonight, [], new Map([['x', 1]]))[0].act, 'Z');
});

test('picks: recent venues come from the last 7 days of saved picks, nearest day wins', () => {
  const saved: Record<string, object> = {
    '2026-12-18': { picks: [{ venue: 'a' }] },
    '2026-12-16': { picks: [{ venue: 'a' }, { venue: 'b' }] },
    '2026-12-10': { picks: [{ venue: 'c' }] },
  };
  assert.deepEqual([...recentVenues(D, (d: string) => saved[d])], [['a', 1], ['b', 3]]);
});

const tonight = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'].map((a) => row(a));
const resolve = (saved: object | null, rows: object[] = tonight, why = () => 'cancelled') =>
  resolvePicks({ saved, date: D, tonight: rows, week: [], recent: new Map(), why });

test('picks: first run suggests 3 and 3 alternates, and a rerun keeps the saved ones', () => {
  const first = resolve(null);
  assert.equal(first.picks.length, 3);
  assert.equal(first.alternates.length, 3);
  const chosen = swapPicks(first.state, ['2', '5'], tonight);
  const better = [...tonight, row('Huge + Bill + Tonight', { artists: ['Huge', 'Bill', 'Tonight'] })];
  const again = resolve(chosen, better);
  assert.deepEqual(acts(again.picks), [first.picks[0].act, first.alternates[1].act, first.picks[2].act]);
  assert.equal(again.state.chosen, true);
  assert.deepEqual(again.replaced, []);
});

test('picks: swap by number trades places, by name finds any show, and bad input says why', () => {
  const { state, picks, alternates } = resolve(null);
  const swapped = swapPicks(state, ['1', '4'], tonight);
  assert.equal(swapped.picks[0].act, alternates[0].act);
  assert.equal(swapped.alternates[0].act, picks[0].act);
  assert.deepEqual(swapPicks(swapped, ['1', '4'], tonight).picks, state.picks);
  assert.equal(swapPicks(state, ['1', '3'], tonight).picks[0].act, picks[2].act);
  const left = tonight.find((r) => ![...picks, ...alternates].some((p) => p.act === r.act))!;
  assert.equal(swapPicks(state, ['2', left.act.toLowerCase()], tonight).picks[1].act, left.act);
  assert.throws(() => swapPicks(state, ['2', 'nobody'], tonight), /No show/);
  assert.throws(() => swapPicks(state, ['9', '1'], tonight), /1, 2 or 3/);
  assert.throws(() => swapPicks(state, [], tonight), /swap/);
});

test('picks: a cancelled pick is replaced in its spot, the others stay, and it is reported every run', () => {
  const first = resolve(null);
  const saved = swapPicks(first.state, ['2', '5'], tonight);
  const gone = saved.picks[1].act;
  const left = tonight.filter((r) => r.act !== gone);
  const next = resolve(saved, left);
  assert.equal(next.picks[0].act, saved.picks[0].act);
  assert.equal(next.picks[2].act, saved.picks[2].act);
  assert.notEqual(next.picks[1].act, gone);
  assert.equal(next.replaced.length, 1);
  assert.match(next.replaced[0], new RegExp(`${gone}.*cancelled.*${next.picks[1].act}`));
  const later = resolve(next.state, left);
  assert.deepEqual(acts(later.picks), acts(next.picks));
  assert.deepEqual(later.state.replaced, next.replaced);
  assert.deepEqual(later.replaced, []); // only new replacements are announced
});

test('picks: a pick survives a renamed file or a changed line-up', () => {
  const saved = resolve(null).state;
  const changed = tonight.map((r) => (r.act === saved.picks[0].act ? { ...r, act: `${r.act} + Guest` } : r));
  assert.equal(resolve(saved, changed).picks[0].act, `${saved.picks[0].act} + Guest`);
  const renamed = tonight.map((r) => (r.act === saved.picks[0].act ? { ...r, slots: [{ id: 'shows/new-name' }] } : r));
  assert.deepEqual(resolve(saved, renamed).replaced, []);
});

test('picks: a two-band bill beats a single act with a title and a ticket price', () => {
  const got = rank([row('Solo', { eventTitle: 'Songwriter Evening', cover: 12 }), row('A + B', { artists: ['A', 'B'] })]);
  assert.equal(got[0].act, 'A + B');
});

test('picks: among upcoming shows on the same day, the bigger bill comes first', () => {
  const week = ['P', 'Q', 'R', 'S'].map((a) => row(a, { date: '2026-12-23' }));
  // Several ids, so a lucky tie-break can't pass it.
  for (let i = 0; i < 8; i++)
    assert.equal(rank([], [...week, row('A + B', { id: `shows/bill-${i}`, date: '2026-12-23', artists: ['A', 'B'] })])[0].act, 'A + B');
});

test('picks: equal shows take turns in the top spot from day to day', () => {
  const rows = ['p', 'q', 'r', 's', 'bill-1', 'bill-2'].map((a) => row(a));
  const tops = new Set<string>();
  for (let d = 1; d <= 28; d++) tops.add(rankPicks({ date: `2027-02-${String(d).padStart(2, '0')}`, tonight: rows, week: [], recent: new Map() })[0].act);
  assert.ok(tops.size >= 5, [...tops].join());
});
