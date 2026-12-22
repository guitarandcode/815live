import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupTime } from '../scripts/social/group-post.mjs';

test('groupTime', () => {
  assert.equal(groupTime(['18:00']), '6 PM');
  assert.equal(groupTime(['18:30', '21:00']), '6:30 and 9 PM');
  assert.equal(groupTime(['23:30', '00:30']), '11:30 PM and 12:30 AM');
});
