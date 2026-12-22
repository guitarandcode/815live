// The New Year's Eve guide: date logic (src/lib/nye.ts), the post texts
// (scripts/social/nye-text.mjs) and reruns of scripts/social/nye.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { groupNight } from '../src/lib/night.ts';
import { NYE, NYE_GROUPS, chicagoNight, nyePassed, onNye } from '../src/lib/nye.ts';
import { nightOf } from '../src/lib/shows.ts';
import { mergeSlots } from '../scripts/social/lineup.mjs';
import { imageRow, nyeTexts, onlyNye, openerFor, priceText } from '../scripts/social/nye-text.mjs';

test('the night passes at 4 AM Chicago on January 1, whatever the host time zone', () => {
  assert.equal(nyePassed(new Date('2026-12-31T23:00:00Z')), false); // 5 PM on the 31st
  assert.equal(nyePassed(new Date('2027-01-01T06:30:00Z')), false); // 12:30 AM
  assert.equal(nyePassed(new Date('2027-01-01T09:59:00Z')), false); // 3:59 AM
  assert.equal(nyePassed(new Date('2027-01-01T10:00:00Z')), true); // 4 AM
  assert.equal(chicagoNight(new Date('2027-01-01T05:30:00Z')), '2026-12-31'); // 11:30 PM
});

test('onNye: that night to 4 AM, never an unconfirmed weekly night', () => {
  const show = (date: string, startTime: string, more = {}) => ({ date, startTime, ...more });
  const keep = [show(NYE, '14:00'), show(NYE, '23:30'), show('2027-01-01', '00:30')];
  const drop = [
    show('2026-12-30', '20:00'),
    show(NYE, '01:00'), // the night of the 30th
    show('2027-01-01', '19:00'),
    show(NYE, '21:00', { recurring: 'somewhere-karaoke-thursday' }),
  ];
  assert.deepEqual(onNye([...drop, ...keep]), keep);
});

test('groups: live music, DJs, comedy, karaoke, other; every category has one', () => {
  const cats = ['trivia', 'karaoke', 'comedy', 'dj', 'live-music', 'bingo', 'open-mic', 'other'] as const;
  const shows = cats.map((category) => ({
    id: category, date: NYE, startTime: '20:00', category, title: category, artists: [],
    venue: { id: category, data: { name: category } },
  }));
  const groups = groupNight(shows as any, NYE_GROUPS);
  assert.deepEqual(groups.map((g) => g.id), ['live', 'dj', 'comedy', 'karaoke', 'other']);
  assert.equal(groups.flatMap((g) => g.times.flatMap((t) => t.rows)).length, cats.length);
});

// ---------- texts ----------
const venues: Record<string, any> = {
  nest: { name: "Benny's @ Nest", address: '1 Main St', city: 'Machesney Park', state: 'IL' },
  hall: { name: 'The Hall', address: '2 State St', city: 'Rockford', state: 'IL' },
  cup: { name: "The Cup (Joe's Place)", address: '3 Madison Rd', city: 'Beloit', state: 'WI' },
};
const row = (venue: string, act: string, startTime: string, more = {}) => ({
  venue, act, startTime, date: NYE, category: 'live-music', artists: [act], venueName: venues[venue].name,
  city: venues[venue].city, town: venues[venue].city === 'Rockford' ? null : venues[venue].city, ...more,
});
const sections = [
  { label: 'Live music', rows: mergeSlots([
    row('hall', 'Night Owls', '18:30', { cover: 10 }),
    row('hall', 'Night Owls', '21:00', { cover: 10 }),
    row('nest', 'The Band — Live', '20:00'),
    row('hall', 'Big Act', '19:00', { startIsDoors: true }),
  ], nightOf) },
  { label: 'Karaoke', rows: [
    row('cup', "New Year's Eve Karaoke", '19:00', { category: 'karaoke', artists: [], title: "New Year's Eve Karaoke", cover: null }),
  ] },
];
const texts = nyeTexts(sections, venues, '2026-12-26') as Record<string, string>;

test('three texts, each with the page link and every listing', () => {
  assert.deepEqual(Object.keys(texts), ['fb', 'instagram', 'groups']);
  for (const [name, text] of Object.entries(texts)) {
    assert.match(text, /815live\.com\/new-years-eve/, name);
    for (const act of ['Night Owls', 'The Band', 'Karaoke at']) assert.ok(text.includes(act), `${name}: ${act}`);
  }
});

test('"at" between act and venue, no em-dash, no "no live music listed", no notes', () => {
  for (const [name, text] of Object.entries(texts)) {
    assert.doesNotMatch(text, /[—–]/, name);
    assert.doesNotMatch(text, /no live music/i, name);
    assert.doesNotMatch(text, /undefined|null|NaN|TODO|NOTE|\[|\]/, name);
    for (const line of text.split('\n').filter((l) => /Night Owls|The Band|Karaoke at/.test(l))) assert.match(line, / at /, name);
  }
  // "Benny's @ Nest" is the venue's own name; the word before it is still "at".
  assert.ok(texts.groups.includes("The Band, Live at Benny's @ Nest, 1 Main St, Machesney Park: 8 PM"));
  assert.doesNotMatch(texts.groups, /#|•/);
});

test('an act playing twice at a venue is one line with both times', () => {
  for (const [name, text] of Object.entries(texts)) {
    const lines = text.split('\n').filter((l) => l.includes('Night Owls'));
    assert.equal(lines.length, 1, name);
    assert.match(lines[0], /6:30 and 9 PM, \$10/, name);
  }
});

test('covers: shown only when known; plain karaoke nights lead with the venue on the images', () => {
  assert.deepEqual([undefined, null, 0, 10, 12.5].map((c) => priceText(c)), [undefined, 'free', 'free', '$10', '$12.50']);
  assert.ok(texts.fb.split('\n').find((l) => l.includes('The Band'))!.endsWith('8 PM'));
  assert.ok(texts.fb.includes("Karaoke at The Cup (Joe's Place), Beloit, 7 PM, free"));
  assert.ok(onlyNye('NYE Bash') && onlyNye("New Year's Eve Karaoke"));
  assert.ok(!onlyNye('Black Light Disco NYE'));
  assert.equal(imageRow(sections[1].rows[0] as any).act, "The Cup (Joe's Place)");
});

test('a time that is only doors says so in every text', () => {
  for (const [name, text] of Object.entries(texts)) assert.match(text.split('\n').find((l) => l.includes('Big Act'))!, /[:,] doors 7 PM$/, name);
});

test('a different opening line for Dec 22, 26, 29 and 31', () => {
  const [first, a, b, c] = ['2026-12-22', '2026-12-26', '2026-12-29', '2026-12-31'].map(openerFor);
  assert.equal(new Set([first, a, b, c]).size, 4);
  assert.equal(openerFor('2026-12-25'), first);
  assert.match(first, /guide is here/);
  assert.doesNotMatch(first, /tonight/);
  assert.equal(openerFor('2026-12-28'), a);
  assert.equal(openerFor('2026-12-30'), b);
  assert.match(c, /tonight/);
  assert.doesNotMatch(a + b, /tonight/);
});

test('social:nye reruns cleanly: stale pages go, other files stay, nothing after the night', () => {
  const out = mkdtempSync(join(tmpdir(), 'nye-'));
  try {
    const run = (date: string) =>
      execFileSync('node', ['scripts/social/nye.mjs', '--date', date, '--out', out], { encoding: 'utf8' });
    writeFileSync(join(out, 'nye-2026-99.png'), 'stale');
    writeFileSync(join(out, 'tonight-2026-12-30.png'), 'keep');
    run('2026-12-26');
    const files = readdirSync(out);
    assert.ok(!files.includes('nye-2026-99.png'));
    for (const f of ['tonight-2026-12-30.png', 'nye-2026-1.png', 'nye-2026-story-1.png', 'nye-2026-fb.txt', 'nye-2026-instagram.txt', 'nye-2026-groups.txt']) assert.ok(files.includes(f), f);
    const first = readFileSync(join(out, 'nye-2026-fb.txt'), 'utf8');
    run('2026-12-29');
    const second = readFileSync(join(out, 'nye-2026-fb.txt'), 'utf8');
    assert.deepEqual(readdirSync(out), files);
    assert.notEqual(second.split('\n')[0], first.split('\n')[0]);
    assert.deepEqual(second.split('\n').slice(1), first.split('\n').slice(1));
    assert.ok(readFileSync(join(out, 'nye-2026-instagram.txt'), 'utf8').length <= 2200);
    assert.match(run('2027-01-01'), /has passed/);
    assert.equal(readFileSync(join(out, 'nye-2026-fb.txt'), 'utf8'), second);
  } finally {
    rmSync(out, { recursive: true });
  }
});
