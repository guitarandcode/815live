// Venues whose whole list has to be compared by hand every so often, because
// their site can't be automated. `npm run stale` only looks at shows we have,
// so it can't notice ones we never listed. Read-only.
//
//   npm run full-checks      (also part of npm run check)
//
// data/full-checks.json (the site doesn't read it), keyed by venue slug:
//   checked  Chicago date the venue's full list was last compared with ours
//   maxAge   warn once this many days have passed
//   where    the list to compare with
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chicagoDate, formatShortDay } from '../src/lib/time.ts';
import { DATA_DIR, DATE, daysBetween, loadData } from './lib/listings.mjs';

/** Every tracked venue with its age in days and whether it's due. */
export function findFullChecks({ dataDir = DATA_DIR, data = loadData(dataDir), today }) {
  const path = join(dataDir, 'full-checks.json');
  if (!existsSync(path)) return [];
  return Object.entries(JSON.parse(readFileSync(path, 'utf8'))).map(([id, c]) => {
    if (!data.venues[id]) throw new Error(`${path}: unknown venue ${id}`);
    if (!DATE.test(c.checked ?? '') || Number.isNaN(Date.parse(c.checked))) throw new Error(`${path}: ${id} has a bad checked date: ${c.checked}`);
    if (!Number.isInteger(c.maxAge) || c.maxAge < 1) throw new Error(`${path}: ${id} has a bad maxAge: ${c.maxAge}`);
    const age = daysBetween(c.checked, today);
    return { id, name: data.venues[id].name, ...c, age, due: age >= c.maxAge };
  });
}

export function formatFullChecks(items) {
  if (!items.length) return ['No venues tracked'];
  return items.map((c) => {
    const last = `last full-list check ${formatShortDay(c.checked)} (${c.age} day${c.age === 1 ? '' : 's'} ago)`;
    return c.due
      ? `- WARNING: ${c.name} | ${last}, due every ${c.maxAge} days | compare ${c.where}, then set ${c.id} in data/full-checks.json`
      : `- OK: ${c.name} | ${last}`;
  });
}

if (import.meta.main) {
  for (const line of formatFullChecks(findFullChecks({ today: chicagoDate() }))) console.log(line);
}
