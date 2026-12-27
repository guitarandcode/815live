import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { crawlDelay, isAllowed } from '../scripts/ingest/lib/robots.ts';
import { parseIcs } from '../scripts/ingest/lib/ics.ts';
import { matchArtist } from '../scripts/ingest/lib/artists.ts';
import { classifyEvent } from '../scripts/ingest/lib/classify.ts';
import * as mpac from '../scripts/ingest/adapters/mendelssohn-pac.ts';
import * as rpl from '../scripts/ingest/adapters/rpl-nordlof.ts';
import * as inscape from '../scripts/ingest/adapters/inscape-collective.ts';
import { inferDate, parseEventPage, parseSitemap, toShows } from '../scripts/ingest/adapters/hard-rock-rockford.ts';

test('robots: wildcard and longest-match rules', () => {
  const marys = 'User-agent: *\nDisallow: /calendar/action~*/\nDisallow: /*controller=ai1ec_exporter_controller*\n';
  assert.equal(isAllowed(marys, 'http://x/?plugin=a&controller=ai1ec_exporter_controller&action=export').allowed, false);
  assert.equal(isAllowed(marys, 'http://x/calendar/action~month/').allowed, false);
  assert.equal(isAllowed(marys, 'http://x/calendar/').allowed, true);
  const hr = 'User-agent: *\nAllow: /*.js$\nDisallow: /*.pdf$\nDisallow: /sitecore/\n';
  assert.equal(isAllowed(hr, 'https://x/menu.pdf').allowed, false);
  assert.equal(isAllowed(hr, 'https://x/menu.pdf?v=1').allowed, true); // $ anchors the end
  assert.equal(isAllowed(hr, 'https://x/rockford/entertainment/upcoming-events/a').allowed, true);
  const split = 'User-agent: *\nAllow: /\n\nUser-agent: *\nDisallow: /api/\n'; // groups for * merge
  assert.equal(isAllowed(split, 'https://x/api/v2').allowed, false);
  const ours = 'User-agent: *\nDisallow: /\n\nUser-agent: 815liveBot\nAllow: /events\n';
  assert.equal(isAllowed(ours, 'https://x/events').allowed, true);
  assert.equal(isAllowed('', 'https://x/anything').allowed, true);
});

test('sitemap: event pages and lastmod only', () => {
  const xml = `<urlset>
    <url><loc>https://casino.hardrock.com/rockford/casino</loc><lastmod>2026-01-01</lastmod></url>
    <url><loc>https://casino.hardrock.com/rockford/entertainment/upcoming-events/hairnation</loc><lastmod>2026-09-03</lastmod></url>
    <url><loc>https://casino.hardrock.com/rockford/entertainment/upcoming-events/emily-wendy-2</loc><lastmod>2026-10-16</lastmod></url>
  </urlset>`;
  assert.deepEqual([...parseSitemap(xml)], [
    ['hairnation', '2026-09-03'],
    ['emily-wendy-2', '2026-10-16'],
  ]);
});

test('year inference needs a matching weekday inside the window', () => {
  assert.equal(inferDate('Saturday', 11, 21, '2026-10-24'), '2026-11-21');
  assert.equal(inferDate('Saturday', 1, 2, '2026-10-24'), '2027-01-02'); // next year
  assert.equal(inferDate('Friday', 11, 21, '2026-10-24'), undefined); // weekday doesn't fit
  assert.equal(inferDate('Saturday', 10, 17, '2026-10-24'), '2026-10-17'); // a week back: still found
  assert.equal(inferDate('Saturday', 10, 3, '2026-10-24'), undefined); // too far back
});

// Hand-written page in the shape of a Hard Rock event page (not copied).
const page = (title: string, body: string) =>
  `<html><head><title>${title}</title><script>var x = "Friday, May 1 | 6PM";</script></head><body><main>${body}</main></body></html>`;

test('event page: slots, stages, duplicates and out-of-scope stages', () => {
  const html = page(
    'Test Duo at Hard Rock Casino Rockford',
    `<h1>Test Duo</h1>
     <div>Saturday, October 31 | 6PM</div><div>Hard Rock Cafe</div>
     <div>Saturday, October 31 | 9:30PM</div><div>Council Oak</div>
     <div>Saturday, October 31 | 6PM</div><div>Hard Rock Cafe</div>
     <div>Sunday, November 1 | 7PM</div><div>Hard Rock Live</div>
     <p>Some words about the act.</p>`,
  );
  const { name, slots, skipped } = parseEventPage(html, '2026-10-24');
  assert.equal(name, 'Test Duo');
  assert.deepEqual(slots, [
    { date: '2026-10-31', startTime: '18:00', stage: 'Hard Rock Cafe' },
    { date: '2026-10-31', startTime: '21:30', stage: 'Council Oak' },
  ]);
  assert.equal(skipped.length, 1);
  const shows = toShows('test-duo-2', name, slots);
  assert.deepEqual(
    shows.map((s) => [s.id, s.uid]),
    [
      ['2026-10-31-hard-rock-test-duo-cafe', 'hard-rock-rockford:test-duo-2:2026-10-31T18:00@cafe'],
      ['2026-10-31-hard-rock-test-duo-council-oak', 'hard-rock-rockford:test-duo-2:2026-10-31T21:30@council-oak'],
    ],
  );
  assert.equal(shows[0].artists[0].slug, 'test-duo');
});

test('event page: ordinal day ("December 31st", Hard Rock format since late Nov 2026)', () => {
  const html = page(
    '7th heaven at Hard Rock Casino Rockford',
    '<div>Thursday, December 31st | 10PM</div><div>Hard Rock Cafe</div><div>Friday, January 1st | 9:30PM</div><div>Council Oak</div>',
  );
  const { slots } = parseEventPage(html, '2026-12-16');
  assert.deepEqual(slots, [
    { date: '2026-12-31', startTime: '22:00', stage: 'Hard Rock Cafe' },
    { date: '2027-01-01', startTime: '21:30', stage: 'Council Oak' },
  ]);
});

test('event page: a weekday that contradicts the date is an error, not a guess', () => {
  const html = page('X at Hard Rock Casino Rockford', '<div>Friday, October 31 | 6PM</div><div>Hard Rock Cafe</div>');
  assert.throws(() => parseEventPage(html, '2026-10-24'), /ambiguous/);
});

test('reconcile: replaces a refetched page, drops removed pages, keeps past and hand-made files', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ingest-'));
  mkdirSync(join(dir, 'shows'));
  mkdirSync(join(dir, 'artists'));
  const put = (id: string, v: object) => writeFileSync(join(dir, 'shows', `${id}.json`), JSON.stringify(v));
  const owned = (page: string, date: string) => ({ date, source: { uid: `hard-rock-rockford:${page}:${date}T18:00@cafe` } });
  put('old-slot', owned('act-a', '2026-11-01')); // act-a refetched without this slot -> deleted
  put('gone', owned('act-b', '2026-11-02')); // act-b no longer in sitemap -> deleted
  put('past', owned('act-b', '2026-10-01')); // past -> kept
  put('kept', owned('act-c', '2026-11-03')); // act-c unchanged (not refetched) -> kept
  put('manual', { date: '2026-11-04', source: { type: 'manual' } }); // hand-made -> kept
  process.env.INGEST_DATA = dir;
  const { reconcile } = await import(`../scripts/ingest/lib/store.ts?t=${Date.now()}`);
  const shows = toShows('act-a', 'Act A', [{ date: '2026-11-08', startTime: '18:00', stage: 'Hard Rock Cafe' }]);
  const changes = reconcile('hard-rock-rockford', new Map([['act-a', shows]]), new Set(['act-a', 'act-c']), '2026-10-24');
  assert.deepEqual(changes.deleted.sort(), ['gone', 'old-slot']);
  assert.deepEqual(readdirSync(join(dir, 'shows')).sort(), ['2026-11-08-hard-rock-act-a.json', 'kept.json', 'manual.json', 'past.json']);
  assert.deepEqual(changes.artistsCreated, ['act-a']);
  assert.equal(JSON.parse(readFileSync(join(dir, 'artists', 'act-a.json'), 'utf8')).auto, true);
  const written = JSON.parse(readFileSync(join(dir, 'shows', '2026-11-08-hard-rock-act-a.json'), 'utf8'));
  assert.equal(written.checked, '2026-10-24');
  assert.equal(written.source.kind, 'venue');
  // Running again with the same input changes nothing.
  const again = reconcile('hard-rock-rockford', new Map([['act-a', shows]]), new Set(['act-a', 'act-c']), '2026-10-24');
  assert.deepEqual([again.written, again.deleted], [[], []]);
  // An end time added by hand stays, unless the set's start time changes.
  const end = () => JSON.parse(readFileSync(join(dir, 'shows', '2026-11-08-hard-rock-act-a.json'), 'utf8')).endTime;
  put('2026-11-08-hard-rock-act-a', { ...written, endTime: '20:00' });
  reconcile('hard-rock-rockford', new Map([['act-a', shows]]), new Set(['act-a', 'act-c']), '2026-10-25');
  assert.equal(end(), '20:00');
  reconcile('hard-rock-rockford', new Map([['act-a', shows.map((s) => ({ ...s, startTime: '19:00' }))]]), new Set(['act-a', 'act-c']), '2026-10-25');
  assert.equal(end(), undefined);
  delete process.env.INGEST_DATA;
});

test('robots: crawl-delay from our group, else *', () => {
  assert.equal(crawlDelay('user-agent: * \ndisallow: \ncrawl-delay: 60\n'), 60);
  assert.equal(crawlDelay('User-agent: *\nCrawl-delay: 60\n\nUser-agent: 815liveBot\nAllow: /\n'), 0);
  assert.equal(crawlDelay(''), 0);
});

test('ics: folded lines, escapes, Chicago TZID and UTC times', () => {
  const ics = [
    'BEGIN:VCALENDAR',
    'BEGIN:VEVENT',
    'UID:1',
    'DTSTART;TZID=America/Chicago:20261204T190000',
    'SUMMARY: Christmas with the Abram',
    '  Collier Nonet',
    'URL:https://x/events/event/thursday-jazz-120326/',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'UID:2',
    'DTSTART:20261028T223000Z',
    'DTEND:20261029T010000Z',
    'SUMMARY:Rev\\, Raven',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'UID:3',
    'DTSTART:20261121T000000Z', // 6 PM CST the day before in UTC terms
    'SUMMARY:After DST',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const [a, b, c] = parseIcs(ics);
  assert.equal(a.summary, 'Christmas with the Abram Collier Nonet');
  assert.deepEqual(a.start, { date: '2026-12-04', time: '19:00' });
  assert.equal(b.summary, 'Rev, Raven');
  assert.deepEqual([b.start, b.end], [{ date: '2026-10-28', time: '17:30' }, { date: '2026-10-28', time: '20:00' }]);
  assert.deepEqual(c.start, { date: '2026-11-20', time: '18:00' });
  assert.throws(() => parseIcs('BEGIN:VEVENT\nDTSTART;TZID=America/New_York:20261204T190000\nEND:VEVENT'), /unsupported TZID/);
});

test('artists: exact matches reuse the slug; near names are flagged', () => {
  const dir = mkdtempSync(join(tmpdir(), 'artists-'));
  writeFileSync(join(dir, 'emily-hurd.json'), JSON.stringify({ name: 'Emily Hurd' }));
  writeFileSync(join(dir, 'abram-collier-quintet.json'), JSON.stringify({ name: 'Abram Collier Quintet' }));
  assert.deepEqual(matchArtist('Emily Hurd', dir), { slug: 'emily-hurd', name: 'Emily Hurd', existing: true, near: [] });
  assert.equal(matchArtist('The Emily Hurd', dir).slug, 'emily-hurd');
  const nonet = matchArtist('Abram Collier Nonet', dir);
  assert.equal(nonet.existing, false);
  assert.deepEqual(nonet.near, ['abram-collier-quintet']);
});

test('mendelssohn: bills, event page date, price line and tickets', () => {
  assert.deepEqual(mpac.parseBill('Christmas with the Abram Collier Nonet'), { title: 'Christmas with the Abram Collier Nonet', acts: ['Abram Collier Nonet'] });
  assert.deepEqual(mpac.parseBill('Berimbau Sextet with Krissy Bergmark'), { acts: ['Berimbau Sextet', 'Krissy Bergmark'] });
  assert.deepEqual(mpac.parseBill('Nicole Lee'), { acts: ['Nicole Lee'] });
  const html = `<h1>X</h1><p>Event Details</p><p>Date:</p><p>December 4, 2026 7:00 pm</p><p>Venue:</p><p>MPAC Auditorium</p>
    <p>A long description that mentions $5 parking but is far too long to be a price line, so it must not be read as one, no matter what.</p>
    <p>$20 In Advance / $25 At the Door / $6 Student</p>
    <a class="et_pb_button" href="https://app.arts-people.com/index.php?show=337756" target="_blank">PURCHASE TICKETS</a>`;
  assert.deepEqual(mpac.parseEventPage(html), {
    date: '2026-12-04',
    time: '19:00',
    cover: 20,
    notes: 'Tickets: $20 In Advance / $25 At the Door / $6 Student.',
    ticketUrl: 'https://app.arts-people.com/index.php?show=337756',
  });
  assert.equal(mpac.parseEventPage('<p>Date:</p><p>May 1, 2027 2:30 pm</p><p>Free admission</p>').cover, null);
});

test('rpl: music picked by keywords, acts from the title', () => {
  const ev = (summary: string, description = '') => ({ uid: '1', url: 'https://rockford.libnet.info/event/1', summary, description, start: { date: '2026-11-20', time: '17:00' } });
  assert.equal(rpl.isMusic(ev('The Nick Moss Trio', 'Music Off the Rock')), true);
  assert.equal(rpl.isMusic(ev("Reverend Raven and the Chain Smokin' Altar Boys", 'Great blues music, free admission.')), true);
  assert.equal(rpl.isMusic(ev('250th Anniversary Film Series - American Movies', 'Music on screen')), false);
  assert.equal(rpl.isMusic(ev('Open Mic and Poetry Slam', 'concert of words')), false);
  assert.equal(rpl.isMusic(ev("A Songwriter's Workshop")), false);
  assert.deepEqual(rpl.actsOf('Anthony Geraci: Where Were You'), ['Anthony Geraci']);
  assert.deepEqual(rpl.actsOf('Dave Specter with Brother John Kattke'), ['Dave Specter', 'Brother John Kattke']);
  const show = rpl.toShow(ev('The Nick Moss Trio', 'Crossroads Blues Society: free'));
  assert.equal(show.title, 'Music Off The Rock');
  assert.equal(show.cover, null);
  assert.equal(show.sourceUrl, 'https://rockford.libnet.info/event/1');
});

test('rpl: reads the library RSS feed, with local times from the description', async () => {
  const item = (id: number, title: string, description: string) => `<item><title><![CDATA[${title}]]></title>
    <link>https://rockford.libnet.info/event/${id}</link><description><![CDATA[${description}]]></description>
    <pubDate>Sat, 30 Jan 2027 17:00:00 +0000</pubDate></item>`;
  const xml = `<rss><channel><title>RSS Feed</title><link>https://rockford.libnet.info/</link>${[
    item(1, 'New Blues Band', 'Saturday, January 30 2027 5:00pm - 10:00pm \n Free concert'),
    item(2, "A Songwriter's Workshop", 'Tuesday, February 09 2027 6:00pm - 8:00pm \n Collaborate.'),
    item(3, 'CANCELLED: Jazz Trio', 'Friday, February 12 2027 12:00pm - 1:00pm \n Free concert'),
    item(4, 'Undated Quartet', 'Soon'),
  ].join('')}</channel></rss>`;
  const [concert, , noon] = rpl.parseFeed(xml);
  assert.deepEqual(concert, {
    uid: '1', url: 'https://rockford.libnet.info/event/1', summary: 'New Blues Band', description: 'Free concert',
    start: { date: '2027-01-30', time: '17:00' }, endTime: '22:00',
  });
  assert.equal(noon.start?.time, '12:00');

  const real = globalThis.fetch;
  const requested: [string, string][] = [];
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    requested.push([url, new Headers(init.headers).get('user-agent')!]);
    return url.endsWith('/robots.txt') ? new Response('', { status: 404 }) : new Response(xml);
  }) as typeof fetch;
  try {
    const r = await rpl.run({}, '2026-12-27');
    assert.deepEqual([r.refetched.get('2'), r.refetched.get('3'), r.refetched.has('4')], [[], [], false]);
    assert.ok(r.alive.has('4') && r.log.some((l) => l.startsWith('WARN') && l.includes('Undated Quartet')));
    assert.equal(r.newest, '2027-02-12');
  } finally {
    globalThis.fetch = real;
  }
  // One feed request, to the library's RSS link, as 815liveBot.
  assert.deepEqual(requested.map(([u]) => u), ['https://rockford.libnet.info/robots.txt', rpl.FEED]);
  assert.ok(requested.every(([, ua]) => ua.startsWith('815liveBot/1.0')));
  assert.equal(JSON.parse(Buffer.from(new URL(rpl.FEED).searchParams.get('data')!, 'base64').toString()).feedType, 'rss');
});

test('inscape: concerts and open mics listed, other music mentions flagged', () => {
  const at = (name: string, description = '') => ({ name, description, startDate: '2026-11-07T14:00:00-06:00', endDate: '2026-11-07T15:30:00-06:00' });
  assert.deepEqual(inscape.classify(at('Emily Hurd in Concert!')), { kind: 'concert', act: 'Emily Hurd' });
  assert.deepEqual(inscape.classify(at('Open Mic Night', 'Bring your guitar and play a few songs')), { kind: 'open-mic', category: 'open-mic' });
  assert.deepEqual(inscape.classify(at('Poetry Open Mic')), { kind: 'open-mic', category: 'other' });
  assert.deepEqual(inscape.classify(at('Open Mic Night')), { kind: 'skip', ask: 'open mic: music, comedy or spoken word?' });
  assert.deepEqual(inscape.classify(at('Trinadora Halloween Party', 'Music, dancing')), { kind: 'skip', ask: true });
  assert.deepEqual(inscape.classify(at('Shamanic Sound Bath', 'music')), { kind: 'skip', ask: false });
  const show = inscape.toShow('emily-hurd-in-concert', at('Emily Hurd in Concert!'), { kind: 'concert', act: 'Emily Hurd' });
  assert.deepEqual([show.id, show.date, show.startTime, show.endTime], ['2026-11-07-inscape-emily-hurd', '2026-11-07', '14:00', '15:30']);
  assert.equal(inscape.eventJsonLd('<script type="application/ld+json">{"@type":"Event","name":"A","startDate":"x"}</script>').name, 'A');
});

test('dry run and hand-entered shows: nothing written; a person\'s entry wins', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ingest-'));
  mkdirSync(join(dir, 'shows'));
  mkdirSync(join(dir, 'artists'));
  writeFileSync(join(dir, 'shows', 'hand.json'), JSON.stringify({ date: '2026-11-20', startTime: '18:00', venue: 'v', source: { type: 'manual' } }));
  process.env.INGEST_DATA = dir;
  const store = await import(`../scripts/ingest/lib/store.ts?t=${Date.now()}`);
  const show = (date: string) => ({ id: `${date}-x`, uid: `a:g:${date}`, date, startTime: '17:00', venue: 'v', category: 'live-music', artists: [{ slug: 'x', name: 'X' }], sourceUrl: 'https://x' });
  const log: string[] = [];
  const kept = store.deferToHandEntered([show('2026-11-20'), show('2026-11-21')], log);
  assert.deepEqual(kept.map((s: { date: string }) => s.date), ['2026-11-21']);
  assert.match(log[0], /kept hand-entered hand over 2026-11-20-x \(NOTE: source says 17:00, file says 18:00\)/);
  const changes = store.reconcile('a', new Map([['g', kept]]), new Set(['g']), '2026-10-27', true);
  assert.deepEqual([changes.written, changes.artistsCreated], [['2026-11-21-x'], ['x']]);
  assert.match(changes.details[0], /^\+ 2026-11-21-x: 2026-11-21 17:00 \[x\]/);
  assert.deepEqual(readdirSync(join(dir, 'shows')), ['hand.json']);
  assert.deepEqual(readdirSync(join(dir, 'artists')), []);
  delete process.env.INGEST_DATA;
});

test('classify: games, karaoke and comedy are other events; mixed and unclear nights are questions', () => {
  const cat = (title: string, text = '') => classifyEvent(title, text);
  assert.deepEqual(cat('80\'s Hair Bands Music Bingo'), { category: 'bingo' });
  assert.deepEqual(cat('Name That Tune'), { category: 'trivia' });
  assert.deepEqual(cat('Tuesday Trivia Night'), { category: 'trivia' });
  assert.deepEqual(cat('Thirsty Thursday Karaoke'), { category: 'karaoke' });
  assert.deepEqual(cat('Stand-Up Comedy: Next Stop Comedy'), { category: 'comedy' });
  assert.deepEqual(cat('Comedy Open Mic'), { category: 'comedy' });
  assert.deepEqual(cat('Open Mic Night', 'Play just 3 songs'), { category: 'open-mic' });
  assert.deepEqual(cat('Open Stage', 'acoustic'), { category: 'open-mic' });
  assert.deepEqual(cat('Poetry Slam Open Mic'), { category: 'other' });
  assert.deepEqual(cat('DJ Solow Dolo Halloween Party'), { category: 'dj' });
  assert.ok('ask' in cat('Open Mic & Karaoke Night')!);
  assert.ok('ask' in cat('Open Mic Night')!);
  assert.ok('ask' in cat('Open Mic and Poetry Slam', 'songwriters welcome')!);
  assert.ok('ask' in cat('Karaoke & Trivia')!);
  assert.equal(cat('Emily Hurd in Concert'), undefined); // the caller's default: live music
});

// Fozzy's iCal (saved 2026-11-06 from fozzys.net/?method=ical&id=5692) labels
// times TZID=UTC, but they're Chicago wall clock: DJ Visio is Friday Nov 27
// at 9 PM ("9 PM to 1:30 AM" in the same event's text), not 3 PM.
test('fozzys: "UTC" iCal times are read as Chicago local', async () => {
  const { parseFozzysIcs, toShow } = await import('../scripts/ingest/adapters/fozzys.ts');
  const text = readFileSync(new URL('./fixtures/fozzys/dj-visio-2026-11-27.ics', import.meta.url), 'utf8');
  assert.match(text, /DTSTART;TZID=UTC:20261127T210000/);
  const [ev] = parseFozzysIcs(text);
  assert.deepEqual(ev.start, { date: '2026-11-27', time: '21:00' });
  assert.throws(() => parseIcs(text), /unsupported TZID UTC/); // the plain parser refuses it
  const show = toShow({ summary: ev.summary, description: ev.description, date: ev.start.date, time: ev.start.time, url: ev.url! });
  assert.ok(!('skip' in show));
  assert.equal(show.date, '2026-11-27');
  assert.equal(show.startTime, '21:00');
  assert.equal(show.category, 'dj');
  assert.deepEqual(show.artists.map((a) => a.name), ['DJ Visio']);
  assert.equal(show.cover, null); // "No cover."
  assert.equal(show.endTime, undefined); // MEC's 23:55 placeholder isn't used
});

test('fozzys: sitemap and titles', async () => {
  const { parseEventSitemap, toShow } = await import('../scripts/ingest/adapters/fozzys.ts');
  const xml = `<urlset><url><loc>https://fozzys.net/events/dj-dez-live-dj-9/</loc><lastmod>2026-10-30T02:36:14+00:00</lastmod></url>
    <url><loc>https://fozzys.net/events/</loc><lastmod>2026-10-30T02:36:14+00:00</lastmod></url></urlset>`;
  assert.deepEqual([...parseEventSitemap(xml)], [['https://fozzys.net/events/dj-dez-live-dj-9/', '2026-10-30T02:36:14+00:00']]);
  const base = { date: '2026-11-18', time: '19:00', url: 'https://fozzys.net/events/pop-royalty-music-bingo-3/' };
  const bingo = toShow({ ...base, summary: 'Pop Royalty Music Bingo' });
  assert.ok(!('skip' in bingo) && bingo.category === 'bingo' && bingo.title === 'Pop Royalty Music Bingo' && bingo.id === '2026-11-18-fozzys-pop-royalty-music-bingo');
  assert.ok('skip' in toShow({ ...base, summary: 'Veterans Day 50% off a meal' }));
  assert.ok('skip' in toShow({ ...base, summary: 'Free Darts' }));
});
