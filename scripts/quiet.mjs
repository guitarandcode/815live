// Ingested sources that have gone quiet: read without errors, but nothing they
// list is dated today or later. Either they stopped posting or the reader is
// missing their newer events (Fozzy's, Dec 2026: the sitemap froze, every run
// said "no changes"). Read-only.
//
//   npm run quiet      (also part of npm run check and the 9 AM notification)
//
// Reads data/ingest/newest.json, written by scripts/ingest/run.ts: the newest
// event date each source has ever listed.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chicagoDate, formatShortDay } from '../src/lib/time.ts';
import { DATA_DIR, daysBetween } from './lib/listings.mjs';

/**
 * Days past its newest event before a source counts as quiet. 0 = as soon as
 * nothing is coming up. Sources that are normally sparse or late get longer.
 * @type {Record<string, number>}
 */
const GRACE = { salt: 45, 'inscape-collective': 60, 'rpl-nordlof': 30 };

/** @param {string} id @param {string} newest @param {string} today */
export function quietItem(id, newest, today) {
  const age = daysBetween(newest, today);
  return { id, newest, age, quiet: age > (GRACE[id] ?? 0) };
}

/** @param {string} id @param {string} newest @param {string} today */
export const isQuiet = (id, newest, today) => quietItem(id, newest, today).quiet;

/** @param {{ dataDir?: string, today: string }} opts */
export function findQuiet({ dataDir = DATA_DIR, today }) {
  const path = join(dataDir, 'ingest', 'newest.json');
  if (!existsSync(path)) return [];
  return Object.entries(JSON.parse(readFileSync(path, 'utf8'))).map(([id, newest]) => quietItem(id, newest, today));
}

/** @param {ReturnType<typeof quietItem>[]} items */
export function formatQuiet(items) {
  if (!items.length) return ['No sources tracked yet'];
  return items.map((s) =>
    s.quiet
      ? `- WARNING: ${s.id} | nothing listed after ${formatShortDay(s.newest)} (${s.age} day${s.age === 1 ? '' : 's'} ago) | check whether they stopped posting or the reader broke`
      : `- OK: ${s.id} | newest event ${formatShortDay(s.newest)}`,
  );
}

if (import.meta.main) {
  for (const line of formatQuiet(findQuiet({ today: chicagoDate() }))) console.log(line);
}
