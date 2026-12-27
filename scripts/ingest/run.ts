// Runs ingestion adapters and updates /data in place.
// Usage: node scripts/ingest/run.ts [--full] [--dry-run] [adapter-id ...]
//   (adapters marked onlyWhenNamed, e.g. fozzys, run only when listed)
//   --full     refetch every source page, ignoring saved lastmod state
//   (adapters marked oncePerDay, e.g. rpl-nordlof, are skipped if already read today)
//   --dry-run  fetch and parse, print what would change, write nothing
// One failing adapter doesn't stop the others; the exit code is 1 if any failed.
// A source that answers 403 or sends a bot-check page only warns until it has gone a week without a clean read.
import { join } from 'node:path';
import * as fozzys from './adapters/fozzys.ts';
import * as hardRock from './adapters/hard-rock-rockford.ts';
import * as inscape from './adapters/inscape-collective.ts';
import * as mendelssohn from './adapters/mendelssohn-pac.ts';
import * as rplNordlof from './adapters/rpl-nordlof.ts';
import * as salt from './adapters/salt.ts';
import { isShortBlock } from './lib/http.ts';
import { formatQuiet, quietItem } from '../quiet.mjs';
import { DATA, newestOwned, readJson, reconcile, writeJson } from './lib/store.ts';
import { chicagoDate } from '../../src/lib/time.ts';

// fozzys runs only when named (the 9 AM timer run), not in the nightly CI ingest.
const ADAPTERS = [hardRock, mendelssohn, rplNordlof, inscape, salt, fozzys];

const args = process.argv.slice(2);
const full = args.includes('--full');
const dryRun = args.includes('--dry-run');
const only = args.filter((a) => !a.startsWith('--'));
const today = chicagoDate(new Date());
let failed = false;
// Date each adapter last ran clean; the site shows it as its listings' "last checked".
const checkedPath = join(DATA, 'ingest', 'checked.json');
const checked = readJson<Record<string, string>>(checkedPath, {});
// Newest event date each source has listed; npm run quiet warns from it.
const newestPath = join(DATA, 'ingest', 'newest.json');
const newest = readJson<Record<string, string>>(newestPath, {});

for (const adapter of ADAPTERS) {
  if (only.length ? !only.includes(adapter.id) : 'onlyWhenNamed' in adapter && adapter.onlyWhenNamed) continue;
  if ('oncePerDay' in adapter && adapter.oncePerDay && checked[adapter.id] === today) {
    console.log(`[${adapter.id}] already read today; not requested again`);
    continue;
  }
  const statePath = join(DATA, 'ingest', `${adapter.id}.json`);
  try {
    // Each adapter defines the shape of its own saved state.
    const result = await adapter.run(readJson<Record<string, any>>(statePath, {}), today, full);
    const changes = reconcile(adapter.id, result.refetched, result.alive, today, dryRun);
    if (!dryRun) writeJson(statePath, result.state);
    if (!result.log.some((l) => l.startsWith('WARN'))) checked[adapter.id] = today;
    // Unchanged pages aren't refetched, so what was known before still counts.
    const latest = [newest[adapter.id], result.newest, newestOwned(adapter.id)].filter((d) => d !== undefined).sort().at(-1);
    if (latest) newest[adapter.id] = latest;
    console.log(`[${adapter.id}]`);
    for (const line of result.log) console.log(`  ${line}`);
    console.log(
      `  ${dryRun ? 'would write' : 'wrote'} ${changes.written.length}, deleted ${changes.deleted.length}, new artists ${changes.artistsCreated.length}` +
        (changes.deleted.length ? `\n  deleted: ${changes.deleted.join(', ')}` : '') +
        (changes.artistsCreated.length ? `\n  new artists: ${changes.artistsCreated.join(', ')}` : ''),
    );
    if (latest) {
      const q = quietItem(adapter.id, latest, today);
      console.log(`${q.quiet ? '::warning::' : '  '}${formatQuiet([q])[0]}`);
    }
    if (dryRun) for (const line of changes.details) console.log(`    ${line}`);
    if (result.log.some((l) => l.startsWith('WARN'))) console.log(`::warning::${adapter.id} had pages it couldn't parse`);
  } catch (e) {
    if (isShortBlock(e, checked[adapter.id], today)) {
      console.log(`::warning::[${adapter.id}] blocked us, listings kept (last read ${checked[adapter.id]}): ${(e as Error).message}`);
      continue;
    }
    failed = true;
    console.log(`::error::[${adapter.id}] ${(e as Error).message}`);
  }
}

if (dryRun) console.log('(dry run: nothing written)');
else {
  writeJson(checkedPath, checked);
  writeJson(newestPath, newest);
}
process.exit(failed ? 1 : 0);
