import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupNight, mergeRows, rowCount } from '../src/lib/night.ts';
import type { Category } from '../src/lib/categories.ts';

const show = (id: string, time: string, category: Category = 'live-music', more: object = {}) => ({
  id,
  date: '2026-12-18',
  startTime: time,
  category,
  status: 'scheduled',
  title: undefined as string | undefined,
  venue: { id: 'bar' },
  artists: [{ data: { name: id } }],
  ...more,
});
const act = (name: string) => ({ artists: [{ data: { name } }] });

test('groups: fixed order, music holds live music, DJ and open mic, empty types left out', () => {
  const g = groupNight([
    show('trivia', '18:00', 'trivia'),
    show('poetry', '18:00', 'other'),
    show('dj', '21:00', 'dj'),
    show('sing', '20:00', 'karaoke'),
    show('mic', '19:00', 'open-mic'),
    show('band', '20:00'),
  ]);
  assert.deepEqual(g.map((x) => [x.label, x.count]), [['Music', 3], ['Karaoke', 1], ['Trivia', 1], ['Other', 1]]);
  assert.deepEqual(g[0].times.flatMap((t) => t.rows.map((r) => r.show.id)), ['mic', 'band', 'dj']);
});

test('times: each start once, after-midnight sets last', () => {
  const late = { date: '2026-12-19' };
  const [music] = groupNight([show('late', '00:30', 'dj', late), show('b', '20:00'), show('a', '18:00'), show('c', '20:00')]);
  assert.deepEqual(music.times.map((t) => [t.start, t.rows.length]), [['18:00', 1], ['20:00', 2], ['00:30', 1]]);
});

test('rows: one per act per venue, other times as "also at"', () => {
  const rows = mergeRows([
    show('two', '21:00', 'live-music', act('Jon')),
    show('one', '18:00', 'live-music', act('JON ')),
    show('three', '00:30', 'live-music', { ...act('Jon'), date: '2026-12-19' }),
    show('elsewhere', '18:00', 'live-music', { ...act('Jon'), venue: { id: 'hall' } }),
  ]);
  assert.deepEqual(rows.map((r) => [r.show.id, r.also.map((a) => [a.show.id, a.time])]), [
    ['one', [['two', '9'], ['three', '12:30 AM']]],
    ['elsewhere', []],
  ]);
});

test('rows: two stages at one time is one row; a cancelled set keeps its own', () => {
  assert.deepEqual(mergeRows([show('main', '20:00', 'dj', act('X')), show('side', '20:00', 'dj', act('X'))]).map((r) => r.also.length), [0]);
  assert.equal(mergeRows([show('off', '18:00', 'dj', { ...act('X'), status: 'cancelled' }), show('on', '21:00', 'dj', act('X'))]).length, 2);
});

test('counts are the rows shown', () => {
  const shows = [show('a', '18:00', 'live-music', act('X')), show('b', '21:00', 'live-music', act('X')), show('k', '20:00', 'karaoke')];
  assert.equal(rowCount(shows), 2);
  assert.equal(rowCount([]), 0);
  assert.equal(rowCount(shows), groupNight(shows).flatMap((g) => g.times.flatMap((t) => t.rows)).length);
});
