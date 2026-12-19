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
const others = [
  row('Final Acoustic Fest', 'Screw City Tavern', { artists: [], startTime: '16:00', ig: 'screwcitytavernrockford' }),
  row('DownShift', 'Rascals', { town: 'Loves Park', city: 'Loves Park' }),
];
const opts = { picks: dec19, day: 'tonight', others };

test('post text: Dec 19 reads like the model post, using only what is listed', () => {
  const { fb, instagram } = postText(opts);
  assert.equal(fb.join('\n'), `The Shifty Boys Unplugged are playing the Christmas Celebration at Loves Park VFW Post 9759 tonight, 6 to 9 PM.

More good reasons to go out tonight:
• Carson Hall at Hard Rock Casino Rockford, 6 and 9 PM
• Rock N Roll Institute, Songwriter Evening at The Music Box, 7 PM
• Prairie Smoke + Dowse at Mary's Place, 8 PM
• Acoustic Millennium Band + Osiris + Gravel Creek Band at Whiskey's Roadhouse, 8 PM (Christmas Onesie Party)

Downtown needs us too. The Music Box and Mary's Place are both worth the trip.

ALSO TONIGHT
• Final Acoustic Fest at Screw City Tavern, 4 PM
• DownShift at Rascals (Loves Park), 8 PM

Times, towns, and the rest of the week are on our site. The address is on the poster.

I'm Zach. I play guitar around here and I run 815live. What's your favorite memory at the VFW?`);
  const ig = instagram.join('\n');
  assert.match(ig, /• Carson Hall at @hardrockrockford, 6 and 9 PM/);
  assert.match(ig, /• Final Acoustic Fest at @screwcitytavernrockford, 4 PM/);
  assert.match(ig, /\nTimes, towns, and the rest of the week: link in bio\.\n/);
  assert.match(ig, /\n#Rockford #RockfordIL #LovesPark #LiveMusic #815$/);
});

test('post text: no web address, and "good cause" only when the listing says so', () => {
  for (const t of Object.values(postText(opts))) assert.doesNotMatch(t.join('\n'), /https?:|www\.|815live\.com|cause/i);
  const picks = [row('Danny', "Katie's Cup", { eventTitle: 'VFW Christmas Party Fundraiser' })];
  assert.match(postText({ ...opts, picks }).fb[0], /^Danny is playing the VFW Christmas Party Fundraiser at Katie's Cup tonight, 8 PM\. Good music, good cause\.$/);
});

test('post text: Instagram stays within 20 handles and 2,200 characters, picks first', () => {
  const many = Array.from({ length: 60 }, (_, i) => row(`Band Number ${i} With a Longish Name`, `Venue ${i}`, { ig: `venue${i}` }));
  const { fb, instagram } = postText({ ...opts, others: many });
  const ig = instagram.join('\n');
  assert.ok(ig.length <= 2200, String(ig.length));
  assert.equal(ig.match(/@\w+/g)!.length, 20);
  assert.match(ig, /@marys_place_rkfd/);
  const listed = ig.match(/Band Number/g)!.length;
  assert.match(ig, new RegExp(`\\+ ${60 - listed} more on our site\\n`));
  assert.match(ig, /#815$/);
  assert.equal(fb.join('\n').match(/Band Number/g)!.length, 60);
});

test('post text: a morning show is not "also tonight", a set after midnight is', () => {
  const fb = postText({ ...opts, others: [row('Coffee Set', 'Cafe', { startTime: '08:00' }), row('Late Set', 'Bar', { startTime: '00:30' })] }).fb.join('\n');
  assert.doesNotMatch(fb, /Coffee/);
  assert.match(fb, /ALSO TONIGHT\n• Late Set at Bar, 12:30 AM\n/);
});

test('post text: a quiet night leads with tonight and puts upcoming shows under their day', () => {
  const picks = [
    row('Winter Solstice Bingo', "Mulligan's", { artists: [], startTime: '19:00' }),
    row('Miles + Kelly', 'The Music Box', { startTime: '19:30', upcoming: 'Wed, Dec 23', downtown: true }),
  ];
  const fb = postText({ ...opts, picks, others: [] }).fb.join('\n');
  assert.match(fb, /^Winter Solstice Bingo is tonight at Mulligan's, 7 PM\.\n\nCOMING UP\n• Wed, Dec 23: Miles \+ Kelly at The Music Box, 7:30 PM\n\nTimes, towns/);
  assert.doesNotMatch(fb, /Downtown|More good reasons|ALSO/);
});

test('post text: another town is named, nothing tonight gives the day', () => {
  const away = row('The Lone Canary', 'Pig Minds', { city: 'Machesney Park', town: 'Machesney Park', startTime: '21:00', endTime: '00:00' });
  assert.equal(postText({ ...opts, picks: [away] }).fb[0], 'The Lone Canary is playing Pig Minds in Machesney Park tonight, 9 PM to midnight.');
  assert.equal(postText({ ...opts, picks: [{ ...away, upcoming: 'Wed, Dec 23' }], others: [] }).fb[0], 'The Lone Canary is playing Pig Minds in Machesney Park on Wed, Dec 23, 9 PM to midnight.');
});

test('post text: the downtown line needs a downtown show besides the opener', () => {
  const picks = [row('Redwood Band', 'The Music Box', { downtown: true, eventTitle: 'Stroll on State' }), row('Solo', 'Elsewhere')];
  const fb = postText({ ...opts, picks }).fb;
  assert.equal(fb[0], 'Redwood Band is playing Stroll on State at The Music Box tonight, 8 PM.');
  assert.doesNotMatch(fb.join('\n'), /Downtown/);
});
