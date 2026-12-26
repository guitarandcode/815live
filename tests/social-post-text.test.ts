// The daily Facebook text is the user's own format (2026-12-21).
// The first two tests run the real daily script on a snapshot of the Dec 20 and
// Dec 21, 2026 listings (tests/fixtures/post-text) and must give, line for line,
// what the user posted by hand those days (minus hand-added extras such as
// "Doors at 5, $10, all ages"). If one fails, the format changed: only the user
// can ask for that (CLAUDE.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { barLines, postText } from '../scripts/social/post-text.mjs';

const FIX = join(import.meta.dirname, 'fixtures', 'post-text');

function daily(date: string) {
  const out = mkdtempSync(join(tmpdir(), 'post-text-'));
  mkdirSync(join(out, 'picks'));
  cpSync(join(FIX, 'picks', `${date}.json`), join(out, 'picks', `${date}.json`));
  const r = spawnSync(process.execPath, [join(import.meta.dirname, '../scripts/social/tonight.mjs'), '--out', out], {
    encoding: 'utf8', env: { ...process.env, SITE_DATA: join(FIX, 'data'), BUILD_NOW: `${date}T18:00:00Z` },
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  // The only texts: the Facebook post and the user's own notes.
  assert.deepEqual(readdirSync(out).filter((f) => f.endsWith('.txt')).sort(), [`tonight-${date}-fb.txt`, `tonight-${date}-notes.txt`]);
  const fb = readFileSync(join(out, `tonight-${date}-fb.txt`), 'utf8');
  rmSync(out, { recursive: true });
  return fb;
}

const DEC21 = `Tonight + Coming Up in the 815 🎶

TONIGHT
• Cocoa & Carols: A Winter Solstice Sing-Along at Rockford Public Library (Main Library), 3 PM
• Winter Solstice Bingo at Mulligan's Pub & Grill, 7 PM
• Name That Tune at Screw City Tavern, 7 PM
• Monday Trivia Night at Culinary Underground, 7 PM

COMING UP
• Wed, Dec 23: Long-Shot Unplugged at Abreo, 6 PM
• Wed, Dec 23: A Holiday Evening with Miles & Kelly (Miles Nielsen + Kelly Steward) at The Music Box, 7:30 PM
• Sat, Dec 26: Ronnie Nyles at Hard Rock Casino Rockford, 6 PM

Full week: https://815live.com
Got a show? shows@815live.com

#Rockford #RockfordIL #LiveMusic #815
`;

const DEC20 = `Tonight + Coming Up in the 815 🎶

TONIGHT
• The Ginja Jesus Toy Drive at District, 6 PM: Ginja Jesus + RSN Hendo + HOPE! + Goofy Tooth + Lil KS
• Open Stage at Mary's Place, 7 PM
• Karaoke at Whiskey's Roadhouse, 9 PM

COMING UP
• Wed, Dec 23: Long-Shot Unplugged at Abreo, 6 PM
• Wed, Dec 23: A Holiday Evening with Miles & Kelly (Miles Nielsen + Kelly Steward) at The Music Box, 7:30 PM

Full week: https://815live.com
Got a show? shows@815live.com

#Rockford #RockfordIL #LiveMusic #815
`;

test('post text: Mon Dec 21 listings give the text the user posted', () => {
  assert.equal(daily('2026-12-21'), DEC21);
});

test('post text: Sun Dec 20 listings give the text the user posted', () => {
  assert.equal(daily('2026-12-20'), DEC20);
});

// ---------- the rules, one at a time ----------
const row = (act: string, venueName: string, o: Record<string, unknown> = {}) => {
  const artists = o.artists ?? act.split(' + ');
  return { act, artists, names: artists, venue: venueName, venueName, city: 'Rockford', town: null, date: '2026-12-19', startTime: '20:00', ...o };
};
const HEADER = 'Tonight in the 815 🎶';
const text = (picks: object[], others: object[] = [], header = HEADER) => postText({ header, picks, others });

test('post text: header, TONIGHT, closing; no old lines', () => {
  const { fb } = text([row('Solo', 'Bar')]);
  assert.deepEqual(fb, [HEADER, '', 'TONIGHT', '• Solo at Bar, 8 PM', '', 'Full week: https://815live.com', 'Got a show? shows@815live.com', '', '#Rockford #RockfordIL #LiveMusic #815']);
  assert.doesNotMatch(fb.join('\n'), /More good reasons|Downtown needs|ALSO TONIGHT|\?$|no live music|tonight at|is playing/im);
});

test('post text: TONIGHT is everything in start-time order, start times only; after midnight comes last', () => {
  const picks = [row('Late Pick', 'A', { startTime: '21:00', endTime: '23:00' }), row('Early Pick', 'B', { startTime: '18:00' })];
  const others = [
    row('Coffee Set', 'Cafe', { startTime: '08:00' }),
    row('After Midnight', 'C', { date: '2026-12-20', startTime: '00:30' }),
    row('Tie', 'D', { startTime: '21:00' }),
    row('Kids Show', 'Library, Main Library', { artists: [], startTime: '15:00' }),
  ];
  const fb = text(picks, others).fb;
  assert.deepEqual(fb.slice(2, 8), [
    'TONIGHT',
    '• Kids Show at Library (Main Library), 3 PM',
    '• Early Pick at B, 6 PM',
    '• Late Pick at A, 9 PM',
    '• Tie at D, 9 PM',
    '• After Midnight at C, 12:30 AM',
  ]);
  assert.doesNotMatch(fb.join('\n'), /Coffee|11 PM| to /);
});

test('post text: town in parentheses; several sets and doors times', () => {
  const fb = text([
    row('The Lone Canary', 'Pig Minds', { city: 'Machesney Park', town: 'Machesney Park' }),
    row('Carson Hall', 'Hard Rock', { startTime: '18:00', times: ['18:00', '21:00'] }),
    row('Big Act', 'Hall', { startTime: '19:00', startIsDoors: true }),
  ]).fb.join('\n');
  assert.match(fb, /• Carson Hall at Hard Rock, 6 and 9 PM\n• Big Act at Hall, doors 7 PM\n• The Lone Canary at Pig Minds \(Machesney Park\), 8 PM\n/);
});

test('post text: an event with a name gives it first; a name that holds every act gives it once', () => {
  const picks = [
    row('Ginja Jesus + Goofy Tooth', 'District', { startTime: '18:00', eventTitle: 'The Ginja Jesus Toy Drive' }),
    row('Mana Kintorso', 'District', { eventTitle: 'Rock with Mana Kintorso and Friends' }),
    row('Miles Nielsen + Kelly Steward', 'The Music Box', { eventTitle: 'A Holiday Evening with Miles & Kelly', upcoming: 'Wed, Dec 23', date: '2026-12-23', startTime: '19:30' }),
    row('Mana Kintorso', 'District', { eventTitle: 'Mana Kintorso Live and Friends', upcoming: 'Thu, Dec 24', date: '2026-12-24' }),
    row('Long-Shot Unplugged', 'Abreo', { artists: ['Long-Shot'], upcoming: 'Wed, Dec 23', date: '2026-12-23', startTime: '18:00' }),
  ];
  const fb = text(picks, [], 'Tonight + Coming Up in the 815 🎶').fb;
  assert.deepEqual(fb.slice(2, 11), [
    'TONIGHT',
    '• The Ginja Jesus Toy Drive at District, 6 PM: Ginja Jesus + Goofy Tooth',
    '• Rock with Mana Kintorso and Friends at District, 8 PM',
    '',
    'COMING UP',
    '• Wed, Dec 23: Long-Shot Unplugged at Abreo, 6 PM',
    '• Wed, Dec 23: A Holiday Evening with Miles & Kelly (Miles Nielsen + Kelly Steward) at The Music Box, 7:30 PM',
    '• Thu, Dec 24: Mana Kintorso Live and Friends at District, 8 PM',
    '',
  ]);
});

test('post text: nothing tonight gives no TONIGHT block, never a "nothing listed" line', () => {
  const fb = text([row('Later', 'Abreo', { upcoming: 'Wed, Dec 23', date: '2026-12-23' })], [], 'Coming Up in the 815 🎶').fb;
  assert.deepEqual(fb.slice(0, 5), ['Coming Up in the 815 🎶', '', 'COMING UP', '• Wed, Dec 23: Later at Abreo, 8 PM', '']);
  assert.doesNotMatch(fb.join('\n'), /TONIGHT|no live|nothing/i);
});

test('post text: "at", never "@"; venue names with "@" stay', () => {
  const picks = [row('Solo', "Mary's Place"), row('Duo', "Benny's @ Nest")];
  const { fb } = text(picks);
  assert.doesNotMatch(fb.join('\n').replace("Benny's @ Nest", '').replace('shows@815live.com', ''), /@/);
  assert.match(fb.join('\n'), /• Solo at Mary's Place, 8 PM\n• Duo at Benny's @ Nest, 8 PM/);
});

test('post text: always the same four hashtags, whatever the town', () => {
  const { fb } = text([row('Away', 'Rascals', { city: 'Loves Park', town: 'Loves Park' })]);
  assert.equal(fb.at(-1), '#Rockford #RockfordIL #LiveMusic #815');
});

test('post text: every show is listed, however many', () => {
  const picks = [row('Pick', "Mary's Place")];
  const many = Array.from({ length: 60 }, (_, i) => row(`Band Number ${i} With a Longish Name`, `Venue ${i}`, { startTime: '21:00' }));
  const fb = text(picks, many).fb.join('\n');
  assert.equal(fb.match(/Band Number/g)!.length, 60);
  assert.doesNotMatch(fb, /more on our site/);
});

test('yellow bar: full lineup only with more shows tonight, and only the kinds listed', () => {
  assert.deepEqual(barLines({ more: 3, whose: "tonight's", kinds: ['dj', 'bingo', 'karaoke', 'comedy', 'live-music'] }),
    ["See tonight's full lineup at 815live.com", 'Plus karaoke, comedy, bingo + DJ nights all week']);
  assert.deepEqual(barLines({ more: 0, whose: "tonight's", kinds: ['karaoke', 'dj'] }), ['See the full week at 815live.com', 'Plus karaoke + DJ nights all week']);
  assert.equal(barLines({ more: 0, whose: "tonight's", kinds: ['trivia', 'live-music'] })[1], 'Plus trivia all week');
  assert.equal(barLines({ more: 0, whose: "tonight's", kinds: ['live-music'] })[1], '');
});
