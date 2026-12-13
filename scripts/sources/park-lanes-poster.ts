// Splitters (inside Park Lanes) never posts its bands on Facebook. Park Lanes
// links each month's band poster as a PDF from the "Band Listings" link on
// parklanesbowl.com. This checks that link and, when it points at a new file,
// saves the PDF under ~/815live-sources/venues/splitters/ and drops a PNG of
// it in ~/815live-sources/inbox/ so the next inbox run turns it into listings.
//
//   npm run poster:parklanes            check and fetch if new
//   npm run poster:parklanes -- --dry-run   report only, write nothing
//
// Polite: one homepage request a run (plus robots.txt), the PDF only when new.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fetchResponse } from '../ingest/lib/http.ts';

export const HOME_URL = 'https://parklanesbowl.com/';
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

/** The href of the "Band Listings" link, made absolute, or null. */
export function findBandListingsUrl(html: string, base = HOME_URL): string | null {
  const re = /<a\b[^>]*?href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  for (const m of html.matchAll(re)) {
    const label = m[2].replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
    if (/^band\s+listings?$/i.test(label)) return new URL(m[1], base).href;
  }
  return null;
}

/**
 * "YYYY-MM" for the month the poster covers: the month named in the file
 * name, with the year from the WordPress upload folder (/uploads/2026/12/),
 * rolled forward when the named month is earlier than the upload month
 * (a January poster uploaded in December). Falls back to the upload folder.
 */
export function posterMonth(url: string): string | null {
  const path = decodeURIComponent(new URL(url).pathname).toLowerCase();
  const up = path.match(/\/uploads\/(\d{4})\/(\d{2})\//);
  const named = MONTHS.findIndex((m) => path.split('/').pop()!.includes(m));
  if (!up) return null;
  let year = Number(up[1]);
  const upMonth = Number(up[2]);
  if (named < 0) return `${year}-${String(upMonth).padStart(2, '0')}`;
  if (named + 1 < upMonth - 1) year += 1;
  return `${year}-${String(named + 1).padStart(2, '0')}`;
}

interface State { url: string; sha256: string; fetched: string }

async function main() {
  const dry = process.argv.includes('--dry-run');
  const sources = join(homedir(), '815live-sources');
  const stateFile = join(sources, '.state', 'park-lanes-poster.json');
  const last: State | null = existsSync(stateFile) ? JSON.parse(readFileSync(stateFile, 'utf8')) : null;

  const page = await fetchResponse(HOME_URL);
  const url = findBandListingsUrl(page.text);
  if (!url) throw new Error('park-lanes-poster: no "Band Listings" link on parklanesbowl.com (page layout changed?)');
  if (last?.url === url) { console.log(`park-lanes-poster: no change (${url})`); return; }

  const month = posterMonth(url) ?? new Date().toISOString().slice(0, 7);
  console.log(`park-lanes-poster: new link for ${month}: ${url}`);
  if (dry) return;

  const pdf = await fetchResponse(url);
  const raw = pdf.raw!;
  if (new TextDecoder().decode(raw.slice(0, 5)) !== '%PDF-') throw new Error(`park-lanes-poster: ${url} is not a PDF (${pdf.contentType})`);
  const sha256 = createHash('sha256').update(raw).digest('hex');
  const save = (s: State) => { mkdirSync(join(sources, '.state'), { recursive: true }); writeFileSync(stateFile, JSON.stringify(s, null, 2) + '\n'); };
  const now = new Date().toISOString();
  if (last?.sha256 === sha256) { save({ url, sha256, fetched: now }); console.log('park-lanes-poster: same file under a new name, skipped'); return; }

  const base = `${month}_park-lanes-band-listings-${sha256.slice(0, 8)}`;
  const venueDir = join(sources, 'venues', 'splitters');
  const inbox = join(sources, 'inbox');
  mkdirSync(venueDir, { recursive: true });
  mkdirSync(inbox, { recursive: true });
  const pdfPath = join(venueDir, `${base}.pdf`);
  writeFileSync(pdfPath, raw);
  try {
    // Page 1 as a PNG: the inbox run reads images, and the poster is one page.
    execFileSync('pdftoppm', ['-png', '-r', '150', '-singlefile', '-f', '1', '-l', '1', pdfPath, join(inbox, base)]);
    console.log(`park-lanes-poster: saved ${pdfPath} and inbox/${base}.png`);
  } catch {
    writeFileSync(join(inbox, `${base}.pdf`), raw);
    console.log(`park-lanes-poster: pdftoppm unavailable, put the PDF in the inbox instead`);
  }
  save({ url, sha256, fetched: now });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(e.message ?? e); process.exit(1); });
}
