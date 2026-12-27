import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rankPicks, resolvePicks, swapPicks, recentVenues } from '../scripts/social/picks.mjs';

const D = '2026-12-19';
let n = 0;
const row = (act: string, o: Record<string, unknown> = {}) => {
  const id = (o.id as string) ?? `shows/${act.toLowerCase().replace(/\W+/g, '-')}`;
  const venue = (o.venue as string) ?? `venue-${n++}`;
  return { id, act, artists: [act], venue, venueName: venue, category: 'live-music', date: D, startTime: '20:00', times: ['20:00'], slots: [{ id }], ...o };
};
const event = (title: string, category: string, o = {}) => row(title, { artists: [], category, title, ...o });
const at = { hardRock: { venue: 'hard-rock-casino-rockford' }, vfw: { venue: 'x', venueName: 'Loves Park VFW Post 9759' }, musicBox: { venue: 'the-music-box' }, marys: { venue: 'marys-place' } };
const acts = (rows: { act: string }[]) => rows.map((r) => r.act);
const rank = (tonight: object[], week: object[] = [], recent = new Map(), date = D) => rankPicks({ date, tonight, week, recent });
const top = (n: number, ...args: Parameters<typeof rank>) => acts(rank(...args).slice(0, n));

test('picks: Hard Rock, VFW, The Music Box, Mary\'s Place, then big events, then other acts', () => {
  const rows = [
    row('Plain'), row('A + B + C', { artists: ['A', 'B', 'C'], eventTitle: 'Christmas Onesie Party' }),
    row('At Marys', at.marys), row('At Box', at.musicBox), row('At VFW', at.vfw), row('At Hard Rock', at.hardRock),
  ];
  assert.deepEqual(top(6, rows), ['At Hard Rock', 'At VFW', 'At Box', 'At Marys', 'A + B + C', 'Plain']);
});

const miles = (o = {}) => row('Miles Nielsen & The Rusted Hearts', { artists: ['miles-nielsen-and-the-rusted-hearts'], ...o });

test('picks: Miles Nielsen, solo or with the band, comes before every venue tonight', () => {
  const rows = [row('At Hard Rock', at.hardRock), row('At VFW', at.vfw)];
  assert.equal(rank([...rows, miles()])[0].act, 'Miles Nielsen & The Rusted Hearts');
  assert.equal(rank([...rows, row('Miles Nielsen + Kelly Steward', { artists: ['miles-nielsen', 'kelly-steward'] })])[0].act, 'Miles Nielsen + Kelly Steward');
  // Even at a venue where another act plays two sets.
  assert.equal(rank([row('Two sets', { ...at.hardRock, times: ['18:00', '21:00'] }), miles(at.hardRock)])[0].artists[0], 'miles-nielsen-and-the-rusted-hearts');
});

test('picks: an upcoming Miles Nielsen show is on the image even on a full night, first under Coming Up', () => {
  const week = [row('Soon', { ...at.hardRock, date: '2026-12-20' }), miles({ ...at.musicBox, date: '2026-12-26' })];
  const full = resolve(null, tonight, { week });
  assert.equal(full.picks.length, 5);
  assert.deepEqual(full.picks.map((p: { date: string }) => p.date), [D, D, D, D, '2026-12-26']);
  assert.deepEqual(acts(resolve(null, [row('One')], { week }).picks), ['One', 'Miles Nielsen & The Rusted Hearts', 'Soon']);
});

test('picks: saved picks stay put, but a Miles Nielsen show they leave out is pointed out', () => {
  const saved = resolve(null).state;
  const again = resolve(saved, tonight, { week: [miles({ date: '2026-12-26' })] });
  assert.deepEqual(acts(again.picks), saved.picks.map((p: { act: string }) => p.act));
  assert.deepEqual(acts(again.leftOut), ['Miles Nielsen & The Rusted Hearts']);
});

test('picks: any VFW event counts, but the other always-list venues need an act', () => {
  const rows = [row('Band'), event('Bingo', 'bingo', at.vfw), event('Karaoke & Open Mic Night', 'karaoke', at.musicBox), event("Live Music at Mary's", 'live-music', at.marys)];
  assert.deepEqual(top(2, rows), ['Bingo', 'Band']);
});

test('picks: a named music event with no act is a big event; a holiday bill with more bands beats it', () => {
  const rows = [
    row('Solo'), event('Final Acoustic Fest', 'live-music'), row('Four + Bands', { artists: ['1', '2', '3', '4'], eventTitle: 'The Midwest Takeover' }),
    row('Three + Bands', { artists: ['1', '2', '3'], eventTitle: 'Christmas Onesie Party' }),
  ];
  assert.equal(rank(rows)[0].act, 'Three + Bands');
  assert.equal(rank(rows).at(-1)!.act, 'Solo');
});

test('picks: "Acoustic" beside a name is not an event, and weekly nights are not either', () => {
  for (const o of [{ eventTitle: 'Acoustic' }, { eventTitle: 'Blues Night', weekly: true }])
    assert.equal(rank([row('Act', o), row('Real', { eventTitle: 'Winter Bash' })])[0].act, 'Real');
});

test('picks: other music acts rotate by how recently the venue was picked', () => {
  const rows = [row('Yesterday', { venue: 'y' }), row('Last week', { venue: 'l' }), row('Fresh', { venue: 'f' })];
  assert.deepEqual(top(3, rows, [], new Map([['y', 1], ['l', 6]])), ['Fresh', 'Last week', 'Yesterday']);
  // Always-list venues never step back.
  assert.equal(rank([...rows, row('HR', at.hardRock)], [], new Map([['hard-rock-casino-rockford', 1]]))[0].act, 'HR');
});

test('picks: one spot per venue, the act with two sets first', () => {
  const rows = [
    row('One set', at.hardRock), row('Carson', { ...at.hardRock, times: ['18:00', '21:00'] }), row('Third', { ...at.hardRock, eventTitle: 'Christmas Bash' }),
    ...['a', 'b', 'c', 'd'].map((x) => row(x)),
  ];
  const r = resolve(null, rows);
  assert.equal(r.picks[0].act, 'Carson');
  assert.equal(new Set(r.picks.map((p: { venue: string }) => p.venue)).size, 5);
  assert.deepEqual(acts(r.alternates).slice(0, 2).sort(), ['One set', 'Third']);
});

test('picks: short nights fill with other events, then upcoming shows (The Music Box and Mary\'s Place first), then a bare "Live Music"', () => {
  const week = [row('Wed', { date: '2026-12-23' }), row('Mon', { date: '2026-12-21' }), row('Wed Box', { ...at.musicBox, date: '2026-12-23' })];
  const rows = [event('Live Music', 'live-music'), event('Karaoke', 'karaoke'), row('One'), event('Comedy Night', 'comedy')];
  assert.deepEqual(acts(rank(rows, week)), ['One', 'Comedy Night', 'Karaoke', 'Wed Box', 'Mon', 'Wed', 'Live Music']);
  // Picked first, but listed in date order.
  assert.deepEqual(acts(resolve(null, [row('One')], { week }).picks), ['One', 'Mon', 'Wed Box', 'Wed']);
  // With one spot left, The Music Box gets it.
  assert.equal(resolve(null, ['a', 'b', 'c', 'd'].map((x) => row(x)), { week }).picks[4].act, 'Wed Box');
  assert.deepEqual(rank([]), []);
});

test('picks: a venue never gets a second spot, even on a short night', () => {
  const r = resolve(null, [row('A', at.hardRock), row('B', at.hardRock)]);
  assert.equal(r.picks.length, 1);
  assert.equal(r.alternates.length, 1);
});

test('picks: equal shows take turns from day to day', () => {
  const rows = ['p', 'q', 'r', 's', 'bill-1', 'bill-2'].map((a) => row(a));
  const tops = new Set<string>();
  for (let d = 1; d <= 28; d++) tops.add(rank(rows, [], new Map(), `2027-02-${String(d).padStart(2, '0')}`)[0].act);
  assert.ok(tops.size >= 5, [...tops].join());
});

test('picks: recent venues come from the last 7 days of saved picks, nearest day wins', () => {
  const saved: Record<string, object> = {
    '2026-12-18': { picks: [{ venue: 'a' }] },
    '2026-12-16': { picks: [{ venue: 'a' }, { venue: 'b' }] },
    '2026-12-10': { picks: [{ venue: 'c' }] },
  };
  assert.deepEqual([...recentVenues(D, (d: string) => saved[d])], [['a', 1], ['b', 3]]);
});

// ---------- saved picks ----------
const tonight = Array.from({ length: 9 }, (_, i) => row(`Band ${'ABCDEFGHI'[i]}x`));
function resolve(saved: object | null, rows: object[] = tonight, o = {}) {
  return resolvePicks({ saved, date: D, tonight: rows, week: [], recent: new Map(), why: () => 'cancelled', ...o });
}

test('picks: 5 picks and 3 alternates; hand-made picks stay when better shows turn up', () => {
  const first = resolve(null);
  assert.deepEqual([first.picks.length, first.alternates.length], [5, 3]);
  const chosen = swapPicks(first.state, ['5', '7'], tonight);
  const again = resolve(chosen, [...tonight, row('Star', at.hardRock)]);
  assert.deepEqual(acts(again.picks), [...acts(first.picks).slice(0, 4), first.alternates[1].act]);
  assert.deepEqual(again.replaced, []);
  // ...but an always-list venue that isn't on the image is pointed out.
  assert.deepEqual(acts(again.leftOut), ['Star']);
});

test('picks: swap by number trades places, by name finds any show, and bad input says why', () => {
  const { state, picks, alternates } = resolve(null);
  const swapped = swapPicks(state, ['1', '6'], tonight);
  assert.equal(swapped.picks[0].act, alternates[0].act);
  assert.equal(swapped.alternates[0].act, picks[0].act);
  assert.deepEqual(swapPicks(swapped, ['1', '6'], tonight).picks, state.picks);
  assert.equal(swapPicks(state, ['1', '5'], tonight).picks[0].act, picks[4].act);
  const left = tonight.find((r) => ![...picks, ...alternates].some((p) => p.act === r.act))!;
  const byName = swapPicks(state, ['2', left.act.toLowerCase()], tonight);
  assert.equal(byName.picks[1].act, left.act);
  assert.equal(byName.alternates.at(-1).act, picks[1].act); // easy to undo
  assert.throws(() => swapPicks(state, ['2', 'nobody'], tonight), /No show/);
  assert.throws(() => swapPicks(state, ['9', '1'], tonight), /1 to 5/);
  assert.throws(() => swapPicks(state, [], tonight), /swap/);
});

test('picks: a cancelled pick is replaced in its spot, the others stay, announced once and kept on file', () => {
  const saved = swapPicks(resolve(null).state, ['2', '7'], tonight);
  const gone = saved.picks[1].act;
  const left = tonight.filter((r) => r.act !== gone);
  const next = resolve(saved, left);
  for (const i of [0, 2, 3, 4]) assert.equal(next.picks[i].act, saved.picks[i].act);
  assert.match(next.replaced[0], new RegExp(`${gone}.*cancelled.*${next.picks[1].act}`));
  const later = resolve(next.state, left);
  assert.deepEqual(acts(later.picks), acts(next.picks));
  assert.deepEqual(later.replaced, []);
  assert.deepEqual(later.state.replaced, next.replaced);
});

test('picks: when an always-list venue\'s act cancels, its other act steps in', () => {
  const rows = [row('Carson', { ...at.hardRock, times: ['18:00', '21:00'] }), row('Groove', at.hardRock), ...tonight];
  const saved = resolve(null, rows).state;
  assert.equal(resolve(saved, rows.slice(1)).picks[0].act, 'Groove');
});

test('picks: a pick survives a renamed file or a changed line-up', () => {
  const saved = resolve(null).state;
  const changed = tonight.map((r) => (r.act === saved.picks[0].act ? { ...r, act: `${r.act} + Guest` } : r));
  assert.equal(resolve(saved, changed).picks[0].act, `${saved.picks[0].act} + Guest`);
  const renamed = tonight.map((r) => (r.act === saved.picks[0].act ? { ...r, slots: [{ id: 'shows/new-name' }] } : r));
  assert.deepEqual(resolve(saved, renamed).replaced, []);
});
