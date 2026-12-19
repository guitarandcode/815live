import { test } from 'node:test';
import assert from 'node:assert/strict';
import { postText } from '../scripts/social/post-text.mjs';

const row = (act: string, venueName: string, o: Record<string, unknown> = {}) =>
  ({ act, artists: act.split(' + '), venue: venueName, venueName, city: 'Rockford', town: null, date: '2026-12-19', startTime: '20:00', ...o });
const dec19 = [
  row('Carson Hall', 'Hard Rock Casino Rockford', { startTime: '18:00', times: ['18:00', '21:00'], ig: 'hardrockrockford' }),
  row('The Shifty Boys Unplugged', 'Loves Park VFW Post 9759', { startTime: '18:00', endTime: '21:00', city: 'Loves Park', eventTitle: 'Christmas Celebration' }),
  row('Rock N Roll Institute', 'The Music Box', { startTime: '19:00', eventTitle: 'Songwriter Evening', downtown: true, ig: 'themusicboxrockford' }),
  row('Prairie Smoke + Dowse', "Mary's Place", { downtown: true, ig: 'marys_place_rkfd' }),
  row('Acoustic Millennium Band + Osiris + Gravel Creek Band', "Whiskey's Roadhouse", { eventTitle: 'Christmas Onesie Party' }),
];
const opts = { picks: dec19, day: 'tonight', more: 20, kinds: ['karaoke', 'comedy', 'bingo', 'dj'] };

test('post text: Dec 19 reads like the model post, using only what is listed', () => {
  const { fb, instagram } = postText(opts);
  assert.equal(fb.join('\n'), `The Shifty Boys Unplugged are playing the Christmas Celebration at Loves Park VFW Post 9759 tonight, 6 to 9 PM.

More good reasons to go out tonight:
• Carson Hall at Hard Rock Casino Rockford, 6 and 9 PM
• Rock N Roll Institute, Songwriter Evening at The Music Box, 7 PM
• Prairie Smoke + Dowse at Mary's Place, 8 PM
• Acoustic Millennium Band + Osiris + Gravel Creek Band at Whiskey's Roadhouse, 8 PM (Christmas Onesie Party)

Downtown needs us too. The Music Box and Mary's Place are both worth the trip.

These five are just the start. Tonight's full lineup is on our site (the address is on the poster), plus karaoke, comedy, bingo, and DJ nights all week.

I'm Zach. I play guitar around here and I run 815live. What's your favorite memory at the VFW?`);
  const ig = instagram.join('\n');
  assert.match(ig, /• Carson Hall at @hardrockrockford, 6 and 9 PM/);
  assert.match(ig, /Tap the link in our bio for tonight's full lineup, plus karaoke, comedy, bingo, and DJ nights all week\./);
  assert.match(ig, /\n#Rockford #RockfordIL #LovesPark #LiveMusic #815$/);
});

test('post text: no web address, and "good cause" only when the listing says so', () => {
  for (const t of Object.values(postText(opts))) assert.doesNotMatch(t.join('\n'), /https?:|www\.|815live\.com|cause/i);
  const picks = [row('Danny', "Katie's Cup", { eventTitle: 'VFW Christmas Party Fundraiser' })];
  assert.match(postText({ ...opts, picks }).fb[0], /^Danny is playing the VFW Christmas Party Fundraiser at Katie's Cup tonight, 8 PM\. Good music, good cause\.$/);
});

test('post text: only names the kinds of night that are listed this week', () => {
  assert.match(postText({ ...opts, kinds: ['bingo', 'karaoke'] }).fb.join('\n'), /poster\), plus karaoke and bingo all week\./);
  assert.match(postText({ ...opts, kinds: [] }).fb.join('\n'), /poster\)\.\n/);
});

test('post text: a quiet night leads with tonight and puts upcoming shows under their day', () => {
  const picks = [
    row('Winter Solstice Bingo', "Mulligan's", { artists: [], startTime: '19:00' }),
    row('Miles + Kelly', 'The Music Box', { startTime: '19:30', upcoming: 'Wed, Dec 23', downtown: true }),
  ];
  const fb = postText({ ...opts, picks, more: 0 }).fb.join('\n');
  assert.match(fb, /^Winter Solstice Bingo is tonight at Mulligan's, 7 PM\.\n\nComing up:\n• Wed, Dec 23: Miles \+ Kelly at The Music Box, 7:30 PM\n\nThese two are just the start\. The full calendar is on our site/);
  assert.doesNotMatch(fb, /Downtown|More good reasons/);
});

test('post text: another town is named, nothing tonight gives the day', () => {
  const away = row('The Lone Canary', 'Pig Minds', { city: 'Machesney Park', town: 'Machesney Park', startTime: '21:00', endTime: '00:00' });
  assert.equal(postText({ ...opts, picks: [away] }).fb[0], 'The Lone Canary is playing Pig Minds in Machesney Park tonight, 9 PM to midnight.');
  assert.equal(postText({ ...opts, picks: [{ ...away, upcoming: 'Wed, Dec 23' }], more: 0 }).fb[0], 'The Lone Canary is playing Pig Minds in Machesney Park on Wed, Dec 23, 9 PM to midnight.');
});

test('post text: the downtown line needs a downtown show besides the opener', () => {
  const picks = [row('Redwood Band', 'The Music Box', { downtown: true, eventTitle: 'Stroll on State' }), row('Solo', 'Elsewhere')];
  const fb = postText({ ...opts, picks }).fb;
  assert.equal(fb[0], 'Redwood Band is playing Stroll on State at The Music Box tonight, 8 PM.');
  assert.doesNotMatch(fb.join('\n'), /Downtown/);
});
