import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayDate, groupPost, groupTime } from '../scripts/social/group-post.mjs';

const venues = {
  abreo: { name: 'Abreo', address: '515 E State St', city: 'Rockford', state: 'IL' },
  gap: { name: 'Grand Avenue Pub', address: '132 W Grand Ave', city: 'Beloit', state: 'WI' },
  nest: { name: "Benny's @ Nest", city: 'Rockford', state: 'IL' },
};

test('dayDate and groupTime', () => {
  assert.equal(dayDate('2026-12-09'), 'Wed 12/9');
  assert.equal(groupTime(['18:00']), '6 PM');
  assert.equal(groupTime(['18:30', '21:00']), '6:30 and 9 PM');
  assert.equal(groupTime(['23:30', '00:30']), '11:30 PM and 12:30 AM');
});

test('group post: town on every line, state out of state, address when known', () => {
  const { lines, missingAddress } = groupPost(
    [
      { act: 'Lily Wendy 🎸', venue: 'abreo', date: '2026-12-09', startTime: '18:00' },
      { act: 'Duo', venue: 'gap', date: '2026-12-10', startTime: '18:30', times: ['18:30', '21:00'] },
      { act: 'DJ — Night', venue: 'nest', date: '2026-12-11', startTime: '21:00' },
    ],
    venues,
  );
  assert.deepEqual(lines, [
    'Live music around Rockford this week:',
    '',
    'Wed 12/9, 6 PM: Lily Wendy at Abreo, 515 E State St, Rockford',
    'Thu 12/10, 6:30 and 9 PM: Duo at Grand Avenue Pub, 132 W Grand Ave, Beloit, WI',
    "Fri 12/11, 9 PM: DJ, Night at Benny's @ Nest, Rockford",
    '',
    'Full list: 815live.com',
  ]);
  assert.deepEqual(missingAddress, ['nest']);
  const text = lines.join('\n');
  assert.doesNotMatch(text, /#|—|no live music/i);
});

test('group post opener: tonight only, and music plus other events', () => {
  const { lines } = groupPost([], venues, { tonightOnly: true, musicOnly: false });
  assert.equal(lines[0], 'Live music and more around Rockford tonight:');
});
