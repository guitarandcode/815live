// Report of every venue's Facebook Page: what's verified, what's missing.
//   npm run social:handles
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fbPage, handleStatus } from './venue-tags.mjs';

const dir = join(import.meta.dirname, '../../data/venues');
const venues = readdirSync(dir)
  .filter((f) => f.endsWith('.json'))
  .map((f) => [f.slice(0, -5), JSON.parse(readFileSync(join(dir, f), 'utf8'))]);

const todo = venues.map(([slug, v]) => handleStatus(slug, v)).filter(Boolean);
const ok = venues.filter(([, v]) => fbPage(v)).length;
console.log(`${venues.length} venues: ${ok} with a verified Facebook Page, ${todo.length} to fill in or check.`);
for (const t of todo) console.log(`  - ${t}`);
