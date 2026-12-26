import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planTags, rankVenues, noEmDash, handleStatus, fbPage } from '../scripts/social/venue-tags.mjs';

const v = (page: string, extra: Record<string, unknown> = {}) => ({
  name: page,
  social: { fb: `https://facebook.com/${page}`, fb_verified: true, ...extra },
});

test('venue tags: category order, then small before large, then caption order', () => {
  const venues = { casino: v('casino', { large: true }), bar: v('bar'), club: v('club'), pub: v('pub'), next: v('next') };
  const order = rankVenues(
    [
      { venue: 'pub', category: 'trivia' },
      { venue: 'club', category: 'dj' },
      { venue: 'casino', category: 'live-music' },
      { venue: 'bar', category: 'live-music' },
      { venue: 'next', category: 'live-music', coming: true },
      { venue: 'pub', category: 'karaoke' },
    ],
    venues,
  );
  assert.deepEqual(order, ['bar', 'casino', 'club', 'pub', 'next']);
});

test('venue tags: each venue once, top 5 Facebook Pages', () => {
  const venues: Record<string, ReturnType<typeof v>> = {};
  const apps = [];
  for (let i = 0; i < 25; i++) {
    venues[`v${i}`] = v(`h${i}`);
    apps.push({ venue: `v${i}`, category: 'live-music' }, { venue: `v${i}`, category: 'live-music' });
  }
  const plan = planTags(apps, venues);
  assert.equal(plan.ranked.length, 25);
  assert.deepEqual(plan.fbTop, ['v0', 'v1', 'v2', 'v3', 'v4']);
  assert.deepEqual(plan.needsWork, []);
});

test('venue tags: a Page is used only when verified; the rest are reported', () => {
  const venues = {
    ok: { name: 'OK', social: { fb: 'https://facebook.com/ok', fb_verified: true } },
    a: { name: 'A', social: { fb: 'https://facebook.com/a', fb_verified: false } },
    b: { name: 'B' },
    c: { name: 'C', social: { fb_verified: false } },
  };
  const plan = planTags(['a', 'ok', 'b', 'c'].map((venue) => ({ venue, category: 'live-music' })), venues);
  assert.deepEqual(plan.fbTop, ['ok']);
  assert.deepEqual(plan.needsWork, ['a', 'b', 'c']);
  assert.equal(fbPage(venues.ok), 'https://facebook.com/ok');
  assert.equal(fbPage(venues.a), null);
  assert.equal(handleStatus('ok', venues.ok), null);
  assert.equal(handleStatus('a', venues.a), 'A (a): Facebook unverified (https://facebook.com/a)');
  assert.match(handleStatus('b', venues.b)!, /no social entry/);
  assert.equal(handleStatus('c', venues.c), 'C (c): no Facebook');
});

test('captions never contain an em-dash', () => {
  assert.equal(noEmDash('Band \u2014 Venue'), 'Band, Venue');
});
