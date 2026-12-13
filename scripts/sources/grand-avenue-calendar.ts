// Grand Avenue Pub (Beloit) posts its monthly events calendar as an image on
// the homepage of grandavenuebeloit.com (a "Website Builder" site; no feed).
// This checks that image and, when it changes, saves it under
// ~/815live-sources/venues/grand-avenue-pub/ and copies it into the inbox,
// where the inbox run reads it like any flyer.
//
//   npm run calendar:grandave              check and fetch if new
//   npm run calendar:grandave -- --dry-run report only, write nothing
//   npm run calendar:grandave -- --seed    remember the current image without
//                                          sending it to the inbox (it's done)
//
// The calendar sits in picture widget CALENDAR_WIDGET (as of 2026-12-13).
// If that widget disappears, every homepage image not seen before goes to the
// inbox instead (the inbox run sets non-shows aside), with a warning.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fetchResponse } from '../ingest/lib/http.ts';

export const HOME_URL = 'https://www.grandavenuebeloit.com/';
export const CALENDAR_WIDGET = 'a19c02a43eaa00989dbfc44bdf9a593b';

const clean = (src: string, base: string) => { const u = new URL(src, base); u.search = ''; return u.href; };

/** Every full-size gallery image on the page (crop thumbnails skipped), without the ?ts cache-buster. */
export function galleryImages(html: string, base = HOME_URL): string[] {
  const out = new Set<string>();
  for (const m of html.matchAll(/<img\b[^>]*\bsrc\s*=\s*["']([^"']*gallery_gen\/[^"']+)["']/gi))
    if (!/_crop\./i.test(m[1])) out.add(clean(m[1], base));
  return [...out];
}

/** The image inside the calendar widget, or null when the widget is gone. */
export function calendarImage(html: string, base = HOME_URL): string | null {
  const i = html.indexOf(`id="${CALENDAR_WIDGET}"`);
  if (i < 0) return null;
  const m = html.slice(i, i + 2000).match(/<img\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/i);
  return m ? clean(m[1], base) : null;
}

interface State { calendar?: { url: string; sha256: string }; seen: string[]; checked: string }

async function main() {
  const dry = process.argv.includes('--dry-run');
  const seed = process.argv.includes('--seed');
  const sources = join(homedir(), '815live-sources');
  const stateFile = join(sources, '.state', 'grand-avenue-calendar.json');
  const last: State = existsSync(stateFile) ? JSON.parse(readFileSync(stateFile, 'utf8')) : { seen: [], checked: '' };
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });

  const page = await fetchResponse(HOME_URL);
  const all = galleryImages(page.text);
  if (!all.length) throw new Error('grand-avenue-calendar: no gallery images on the homepage (site changed?)');
  const cal = calendarImage(page.text);
  const next: State = { calendar: last.calendar, seen: [...new Set([...last.seen, ...all])], checked: today };

  let candidates: string[];
  if (cal) candidates = cal === last.calendar?.url ? [] : [cal];
  else {
    console.log(`WARN grand-avenue-calendar: calendar widget ${CALENDAR_WIDGET} not found; sending every new homepage image`);
    candidates = all.filter((u) => !last.seen.includes(u));
  }
  if (!candidates.length) { console.log(`grand-avenue-calendar: no change (${cal})`); if (!dry) save(stateFile, next); return; }
  for (const u of candidates) console.log(`grand-avenue-calendar: new image ${u}`);
  if (dry) return;

  const venueDir = join(sources, 'venues', 'grand-avenue-pub');
  const inbox = join(sources, 'inbox');
  mkdirSync(venueDir, { recursive: true });
  mkdirSync(inbox, { recursive: true });
  for (const u of candidates) {
    const img = await fetchResponse(u);
    const raw = img.raw!;
    if (!/^image\//.test(img.contentType)) throw new Error(`grand-avenue-calendar: ${u} is not an image (${img.contentType})`);
    const sha256 = createHash('sha256').update(raw).digest('hex');
    if (u === cal) next.calendar = { url: u, sha256 };
    if (u === cal && last.calendar?.sha256 === sha256) { console.log('grand-avenue-calendar: same picture under a new name, skipped'); continue; }
    const ext = u.match(/\.(jpe?g|png|webp)$/i)?.[1] ?? 'jpg';
    const name = `${today}_grand-avenue-pub-${u === cal ? 'calendar' : 'homepage-image'}-${sha256.slice(0, 8)}.${ext}`;
    writeFileSync(join(venueDir, name), raw);
    if (seed) { console.log(`grand-avenue-calendar: seeded with ${name} (not sent to the inbox)`); continue; }
    writeFileSync(join(inbox, name), raw);
    console.log(`grand-avenue-calendar: saved venues/grand-avenue-pub/${name} and inbox/${name}`);
  }
  save(stateFile, next);
}

function save(path: string, s: State) {
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, JSON.stringify(s, null, 2) + '\n');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(e.message ?? e); process.exit(1); });
}
