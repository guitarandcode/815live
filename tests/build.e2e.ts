// End-to-end: build the real site the way Cloudflare does (host TZ=UTC) at
// pinned instants, then check which days the built pages list.
// Run with `npm run test:build` (rebuilds dist/, ~5s per case).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

/** Fixed records for cases that must not depend on real listings (see its README). */
const FIXTURES = 'tests/fixtures/data';

function buildAt(instant: string, opts: { data?: string; env?: Record<string, string> } = {}) {
  execFileSync('npx', ['astro', 'build'], {
    env: { ...process.env, TZ: 'UTC', BUILD_NOW: instant, ...(opts.data && { SITE_DATA: opts.data }), ...opts.env },
    stdio: 'ignore',
  });
  const days = (file: string) =>
    [...readFileSync(`dist/${file}`, 'utf8').matchAll(/data-show-date="([\d-]+)"/g)].map((m) => m[1]);
  const homeHtml = readFileSync('dist/index.html', 'utf8');
  // The night the home page shows without its script (it carries hidden neighbours too).
  const home = homeNights(homeHtml).filter((n) => !n.hidden).map((n) => n.date);
  return { home, weekend: days('this-weekend.html'), footer: homeHtml, homeHtml };
}

/** Each night block on the home page, in page order. */
function homeNights(html: string) {
  const starts = [...html.matchAll(/<div class="home-night" ([^>]*)>/g)];
  return starts.map((m, i) => ({
    date: m[1].match(/data-home-night="([\d-]+)"/)![1],
    hidden: / hidden(?=$| )/.test(m[1]),
    quiet: / data-quiet(?=$| )/.test(m[1]),
    html: html.slice(m.index, starts[i + 1]?.index ?? html.indexOf('data-home-stale')),
  }));
}
const shownNight = (html: string) => homeNights(html).find((n) => !n.hidden)!;
/** A row's lines as a reader sees them, by show id: the one-line row, then the acts under it. */
function rowLines(html: string, id: string): string[] {
  const row = html.match(new RegExp(`<li class="row[^"]*" data-row="${id}"[^>]*>([\\s\\S]*?)</li>`))![1];
  return [...row.matchAll(/<p class="row-[a-z]+"[^>]*>([\s\S]*?)<\/p>/g)].map((m) => unescape(m[1].replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim());
}
const unescape = (s: string) => s.replaceAll('&#39;', "'").replaceAll('&amp;', '&');

/** Group id -> [count on the bar, count on its button, rows printed] for one night's HTML. */
function groupCounts(html: string): Record<string, number[]> {
  const out: Record<string, number[]> = {};
  const groups = [...html.matchAll(/<section class="group"[^>]*data-group="([a-z]+)"/g)];
  for (const [i, m] of groups.entries()) {
    const body = html.slice(m.index, html.indexOf('</section>', m.index));
    const bar = Number(body.match(/class="group-bar"[\s\S]*?<span class="n">(\d+)/)![1]);
    const button = html.match(new RegExp(`data-jump="${m[1]}">[^<]*<span class="n">(\\d+)`))?.[1];
    out[m[1]] = [bar, Number(button), body.match(/data-row=/g)!.length];
    assert.ok(i === 0 || groups[i - 1].index < m.index);
  }
  return out;
}

/** Runs the built home page's own scripts as of `instant`; returns what a visitor sees. */
function visit(html: string, instant: string) {
  const at = Date.parse(instant);
  class FakeDate extends Date {
    constructor(...a: any[]) {
      super(...((a.length ? a : [at]) as [number]));
    }
    static now() {
      return at;
    }
  }
  const nights = homeNights(html).map((n) => ({ ...n, dataset: { homeNight: n.date, day: n.html.match(/data-day="([^"]+)"/)![1] } }));
  const part = { textContent: '' };
  const date = { textContent: '', hidden: false };
  const link = { href: '' };
  const stale = { hidden: true, querySelector: () => link };
  const root = { dataset: {} as Record<string, string> };
  const document = {
    documentElement: root,
    querySelectorAll: () => nights,
    querySelector: (q: string) => ({ '[data-home-part]': part, '[data-home-date]': date, '[data-home-stale]': stale })[q],
    addEventListener() {},
  };
  const window: any = { addEventListener() {} };
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const run = [scripts.find((s) => s.includes('chicagoNight ='))!, scripts.find((s) => s.includes('data-home-night'))!];
  for (const s of run) new Function('document', 'window', 'location', 'Date', 'Intl', s)(document, window, {}, FakeDate, Intl);
  return { shown: nights.filter((n) => !n.hidden), part: part.textContent, date: date.textContent, stale: !stale.hidden, staleLink: link.href };
}

/** Site path of each built page -> the internal paths its plain hrefs link to (not links scripts add later). */
function linkGraph(): Map<string, Set<string>> {
  const graph = new Map<string, Set<string>>();
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const file = join(dir, e.name);
      if (e.isDirectory()) walk(file);
      else if (e.name.endsWith('.html')) {
        const page = '/' + relative('dist', file).replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '');
        const links = new Set<string>();
        for (const [, href] of readFileSync(file, 'utf8').matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
          const url = new URL(href.replaceAll('&amp;', '&'), `https://815live.com${page}`);
          if (url.origin === 'https://815live.com') links.add(url.pathname.replace(/\.html$/, '').replace(/(.)\/$/, '$1'));
        }
        graph.set(page, links);
      }
    }
  };
  walk('dist');
  return graph;
}

test('23:00 UTC build (6pm Chicago) still lists tonight', () => {
  const { home, weekend, footer } = buildAt('2026-10-24T23:00:00Z');
  assert.equal(home[0], '2026-10-24');
  assert.deepEqual(weekend.filter((d) => d < '2026-10-26'), weekend); // only Sat/Sun of this weekend
  assert.ok(weekend.includes('2026-10-24'));
  assert.match(footer, /Listings updated <time[^>]*>Oct 24, 2026, 6:00 PM<\/time>/);
  assert.doesNotMatch(footer, /All times Central|\d PM CT\b/); // readers are local; zone stays in JSON-LD
});

test('04:30 UTC build (11:30pm Chicago, already "tomorrow" in UTC) still lists tonight', () => {
  assert.equal(buildAt('2026-10-25T04:30:00Z').home[0], '2026-10-24');
});

test('weekly rules: on /weekly, expanded 8 weeks out, never further', () => {
  // Friday Jun 4, 2027 (1 PM Chicago). Horizon: 8 weeks = through Thu Jul 29.
  const { homeHtml } = buildAt('2027-06-04T18:00:00Z', { data: FIXTURES });
  assert.match(homeHtml, /href="\/weekly"/);
  const weekly = readFileSync('dist/weekly.html', 'utf8');
  assert.match(weekly, /<h2>Music<\/h2>[\s\S]*Wednesdays, 7 PM[\s\S]*<h2>Karaoke<\/h2>[\s\S]*Saturdays, 9 PM/);
  assert.match(readFileSync('dist/sitemap.xml', 'utf8'), /<loc>https:\/\/815live.com\/weekly<\/loc>/);
  const pages = readdirSync('dist/shows').filter((f) => f.includes('fixture-karaoke-saturday')).sort();
  assert.equal(pages.length, 8);
  assert.equal(pages[0], '2027-06-05-fixture-karaoke-saturday.html');
  assert.equal(pages.at(-1), '2027-07-24-fixture-karaoke-saturday.html'); // 8th Saturday
  assert.ok(!existsSync('dist/shows/2027-07-31-fixture-karaoke-saturday.html')); // 9th: past the horizon
  assert.ok(existsSync('dist/shows/2027-07-28-fixture-open-mic-wednesday.html')); // 8th Wednesday
  assert.ok(!existsSync('dist/shows/2027-08-04-fixture-open-mic-wednesday.html'));
  const ics = readFileSync('dist/calendar.ics', 'utf8');
  assert.equal(ics.match(/UID:[^\r]*fixture-karaoke-saturday@/g)?.length, 8);
  assert.doesNotMatch(readFileSync('dist/sitemap.xml', 'utf8'), /2027-07-31-fixture-karaoke/);
});

test('category pages: hidden filter links for empty categories, empty pages noindexed', () => {
  buildAt('2027-06-04T18:00:00Z', { data: FIXTURES }); // the fixtures have no comedy
  const home = readFileSync('dist/index.html', 'utf8');
  assert.match(home, /href="\/open-mic"/);
  assert.doesNotMatch(home, /href="\/comedy"/);
  // Other categories hang off /other-events, not the main row.
  const other = readFileSync('dist/other-events.html', 'utf8');
  assert.match(other, /<nav class="filters sub"[^>]*>[\s\S]*href="\/bingo"[\s\S]*href="\/karaoke"/);
  assert.doesNotMatch(other, /href="\/comedy"/);
  assert.match(readFileSync('dist/comedy.html', 'utf8'), /<meta name="robots" content="noindex">/);
  assert.doesNotMatch(readFileSync('dist/sitemap.xml', 'utf8'), /\/comedy</);
  const karaoke = readFileSync('dist/karaoke.html', 'utf8');
  assert.doesNotMatch(karaoke, /Fixture Open Mic/);
  assert.match(karaoke, /Every week<\/h2>[\s\S]*Saturdays, \d/); // weekly rules listed once
});

test('Monday build: this weekend means the coming Fri–Sun', () => {
  const { home, weekend } = buildAt('2026-10-26T15:00:00Z');
  assert.ok(!home.includes('2026-10-25'));
  assert.ok(weekend.length > 0);
  assert.ok(weekend.every((d) => d >= '2026-10-30' && d <= '2026-11-01'));
});

test('home: tonight only, then the Tomorrow banner, the next days, and the links out', () => {
  const { homeHtml } = buildAt('2026-10-24T23:00:00Z');
  assert.match(homeHtml, /<h1 id="tonight-heading"><span data-home-part>Tonight<\/span> in the/);
  assert.match(homeHtml, /data-home-date>Saturday, Oct 24</);
  const { date, html } = shownNight(homeHtml);
  assert.equal(date, '2026-10-24');
  // Every row is tonight's (a set before 4 AM has tomorrow's date).
  for (const [, d, h] of html.matchAll(/<time datetime="([\d-]+)T(\d\d)/g)) assert.ok(d === '2026-10-24' || (d === '2026-10-25' && h < '04'), d);
  assert.doesNotMatch(html, /Live music<|Report a change|class="trust"/);
  const count = html.match(/class="tomorrow-banner" href="\/tomorrow"[^>]*data-count="(\d+)"[^>]*>\s*<span>Tomorrow: (\d+) events?</)!;
  assert.equal(count[1], count[2]);
  assert.equal(Number(count[1]), readFileSync('dist/tomorrow.html', 'utf8').match(/data-row=/g)!.length);
  assert.deepEqual([...html.slice(html.indexOf('class="next-days"')).matchAll(/data-day-link="([\d-]+)"/g)].map((m) => m[1]), ['26', '27', '28', '29', '30'].map((d) => `2026-10-${d}`));
  assert.ok(html.indexOf('class="group"') < html.indexOf('tomorrow-banner') && html.indexOf('tomorrow-banner') < html.indexOf('next-days'));
  for (const p of ['this-weekend', 'calendar', 'weekly', 'free']) assert.match(html, new RegExp(`href="/${p}"`));
  assert.match(homeHtml, /<meta property="og:image" content="https:\/\/815live.com\/og.png">/);
  assert.ok(existsSync('dist/og.png'));
  // The date picker moved to the calendar and date pages; it still works without JS.
  assert.match(readFileSync('dist/calendar.html', 'utf8'), /<form class="date-jump" action="\/calendar"[\s\S]*<input[^>]*type="date"[^>]*min="2026-10-24"[^>]*max="2026-12-18"/);
  const strip = [...readFileSync('dist/date/2026-10-24.html', 'utf8').matchAll(/data-strip-date="([\d-]+)"/g)].map((m) => m[1]);
  assert.deepEqual(strip, ['24', '25', '26', '27', '28', '29', '30'].map((d) => `2026-10-${d}`));
});

test('quiet night: the usual note, then the next nights with music, each under its own day', () => {
  // A Tuesday; the fixtures' only weekly nights are Wednesday and Saturday.
  const { homeHtml } = buildAt('2027-06-01T18:00:00Z', { data: FIXTURES });
  assert.doesNotMatch(homeHtml, /no live music/i);
  const n = shownNight(homeHtml);
  assert.ok(n.quiet);
  assert.match(unescape(n.html), />Quiet night for live music\. Here's what's coming up\.</);
  assert.deepEqual([...n.html.matchAll(/data-quiet-day="([\d-]+)"/g)].map((m) => m[1]), ['2027-06-02', '2027-06-09']);
  assert.match(n.html, /Wednesday, Jun 2[\s\S]*Fixture Open Mic/);
  assert.deepEqual(groupCounts(n.html), {}); // nothing on tonight: no bars, only the Free button
  assert.match(n.html, /<nav class="jump"[^>]*>\s*<a class="to-free" href="\/free">Free<\/a>\s*<\/nav>/);
  assert.match(n.html, /Tomorrow: 1 event</);
});

test('a night with music has no quiet note and no other day', () => {
  const { homeHtml } = buildAt('2027-06-02T18:00:00Z', { data: FIXTURES }); // Wed: open mic
  const n = shownNight(homeHtml);
  assert.ok(!n.quiet);
  assert.doesNotMatch(n.html, /Quiet night|data-quiet-day/);
  assert.match(n.html, /Fixture Open Mic<\/a>\s*<span class="tag">Open mic<\/span>/);
});

test('groups, buttons and merged rows agree, on home, /tonight, date pages and the weekend', () => {
  const { homeHtml } = buildAt('2026-10-29T17:00:00Z', { data: FIXTURES }); // Thu: one band, two sets
  const read = (f: string) => readFileSync(`dist/${f}`, 'utf8');
  for (const html of [shownNight(homeHtml).html, read('tonight.html'), read('date/2026-10-29.html')]) {
    assert.deepEqual(groupCounts(html), { music: [1, 1, 1] });
    assert.match(html, /7 PM<\/time>[\s\S]*href="\/shows\/2026-10-29-fixture-hall-early"[\s\S]*also at\s*<a [^>]*href="\/shows\/2026-10-29-fixture-hall-late"[^>]*>9:30<\/a>/);
    assert.deepEqual(rowLines(html, '2026-10-29-fixture-hall-early'), ['Fixture Band · Fixture Hall · also at 9:30']);
  }
  // The weekend: a heading per day with its groups inside; Friday's two stages are one row.
  const weekend = read('this-weekend.html');
  assert.deepEqual([...weekend.matchAll(/class="big-day-heading"[\s\S]*?>([A-Z][a-z]+, [^<]+)<[\s\S]*?class="n">([^<]+)</g)].map((m) => [m[1], m[2]]), [
    ['Friday, October 30', '1 event'],
    ['Saturday, October 31', '1 event'],
  ]);
  assert.match(weekend, /<h3 class="group-bar"[^>]*>\s*Karaoke/);
  // Real listings: every bar, button and row count matches, every night the page carries.
  for (const n of homeNights(buildAt('2026-12-18T17:00:00Z').homeHtml))
    for (const [g, [bar, button, rows]] of Object.entries(groupCounts(n.html))) assert.deepEqual([bar, button], [rows, rows], `${n.date} ${g}`);
});

test('rows: one line each; acts go underneath only for a titled show with two or more', () => {
  const { homeHtml } = buildAt('2026-12-18T17:00:00Z');
  const pages = [shownNight(homeHtml).html, ...['tonight', 'this-weekend', 'date/2026-12-18'].map((f) => readFileSync(`dist/${f}.html`, 'utf8'))];
  for (const html of pages) {
    const row = (id: string) => rowLines(html, `2026-12-18-${id}`);
    assert.deepEqual(row('palace-wine-bar-feestet'), ['Feestet · Downtown After Dark · Palace Wine Bar']);
    assert.deepEqual(row('neighbors-bar-and-grill-rollin-dubs'), ['Rollin Dubs · Neighbors Bar & Grill, Loves Park']);
    assert.deepEqual(row('district-la-noche-buena-suena-asi'), [
      'La Noche Buena Suena Así · District · $25',
      'Grupo Altiro, Banda Peñasco de Zacatecas, Vagos, Tridente y Su Legión',
    ]);
    for (const [, line] of html.matchAll(/<p class="row-line"[^>]*>([\s\S]*?)<\/p>/g)) assert.doesNotMatch(line.replace(/<[^>]+>/g, ''), /·(?!\u00a0)/); // each dot is tied to the next item
    assert.deepEqual(row('maxines-social-karaoke'), ["Maxine's Social · Beloit"]);
    assert.deepEqual(row('rock-a-bago-karaoke'), ['Rock-A-Bago · Rockford']); // the town shows even for Rockford
    assert.match(html, />DJ Turn 1<\/a>\s*<span class="tag">DJ<\/span>\s*·\sFeral &amp; Festive/);
  }
});

test('the home page turns over at 4 AM by itself, before any rebuild', () => {
  const { homeHtml } = buildAt('2026-10-28T10:00:00Z', { data: FIXTURES }); // Wed, 5 AM: open mic, a band, trivia
  const wed = visit(homeHtml, '2026-10-28T23:30:00Z');
  assert.deepEqual([wed.shown.map((n) => n.date), wed.part, wed.date], [['2026-10-28'], 'Tonight', 'Wednesday, Oct 28']);
  assert.deepEqual(groupCounts(wed.shown[0].html), { music: [2, 2, 2], trivia: [1, 1, 1] });
  const after = visit(homeHtml, '2026-10-29T08:59:00Z'); // 3:59 AM Thursday: still Wednesday night
  assert.deepEqual([after.shown.map((n) => n.date), after.part], [['2026-10-28'], 'Tonight']);
  const thu = visit(homeHtml, '2026-10-29T09:01:00Z'); // 4:01 AM: Thursday, with its own everything
  assert.deepEqual([thu.shown.map((n) => n.date), thu.part, thu.date], [['2026-10-29'], 'Today', 'Thursday, Oct 29']);
  assert.deepEqual(groupCounts(thu.shown[0].html), { music: [1, 1, 1] });
  assert.match(thu.shown[0].html, /data-day-link="2026-10-30" data-count="1"/);
  // Nothing for that night on a very old copy: point at its date page instead.
  const old = visit(homeHtml, '2026-11-20T18:00:00Z');
  assert.deepEqual([old.shown.length, old.stale, old.staleLink], [0, true, '/date/2026-11-20']);
});

test('built between midnight and 4 AM, last night keeps its weekly events', () => {
  const { homeHtml } = buildAt('2026-11-05T08:17:00Z', { data: FIXTURES }); // Thu 2:17 AM: the CI build
  const { shown } = visit(homeHtml, '2026-11-05T08:30:00Z');
  assert.equal(shown[0].date, '2026-11-04');
  assert.match(shown[0].html, /2026-11-04-fixture-open-mic-wednesday/);
  assert.ok(existsSync('dist/shows/2026-11-04-fixture-open-mic-wednesday.html'));
  assert.doesNotMatch(readFileSync('dist/sitemap.xml', 'utf8'), /2026-11-04/);
});

test('submit page: mailto with a template, in the nav and the sitemap', () => {
  buildAt('2026-10-26T15:00:00Z');
  const submit = readFileSync('dist/submit.html', 'utf8');
  assert.match(submit, /href="mailto:shows@815live.com\?subject=Show%20submission&amp;body=Act%20name%3A%20/);
  assert.match(readFileSync('dist/index.html', 'utf8'), /<a class="submit-link" href="\/submit"/);
  assert.match(readFileSync('dist/about.html', 'utf8'), /href="\/submit"/);
  assert.match(readFileSync('dist/sitemap.xml', 'utf8'), /<loc>https:\/\/815live.com\/submit<\/loc>/);
});

test('date pages: 56 days (the recurring horizon), own titles, empty ones noindexed and out of the sitemap', () => {
  buildAt('2026-10-24T23:00:00Z', { data: FIXTURES });
  const files = readdirSync('dist/date').sort();
  assert.equal(files.length, 56);
  assert.equal(files[0], '2026-10-24.html');
  assert.equal(files.at(-1), '2026-12-18.html');
  const sitemap = readFileSync('dist/sitemap.xml', 'utf8');
  assert.match(sitemap, /<loc>https:\/\/815live.com\/calendar<\/loc>/);
  let full = 0;
  let empty = 0;
  for (const f of files) {
    const html = readFileSync(`dist/date/${f}`, 'utf8');
    const date = f.slice(0, -5);
    const hasShows = html.includes('data-row=');
    const inSitemap = sitemap.includes(`/date/${date}</loc>`);
    assert.equal(html.includes('<meta name="robots" content="noindex">'), !hasShows, f);
    assert.equal(inSitemap, hasShows, f);
    hasShows ? full++ : empty++;
  }
  assert.ok(full > 0 && empty > 0, `need both kinds to test (full ${full}, empty ${empty})`);
  assert.match(
    readFileSync('dist/date/2026-11-14.html', 'utf8'),
    /<title>Live music in Rockford on Saturday, November 14 \| 815live<\/title>/,
  );
  const cal = readFileSync('dist/calendar.html', 'utf8');
  assert.match(cal, /href="\/date\/2026-10-24"/);
  assert.match(cal, /href="\/date\/2026-12-18"/);
  assert.doesNotMatch(cal, /href="\/date\/2026-12-19"/);
  assert.doesNotMatch(sitemap, /\/date\/2026-12-19</);
  // The pager stops at the last date page; the one before it still links forward.
  assert.doesNotMatch(readFileSync('dist/date/2026-12-18.html', 'utf8'), /rel="next"/);
  assert.match(readFileSync('dist/date/2026-12-17.html', 'utf8'), /href="\/date\/2026-12-18" rel="next"/);
  assert.match(readFileSync('dist/date/2026-12-18.html', 'utf8'), /<input[^>]*max="2026-12-18"/);
});


test('listings show their source, last-checked date and a report link', () => {
  buildAt('2026-10-26T18:00:00Z');
  const page = readFileSync('dist/shows/2026-10-30-best-dam-bar.html', 'utf8');
  assert.match(page, /href="https:\/\/www.facebook.com\/events\/2117510702175424"[^>]*>Facebook event</);
  assert.match(page, /Last checked<\/dt>\s*<dd><time datetime="2026-10-26">/);
  assert.match(page, /href="mailto:shows@815live.com\?subject=Change%3A%20The%20Shifty%20Boys%20Unplugged%20at%20Best%20Dam%20Bar/);
  assert.match(page, /<footer[\s\S]*Shows change; check with the venue before heading out\./);
  // Rows don't carry source or report links; every show page has both.
  for (const f of ['index.html', 'tonight.html', 'this-weekend.html', 'karaoke.html', 'venues/best-dam-bar.html'])
    assert.doesNotMatch(readFileSync(`dist/${f}`, 'utf8').replace(/<footer[\s\S]*/, ''), /Report a change|class="trust"/, f);
  for (const f of readdirSync('dist/shows')) {
    const html = readFileSync(`dist/shows/${f}`, 'utf8');
    assert.match(html, /<dt>Source<\/dt>\s*<dd>\s*\S/, f);
    assert.match(html, /href="mailto:shows@815live.com\?subject=Change[^"]*">Report a change</, f);
  }
  // Partial line-ups say more acts are coming.
  buildAt('2026-10-27T18:00:00Z', { data: FIXTURES });
  assert.match(readFileSync('dist/shows/2026-10-28-fixture-hall.html', 'utf8'), /Fixture Band, more TBA/);
  assert.match(rowLines(readFileSync('dist/tomorrow.html', 'utf8'), '2026-10-28-fixture-hall')[0], /^Fixture Band, more TBA · Wednesday Fixture Show · Fixture Hall/);
});

test('tonight, tomorrow and free landing pages', () => {
  buildAt('2026-10-27T23:00:00Z'); // Tuesday 6 PM Chicago
  const days = (file: string) => [...readFileSync(`dist/${file}`, 'utf8').matchAll(/data-show-date="([\d-]+)"/g)].map((m) => m[1]);
  assert.ok(days('tonight.html').every((d) => d === '2026-10-27' || d === '2026-10-28'));
  assert.ok(days('tonight.html').includes('2026-10-27'));
  assert.ok(days('tomorrow.html').every((d) => d === '2026-10-28' || d === '2026-10-29'));
  assert.match(readFileSync('dist/tonight.html', 'utf8'), /<title>Live Music in Rockford Tonight \| 815live<\/title>/);
  const free = readFileSync('dist/free.html', 'utf8');
  assert.match(free, /<title>Free Live Music in Rockford \| 815live<\/title>/);
  for (const [, id] of free.matchAll(/href="\/shows\/([^"]+)"/g)) {
    const file = `data/shows/${id}.json`;
    if (existsSync(file)) {
      const cover = JSON.parse(readFileSync(file, 'utf8')).cover;
      assert.ok(cover === null || cover === 0, `${id} is on /free with cover ${cover}`);
    }
  }
  const sitemap = readFileSync('dist/sitemap.xml', 'utf8');
  for (const p of ['tonight', 'tomorrow', 'free']) assert.match(sitemap, new RegExp(`<loc>https://815live.com/${p}</loc>`));
});

test('Chicago dates on a UTC build: 02:00 UTC is still the previous evening', () => {
  // Wed Oct 28, 02:00 UTC = Tue Oct 27, 9 PM in Chicago (CDT).
  buildAt('2026-10-28T02:00:00Z', { data: FIXTURES });
  const read = (f: string) => readFileSync(`dist/${f}`, 'utf8');
  const days = (f: string) => [...read(f).matchAll(/data-show-date="([\d-]+)"/g)].map((m) => m[1]);
  assert.deepEqual(days('tonight.html'), ['2026-10-27']);
  assert.match(read('tonight.html'), /Tuesday, October 27 in Rockford/);
  assert.match(read('tonight.html'), /href="\/shows\/2026-10-27-fixture-hall"/);
  assert.deepEqual([...new Set(days('tomorrow.html'))], ['2026-10-28']);
  assert.match(read('tomorrow.html'), /Wednesday, October 28 in Rockford/);
  assert.match(read('index.html'), /data-built="2026-10-27"/);
  const dates = readdirSync('dist/date').sort();
  assert.equal(dates[0], '2026-10-27.html');
  const sitemapDates = [...read('sitemap.xml').matchAll(/\/date\/([\d-]+)</g)].map((m) => m[1]);
  assert.equal(sitemapDates[0], '2026-10-27');
  assert.ok(!sitemapDates.includes('2026-10-26'));
  assert.match(read('this-weekend.html'), /Fri, Oct 30 – Sun, Nov 1/);
});

test('preview builds keep production canonicals and sitemap URLs', () => {
  buildAt('2026-10-28T02:00:00Z', {
    data: FIXTURES,
    env: { CF_PAGES: '1', CF_PAGES_BRANCH: 'seo-and-sources', CF_PAGES_URL: 'https://abc123.815live.pages.dev' },
  });
  const tonight = readFileSync('dist/tonight.html', 'utf8');
  assert.match(tonight, /<link rel="canonical" href="https:\/\/815live.com\/tonight">/);
  assert.match(tonight, /<meta property="og:url" content="https:\/\/815live.com\/tonight">/);
  const locs = [...readFileSync('dist/sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.length > 0 && locs.every((u) => u.startsWith('https://815live.com/')));
  assert.doesNotMatch(readFileSync('dist/index.html', 'utf8'), /pages\.dev/);
});


test('internal links: home, header, day strip and filters reach /tonight, /tomorrow and /free', () => {
  buildAt('2026-10-27T23:00:00Z'); // Tuesday 6 PM
  const read = (f: string) => readFileSync(`dist/${f}`, 'utf8');
  const home = read('index.html');
  assert.match(home, /<nav aria-label="Main">\s*<a href="\/tonight">Tonight<\/a>/);
  const strip = read('date/2026-10-28.html');
  assert.match(strip, /href="\/tonight" data-day-link="2026-10-27" class="day-chip/);
  assert.match(strip, /href="\/tomorrow" data-day-link="2026-10-28" class="day-chip/);
  assert.match(strip, /href="\/date\/2026-10-29" data-day-link="2026-10-29" class="day-chip/);
  assert.match(shownNight(home).html, /href="\/tomorrow" data-day-link="2026-10-28"/);
  assert.match(shownNight(home).html, /href="\/date\/2026-10-29" data-day-link="2026-10-29"/);
  assert.match(home, /<nav class="jump"[\s\S]*?href="\/free">Free<\/a>/);
  assert.match(read('karaoke.html'), /<nav class="filters"[\s\S]*?<a href="\/free">Free<\/a>/);
  assert.match(read('free.html'), /<a href="\/free" aria-current="page">Free<\/a>/);
  // Home and /tonight, and the date pages and the landing pages, don't share a title or h1.
  const head = (f: string) => [read(f).match(/<title>([^<]*)/)![1], read(f).match(/<h1[^>]*>([\s\S]*?)<\/h1>/)![1]];
  const pages = ['index.html', 'tonight.html', 'date/2026-10-27.html', 'tomorrow.html', 'date/2026-10-28.html'];
  for (const part of [0, 1]) assert.equal(new Set(pages.map((f) => head(f)[part])).size, pages.length);
  assert.match(read('date/2026-10-27.html'), /<link rel="canonical" href="https:\/\/815live.com\/date\/2026-10-27">/);
  assert.match(read('date/2026-10-27.html'), /<a href="\/tonight">Tonight<\/a>/);
  assert.match(read('date/2026-10-28.html'), /<a href="\/tomorrow">Tomorrow<\/a>/);
});

/** A page's <main>, so names in its <head> (title, description) don't count. */
const main = (html: string) => html.slice(html.indexOf('<main'));

/** Titles and meta descriptions that two or more indexable (not noindex) built pages share. */
function duplicateHeads(): string[] {
  const seen = new Map<string, string[]>();
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const file = join(dir, e.name);
      if (e.isDirectory()) walk(file);
      else if (e.name.endsWith('.html')) {
        const html = readFileSync(file, 'utf8');
        if (html.includes('<meta name="robots" content="noindex">')) continue;
        const title = html.match(/<title>([^<]*)<\/title>/)?.[1];
        const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
        for (const key of [`title: ${title}`, `description: ${description}`]) seen.set(key, [...(seen.get(key) ?? []), file]);
      }
    }
  };
  walk('dist');
  return [...seen].filter(([, files]) => files.length > 1).map(([key, files]) => `${key} (${files.join(', ')})`);
}

/** Sitemap URLs that no other built page links to. */
function orphans(): string[] {
  const graph = linkGraph();
  const inbound = new Map<string, number>();
  for (const [page, links] of graph) for (const to of links) if (to !== page) inbound.set(to, (inbound.get(to) ?? 0) + 1);
  const locs = [...readFileSync('dist/sitemap.xml', 'utf8').matchAll(/<loc>https:\/\/815live\.com([^<]*)<\/loc>/g)].map((m) => m[1] || '/');
  assert.ok(locs.length > 0);
  return locs.filter((p) => !inbound.get(p));
}

test('real data: no orphans, and no two indexable pages share a title or description', () => {
  buildAt(new Date().toISOString()); // today's real listings, as the daily build sees them
  assert.ok(readFileSync('dist/sitemap.xml', 'utf8').split('<loc>').length > 100);
  const found = orphans();
  assert.deepEqual(found, [], `sitemap pages nothing links to: ${found.join(', ')}`);
  const dupes = duplicateHeads();
  assert.deepEqual(dupes, [], `shared by more than one indexable page:\n${dupes.join('\n')}`);
});

test('past shows keep their pages but leave the sitemap', () => {
  buildAt('2026-10-29T18:00:00Z', { data: FIXTURES }); // the fixture shows are Oct 27 and 28
  assert.ok(existsSync('dist/shows/2026-10-27-fixture-hall.html'));
  assert.doesNotMatch(readFileSync('dist/sitemap.xml', 'utf8'), /\/shows\/2026-10-2[78]-fixture-(hall|bar)</);
});

test('other events: after the music, each in its own group; category pages linked from every footer', () => {
  buildAt('2026-10-28T17:00:00Z', { data: FIXTURES }); // Wed noon: open mic, a band, then trivia
  const read = (f: string) => readFileSync(`dist/${f}`, 'utf8');
  const home = read('index.html');
  for (const html of [shownNight(home).html, main(read('tonight.html')), main(read('date/2026-10-28.html'))]) {
    assert.deepEqual(Object.keys(groupCounts(html)), ['music', 'trivia']);
    const trivia = html.indexOf('data-group="trivia"');
    assert.ok(html.indexOf('Fixture Open Mic') < trivia && html.indexOf('Wednesday Fixture Show') < trivia && html.indexOf('Fixture Trivia') > trivia);
  }
  const filters = read('free.html').match(/<nav class="filters"[^>]*>([\s\S]*?)<\/nav>/)![1];
  assert.deepEqual([...filters.matchAll(/href="([^"]+)"/g)].map((m) => m[1]), ['/', '/live-music', '/open-mic', '/free', '/weekly', '/other-events']);
  const footer = home.slice(home.indexOf('<footer'));
  for (const p of ['live-music', 'open-mic', 'trivia', 'bingo', 'karaoke', 'other-events', 'weekly']) assert.match(footer, new RegExp(`href="/${p}"`));
  assert.doesNotMatch(footer, /href="\/comedy"/);
  // Category pages: their own titles; 'other' has no page; empty ones stay noindexed and out of the sitemap.
  assert.match(read('trivia.html'), /<title>Trivia nights in Rockford, IL \| 815live<\/title>/);
  assert.match(read('trivia.html'), /<h1>Trivia nights<\/h1>/);
  assert.match(read('bingo.html'), /<title>Bingo in Rockford, IL: tonight and this week \| 815live<\/title>/);
  assert.match(read('bingo.html'), /<meta name="description" content="Where to play bingo in Rockford/);
  assert.match(read('karaoke.html'), /<title>Karaoke nights in Rockford, IL \| 815live<\/title>/); // unchanged
  assert.match(read('comedy.html'), /<title>Comedy shows in Rockford, IL \| 815live<\/title>/); // unchanged
  assert.match(read('comedy.html'), /<meta name="robots" content="noindex">/);
  assert.match(read('other-events.html'), /<title>Trivia, Bingo, Karaoke and Comedy in Rockford \| 815live<\/title>/);
  assert.ok(!existsSync('dist/other.html'));
  const sitemap = read('sitemap.xml');
  for (const p of ['other-events', 'trivia', 'bingo', 'karaoke', 'open-mic']) assert.match(sitemap, new RegExp(`<loc>https://815live.com/${p}</loc>`));
  assert.doesNotMatch(sitemap, /\/(comedy|other)</);
  assert.deepEqual(orphans(), []);
  assert.deepEqual(duplicateHeads(), []);
});

test('show titles: only pages that would collide add the time, then the stage', () => {
  buildAt('2026-10-28T17:00:00Z', { data: FIXTURES });
  const head = (id: string) => {
    const html = readFileSync(`dist/shows/${id}.html`, 'utf8');
    const get = (re: RegExp) => html.match(re)![1].replaceAll('&#39;', "'");
    return { title: get(/<title>([^<]*)/), og: get(/<meta property="og:title" content="([^"]*)"/), description: get(/<meta name="description" content="([^"]*)"/) };
  };
  // Two sets, same act, venue and day: each adds its start time.
  assert.equal(head('2026-10-29-fixture-hall-early').title, 'Fixture Band at Fixture Hall, Thursday, October 29, 7 PM | 815live');
  assert.equal(head('2026-10-29-fixture-hall-late').title, 'Fixture Band at Fixture Hall, Thursday, October 29, 9:30 PM | 815live');
  assert.equal(head('2026-10-29-fixture-hall-late').og, 'Fixture Band at Fixture Hall, Thursday, October 29, 9:30 PM');
  // Two stages at the same time: the time isn't enough, so each adds its stage, in the description too.
  const main = head('2026-10-30-fixture-hall-main');
  const side = head('2026-10-30-fixture-hall-side');
  assert.equal(main.title, 'Fixture Band at Fixture Hall, Friday, October 30, 8 PM, Main stage | 815live');
  assert.equal(side.og, 'Fixture Band at Fixture Hall, Friday, October 30, 8 PM, Side stage');
  assert.match(side.description, /on Friday, October 30 at 8 PM, Side stage\./);
  assert.notEqual(main.description, side.description);
  // Everything else keeps its title exactly.
  assert.equal(head('2026-10-28-fixture-hall').title, 'Wednesday Fixture Show at Fixture Hall, Wednesday, October 28 | 815live');
  assert.equal(head('2026-10-28-fixture-hall').description, 'Wednesday Fixture Show at Fixture Hall in Rockford, IL on Wednesday, October 28 at 8 PM.');
  assert.deepEqual(duplicateHeads(), []);
});

test('JSON-LD: MusicEvent for music, SocialEvent for games and karaoke, no bands on non-music', () => {
  buildAt('2026-10-28T17:00:00Z', { data: FIXTURES });
  const ld = (id: string) => {
    const html = readFileSync(`dist/shows/${id}.html`, 'utf8');
    return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((o) => o.startDate);
  };
  assert.equal(ld('2026-10-28-fixture-hall')['@type'], 'MusicEvent');
  assert.equal(ld('2026-10-28-fixture-hall').performer[0]['@type'], 'MusicGroup');
  assert.equal(ld('2026-10-28-fixture-open-mic-wednesday')['@type'], 'MusicEvent');
  assert.equal(ld('2026-10-28-fixture-bar')['@type'], 'SocialEvent');
  assert.equal(ld('2026-10-28-fixture-bar').performer, undefined);
  assert.equal(ld('2026-10-31-fixture-karaoke-saturday')['@type'], 'SocialEvent');
});

test("a quiet night's other events come first as tonight's, then the note and the music ahead", () => {
  buildAt('2027-06-04T18:00:00Z', { data: FIXTURES }); // Fri: bingo only; Sat: karaoke only; Wed: open mic
  const read = (f: string) => readFileSync(`dist/${f}`, 'utf8');
  const home = read('index.html');
  assert.doesNotMatch(home, /no live music/i);
  const n = shownNight(home);
  assert.deepEqual(groupCounts(n.html), { bingo: [1, 1, 1] });
  assert.ok(n.html.indexOf('Fixture Bingo') < n.html.indexOf('Quiet night for live music'));
  assert.deepEqual([...n.html.matchAll(/data-quiet-day="([\d-]+)"/g)].map((m) => m[1]), ['2027-06-09', '2027-06-16']); // Sat is karaoke only
  const tonight = main(read('tonight.html'));
  assert.match(tonight, /Quiet night for live music\. Try tomorrow or this weekend\./);
  assert.match(tonight, /Fixture Bingo/);
  const free = main(read('free.html'));
  assert.ok(free.indexOf('Fixture Bingo') > free.indexOf('Also free') && free.indexOf('Fixture Open Mic') < free.indexOf('Also free'));
});

test("New Year's Eve guide: listed and linked until 4 AM on Jan 1, then kept with a note", () => {
  const read = (f: string) => readFileSync(`dist/${f}`, 'utf8');
  const tagHidden = (html: string, which: string) =>
    [...html.matchAll(new RegExp(`<p[^>]*data-nye="${which}"[^>]*>`, 'g'))].map((m) => / hidden/.test(m[0]));

  // 3:30 AM Chicago on January 1: still the night.
  for (const instant of ['2026-12-20T18:00:00Z', '2027-01-01T09:30:00Z']) {
    buildAt(instant);
    const page = read('new-years-eve.html');
    assert.ok(unescape(page).includes("<title>New Year's Eve 2026 in Rockford, IL: Live Music & Parties | 815live</title>"));
    assert.match(page, /<link rel="canonical" href="https:\/\/815live\.com\/new-years-eve"/);
    assert.match(page, /<meta name="description" content="[^"]{50,}"/);
    assert.deepEqual([tagHidden(page, 'before'), tagHidden(page, 'after')], [[false, false, false], [true]]);
    for (const s of ['Confirm with the venue before you go', 'Playing or hosting?', 'shows@815live.com', 'Last updated']) assert.ok(page.includes(s), s);
    assert.match(read('index.html'), /class="nye-link" data-show-date="2026-12-31"[\s\S]{0,80}href="\/new-years-eve"/);
    assert.ok(read('sitemap.xml').includes('<loc>https://815live.com/new-years-eve</loc>'));

    // Every row links to a show page that has Event markup; live music first.
    const groups = [...page.matchAll(/data-group="([a-z]+)"/g)].map((m) => m[1]);
    assert.equal(groups[0], 'live');
    const links = [...page.matchAll(/href="\/shows\/([^"]+)"/g)].map((m) => m[1]);
    assert.ok(links.length > 0);
    for (const id of new Set(links)) assert.match(read(`shows/${id}.html`), /"@type":"(Music|Social|Comedy)?Event"/, id);
    // The Righteous Brothers: only the doors time is known, and every place says so.
    const rb = '2026-12-31-hard-rock-the-righteous-brothers';
    assert.match(rowLines(page, rb)[0], /doors 7 PM/);
    const rbPage = read(`shows/${rb}.html`);
    assert.match(rbPage, /doors at 7 PM[\s\S]{0,80}Show time not announced/);
    assert.match(rbPage, /"startDate":"2026-12-31","doorTime":"2026-12-31T19:00:00-06:00"/);
    // No unconfirmed weekly night, and nothing the visitor's clock would hide.
    assert.ok(!page.includes('-thursday'));
    assert.ok(!page.slice(page.indexOf('<main')).includes('data-show-date="'));
  }

  // 4 AM.
  buildAt('2027-01-01T10:00:00Z');
  const after = read('new-years-eve.html');
  assert.deepEqual([tagHidden(after, 'before'), tagHidden(after, 'after')], [[true, true, true], [false]]);
  assert.match(after, /This night has passed/);
  assert.match(after, /href="\/shows\//);
  // (Show pages such as /shows/2026-12-31-fozzys-new-years-eve-dj-dez may still be there.)
  assert.ok(!/nye-link|href="\/new-years-eve"/.test(read('index.html')));
  assert.ok(!read('sitemap.xml').includes('new-years-eve</loc>'));
});
