import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  crossCheck,
  parseHeaderDate,
  parseKevin,
  parseLine,
  parseTime,
  readPost,
  resolveHeaderDate,
  runKevin,
  venueMatcher,
} from '../scripts/kevin.mjs';
import { loadData } from '../scripts/lib/listings.mjs';

/** runKevin, for tests that expect it to succeed. */
const run = (text: string, opts: object) => runKevin(text, opts) as { lines: string[]; result: any };
const POST_1128 = readFileSync(join(import.meta.dirname, 'fixtures', 'kevin-2026-11-28.txt'), 'utf8');

// Our listings for Sat Nov 28, 2026 as they stood when the post came out
// (trimmed to the fields the cross-check reads), plus the venues his lines name.
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const VENUES: [string, string, string, string[]?][] = [
  ['the-witches-haven', 'The Witches Haven', 'Rockton'],
  ['tipsy-hog', 'Tipsy Hog', 'Oregon'],
  ['hard-rock-casino-rockford', 'Hard Rock Casino Rockford', 'Rockford'],
  ['legends-bar-and-grill', 'Legends Bar and Grill', 'Machesney Park'],
  ['bennys-at-nest', "Benny's @ Nest", 'Machesney Park'],
  ['bennys-roscoe', "Benny's Roscoe", 'Roscoe'],
  ['palace-wine-bar', 'Palace Wine Bar', 'Rockford'],
  ['the-music-box', 'The Music Box', 'Rockford'],
  ['overflowing-cup', "The Overflowing Cup (Josiah's Place)", 'Beloit'],
  ['butterfly-club', 'The Butterfly Club', 'Beloit'],
  ['rock-a-bago', 'Rock-A-Bago', 'Rockford'],
  ['shattered-saloon', 'Shattered Bar', 'Loves Park', ['Shattered Saloon']],
  ['splitters', "Splitter's Bar & Grill", 'Loves Park'],
  ['screw-city-tavern', 'Screw City Tavern', 'Rockford'],
  ['mill-saloon', 'The Mill Saloon', 'Machesney Park'],
  ['whiskeys-roadhouse', "Whiskey's Roadhouse", 'Rockford'],
  ['best-dam-bar', 'Best Dam Bar', 'Davis'],
  ['hot-rod-nellies', "Hot Rod Nellie's", 'Pecatonica'],
  ['grand-avenue-pub', 'Grand Avenue Pub', 'Beloit'],
  ['fozzys-bar-and-grill', "Fozzy's Bar & Grill", 'Loves Park'],
  ['rural-on-tap', 'Rural On Tap', 'Rockford'],
  ['cahoots-rockford', 'Cahoots Rockford', 'Rockford'],
  ['new-mill-tap', 'New Mill Tap', 'New Milford'],
  ['murphys-pub-and-grill', "Murphy's Pub & Grill", 'Rockford'],
  ['rue-marche', 'Rue Marché', 'Rockford'],
  ['broadway-joes', "Broadway Joe's", 'Rockford'],
  ['district', 'District', 'Rockford'],
  ['easy-tiger', 'Easy Tiger', 'Loves Park'],
  ['marys-place', "Mary's Place", 'Rockford'],
  ['marys-market-roscoe', "Mary's Market Roscoe", 'Roscoe'],
  ['mulligans-pub-and-grill', "Mulligan's Pub & Grill", 'Rockford'],
];
const SHOWS: [string, string, string[], object?][] = [
  ['the-witches-haven', '18:30', ['Ten Minutes Til', 'x.ORACLES.x', 'Fuzzy Kitty', 'The Whammos!', 'Polly Wants Nirvana', 'Over the Limit']],
  ['tipsy-hog', '18:00', ['Mother of All Duos']],
  ['bennys-at-nest', '19:00', ['Rat Baxter'], { title: 'Thanksgiving Bash' }],
  ['legends-bar-and-grill', '19:00', ['McKenna Faith Winters', 'Leinaala & Dave']],
  ['overflowing-cup', '19:00', ['Gary Gilleran']],
  ['the-music-box', '19:00', ['Redwood Band'], { title: 'Stroll on State' }],
  ['best-dam-bar', '20:00', ['The Mystery Dates']],
  ['grand-avenue-pub', '20:00', ['Sensations']],
  ['hot-rod-nellies', '20:00', ['Jupiter Sky']],
  ['mill-saloon', '20:00', ['Wait, What?']],
  ['rock-a-bago', '20:00', ['Fast Lane']],
  ['screw-city-tavern', '20:00', ['The Real Deal']],
  ['shattered-saloon', '20:00', ['Missing Links']],
  ['whiskeys-roadhouse', '20:00', ['Reckless Redemption', 'Lights Out Alaska', 'Next To Eternity']],
  ['fozzys-bar-and-grill', '21:00', ['DJ Dez'], { category: 'dj' }],
  ['hard-rock-casino-rockford', '21:00', ['The Synergy Band']],
];
const RULES: [string, string, string, string][] = [
  ['palace-wine-bar', 'live-music', 'Local Sounds', '19:00'],
  ['rural-on-tap', 'karaoke', 'Karaoke', '21:00'],
];

function data1128(edit: (shows: Record<string, any>) => void = () => {}) {
  const dir = mkdtempSync(join(tmpdir(), 'kevin-'));
  const write = (sub: string, files: Record<string, object>) => {
    mkdirSync(join(dir, sub));
    for (const [id, rec] of Object.entries(files)) writeFileSync(join(dir, sub, `${id}.json`), JSON.stringify(rec));
  };
  write('venues', Object.fromEntries(VENUES.map(([id, name, city, aliases]) => [id, { name, city, aliases }])));
  write('artists', Object.fromEntries(SHOWS.flatMap(([, , names]) => names.map((n) => [slug(n), { name: n }]))));
  const shows = Object.fromEntries(
    SHOWS.map(([venue, startTime, names, extra]) => [
      `2026-11-28-${venue}`,
      { date: '2026-11-28', startTime, venue, category: 'live-music', artists: names.map(slug), checked: '2026-11-20', ...extra },
    ]),
  );
  edit(shows);
  write('shows', shows);
  write(
    'recurring',
    Object.fromEntries(RULES.map(([venue, category, title, startTime]) => [`${venue}-saturday`, { venue, category, title, weekday: 'saturday', startTime }])),
  );
  copyFileSync(join(import.meta.dirname, '..', 'data', 'aliases.json'), join(dir, 'aliases.json'));
  return dir;
}

test('kevin times are PM unless marked AM', () => {
  assert.equal(parseTime('7:00'), '19:00');
  assert.equal(parseTime('6:30'), '18:30');
  assert.equal(parseTime('11:00'), '23:00');
  assert.equal(parseTime('12:00'), '12:00');
  assert.equal(parseTime('10:30 AM'), '10:30');
  assert.equal(parseTime('12 am'), '00:00');
  assert.equal(parseTime('9'), '21:00');
  assert.equal(parseTime('All Day'), null);
});

test('kevin header date: weekday checked, nearest year', () => {
  const h = parseHeaderDate("Here's the daily post cued up on this SATURDAY 11/28. Please note");
  assert.deepEqual(h, { weekday: 'saturday', month: 11, day: 28 });
  assert.deepEqual(resolveHeaderDate(h, '2026-11-29'), { date: '2026-11-28' });
  // Early January reading a late-December post: the year before.
  assert.deepEqual(resolveHeaderDate({ weekday: 'thursday', month: 12, day: 31 }, '2027-01-02'), { date: '2026-12-31' });
  assert.match(resolveHeaderDate({ weekday: 'friday', month: 11, day: 28 }, '2026-11-29').error!, /isn't a friday/);
  // No date in the header: --date is required, and wins over a header that disagrees.
  assert.match(readPost('Here is a post\n*  A @ B (7:00)', { today: '2026-11-29' }).error!, /--date/);
  assert.equal(readPost('*  A @ B (7:00)', { today: '2026-11-29', date: '2026-11-27' }).date, '2026-11-27');
  assert.match(readPost(POST_1128, { today: '2026-11-29', date: '2026-11-27' }).warning!, /header date is 2026-11-28/);
});

test('kevin line shapes: town, canceled, per-act times, filler, not tonight', () => {
  const town = parseLine('*  Mother of All Duos @ Tipsy Hog in Oregon (6:00)')!;
  assert.equal(town.venueText, 'Tipsy Hog');
  assert.equal(town.town, 'Oregon');
  assert.equal(town.time, '18:00');
  assert.equal(town.category, 'live-music');
  assert.equal(town.skip, null);

  const canceled = parseLine('*  (CANCELED) Rat Baxter @ Benny\'s at Nest (7:00)')!;
  assert.equal(canceled.canceled, true);
  assert.equal(canceled.actText, 'Rat Baxter');

  const multi = parseLine('*  Ten Minutes Til (6:30), x.ORACLES.x (7:20), Fuzzy Kitty (8:10) @ The Witches Haven in Rockton (6:00)')!;
  assert.deepEqual(multi.acts, [
    { name: 'Ten Minutes Til', time: '18:30' },
    { name: 'x.ORACLES.x', time: '19:20' },
    { name: 'Fuzzy Kitty', time: '20:10' },
  ]);

  // A comma inside one act name doesn't split it.
  assert.deepEqual(parseLine('*  Wait, What? @ The Mill Saloon (8:00)')!.acts, [{ name: 'Wait, What?', time: null }]);

  assert.equal(parseLine('*  Stop in tonight @ Coach\'s Corner in Belvidere (8:00)', 'other')!.skip, 'filler');
  assert.equal(parseLine('*  Free Pool @ Crazy Times Pub & Grub (7:00)', 'other')!.skip, 'filler');
  assert.equal(parseLine('*  Stop in tonight @ Somewhere (8:00)', 'live')!.skip, 'filler');
  assert.match(parseLine('*  (next Saturday) Comedy Night @ The Hope & Anchor (8:00)', 'other')!.skip!, /not tonight/);

  const dj = parseLine('*  DJ Proper @ Grand Avenue Pub in Beloit (9:00)', 'other')!;
  assert.equal(dj.category, 'dj');
  assert.equal(parseLine('*  Saturday Nite Bingo @ Image Lounge (7:00)', 'other')!.category, 'bingo');
  assert.equal(parseLine('*  Karaoke @ Cahoots (7:00)', 'other')!.category, 'karaoke');

  // Headers, section markers and hashtags aren't entries.
  assert.equal(parseLine("Here's the daily post cued up on this SATURDAY 11/28."), null);
  assert.equal(parseLine('#SaturdayNightSpecial #BayCityRollers'), null);
});

test('kevin post 11/28 parses into 51 entries in two sections', () => {
  const { header, entries } = parseKevin(POST_1128);
  assert.deepEqual(header, { weekday: 'saturday', month: 11, day: 28 });
  assert.equal(entries.length, 51);
  assert.equal(entries.filter((e: any) => e.section === 'live').length, 22);
  assert.equal(entries.filter((e: any) => e.skip === 'filler').length, 15);
});

test('kevin venue matching: aliases file, punctuation, fuzzy, ambiguous, unknown', () => {
  const venues = Object.fromEntries(VENUES.map(([id, name, city, aliases]) => [id, { name, city, aliases }]));
  const aliases = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'data', 'aliases.json'), 'utf8'));
  const match = venueMatcher(venues, aliases);
  const id = (s: string) => match(s)?.id ?? null;
  assert.equal(id('Hard Rock Casino Council Oak Stage'), 'hard-rock-casino-rockford');
  assert.equal(id('Hard Rock Casino Cafe Stage'), 'hard-rock-casino-rockford');
  assert.equal(id('Splitters inside Park Lanes'), 'splitters');
  assert.equal(id("Benny's at Nest"), 'bennys-at-nest');
  assert.equal(id('Legends Bar & Grill'), 'legends-bar-and-grill');
  assert.equal(id('Shattered Saloon'), 'shattered-saloon');
  assert.equal(id('Rue Marche'), 'rue-marche');
  assert.equal(id("Murphy's Pub"), 'murphys-pub-and-grill');
  assert.equal(id('District Bar & Grill'), 'district');
  assert.equal(id('Cahoots'), 'cahoots-rockford');
  assert.equal(id('The Overflowing Cup'), 'overflowing-cup');
  assert.equal(id("Mulligan's Pub"), 'mulligans-pub-and-grill');
  assert.deepEqual(match("Benny's"), { ambiguous: ['bennys-at-nest', 'bennys-roscoe'] });
  assert.deepEqual(match("Mary's"), { ambiguous: ['marys-market-roscoe', 'marys-place'] });
  for (const unknown of ['Salt.Rockford', 'Top Dog Pizza & Pub', "Rascal's Bar and Grill", 'Image Lounge', 'Rockford']) {
    assert.equal(match(unknown), null, unknown);
  }
});

test('kevin 11/28 cross-check: Rat Baxter canceled, Grand Avenue conflict, eight missing live acts', () => {
  const { result: r } = run(POST_1128, { dataDir: data1128(), today: '2026-11-29' });
  const acts = (list: any[]) => list.map((e) => e.actText);

  assert.deepEqual(acts(r.canceled), ['Rat Baxter']);
  assert.equal(r.canceled[0].ours.id, 'shows/2026-11-28-bennys-at-nest');

  assert.deepEqual(
    r.conflicts.map((e: any) => [e.venueId, e.actText, e.ours.names.join(' + '), e.note]),
    [['grand-avenue-pub', 'DJ Proper', 'Sensations', 'different act']],
  );

  assert.deepEqual(acts(r.missing).sort(), [
    'Alex Christopher Music',
    'Carl Cole & Company',
    'Chris Lewis Music',
    'Justine Ewald',
    'Mike Williamson & Friends',
    'Paul Bronson',
    'PeaceFreak',
    'Rollin Whiskey',
  ]);
  assert.match(r.missing.find((e: any) => e.actText === 'Paul Bronson').note, /Local Sounds/);

  assert.deepEqual(
    r.untracked.map((e: any) => e.venueId),
    ['cahoots-rockford', 'new-mill-tap', 'murphys-pub-and-grill', 'rue-marche', 'broadway-joes', 'district', 'easy-tiger'],
  );
  assert.deepEqual(r.unknown.map((e: any) => e.venueText), ['Salt.Rockford', 'Top Dog Pizza & Pub', 'Image Lounge', "Rascal's Bar and Grill"]);
  assert.equal(r.matched.length, 15);
  // Every line lands somewhere: matched, flagged or skipped (unknown-venue live acts count once, under missing).
  const placed = r.matched.length + r.canceled.length + r.conflicts.length + r.missing.length + r.untracked.length + r.skipped.length;
  assert.equal(placed + r.unknown.filter((e: any) => e.category !== 'live-music').length, 51);
});

test('kevin cross-check: time differences, our own cancellations, nothing written', () => {
  const dir = data1128((shows) => {
    shows['2026-11-28-tipsy-hog'].startTime = '19:00'; // he says 6:00
    shows['2026-11-28-bennys-at-nest'].status = 'cancelled'; // we already caught it
    shows['2026-11-28-the-witches-haven'].startTime = '18:00'; // his line time; first act at 6:30 is fine too
  });
  const before = JSON.stringify(loadData(dir));
  const { result: r, lines } = run(POST_1128, { dataDir: dir, today: '2026-11-29' });
  assert.deepEqual(r.canceled, []);
  assert.deepEqual(
    r.conflicts.map((e: any) => [e.venueId, e.note]),
    [['tipsy-hog', 'different time'], ['grand-avenue-pub', 'different act']],
  );
  assert.equal(JSON.stringify(loadData(dir)), before);
  assert.ok(lines.some((l: string) => l === 'CANCELED by Kevin but still active for us: none'));
});

test('kevin cross-check matches karaoke by activity and our listing at the same venue', () => {
  const data = loadData(data1128());
  const post = parseKevin("Here's the daily post cued up on this SATURDAY 11/28.\n...... Karaoke ......\n*  Karaoke with KJ Somebody @ Rural on Tap (9:00)\n*  Karaoke @ Rural on Tap (6:00)");
  const r = crossCheck(post, { data, date: '2026-11-28' });
  assert.equal(r.matched.length, 1);
  assert.deepEqual(r.untracked.map((e: any) => e.time), ['18:00']);
});
