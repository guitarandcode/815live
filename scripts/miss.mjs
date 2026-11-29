// The miss log, data/misses.csv: one row per listing we got wrong or missed,
// to see which checks would have caught them.
//
//   npm run miss            # add a row through a few prompts
//   npm run miss-report     # counts by type, by how_found, by should_have_caught_via
//
// Columns: date_found, show_date, venue, act, type, how_found,
// should_have_caught_via. type is one of TYPES below.
//
// data/ must be committed before the 9 AM / 5 PM inbox runs or they skip
// (CLAUDE.md, "Unattended runs"), so after adding a row this offers to
// commit data/misses.csv on its own (nothing else). It never pushes; the
// next inbox run's push carries the commit.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createInterface } from 'node:readline';
import { chicagoDate } from '../src/lib/time.ts';
import { venueMatcher, loadAliases } from './kevin.mjs';
import { DATA_DIR, DATE, ROOT, loadData } from './lib/listings.mjs';

export const COLUMNS = ['date_found', 'show_date', 'venue', 'act', 'type', 'how_found', 'should_have_caught_via'];
export const TYPES = ['cancellation', 'missed show', 'wrong time', 'unknown venue'];
export const MISSES = join(DATA_DIR, 'misses.csv');

const cell = (v) => {
  const s = String(v ?? '');
  return /[",\r\n]/.test(s) || s !== s.trim() ? `"${s.replace(/"/g, '""')}"` : s;
};
/** One CSV line (no newline) from a row object, in COLUMNS order. */
export const csvRow = (row) => COLUMNS.map((c) => cell(row[c])).join(',');

/** Parses CSV text (quoted fields, doubled quotes, CRLF) into row objects keyed by the header. */
export function parseCsv(text) {
  const records = [];
  let field = '';
  let rec = [];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') field += text[++i];
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      rec.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      rec.push(field);
      records.push(rec);
      rec = [];
      field = '';
    } else field += ch;
  }
  if (field || rec.length) records.push([...rec, field]);
  const [header = [], ...rows] = records.filter((r) => r.some((f) => f !== ''));
  return rows.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ''])));
}

/** Counts of each column's values, most common first: { type: [[value, n], ...], ... }. */
export function summarize(rows, columns = ['type', 'how_found', 'should_have_caught_via']) {
  return Object.fromEntries(
    columns.map((c) => {
      const counts = new Map();
      for (const r of rows) {
        const v = r[c]?.trim() || '(blank)';
        counts.set(v, (counts.get(v) ?? 0) + 1);
      }
      return [c, [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))];
    }),
  );
}

export function formatSummary(rows) {
  if (!rows.length) return ['No misses logged yet (data/misses.csv). Add one with npm run miss.'];
  const dates = rows.map((r) => r.date_found).filter(Boolean).sort();
  const lines = [`${rows.length} miss${rows.length === 1 ? '' : 'es'} logged${dates.length ? `, ${dates[0]} to ${dates.at(-1)}` : ''}.`];
  const titles = { type: 'By type', how_found: 'By how found', should_have_caught_via: 'By should have caught via' };
  for (const [col, counts] of Object.entries(summarize(rows))) {
    lines.push('', `${titles[col]}:`);
    for (const [v, n] of counts) lines.push(`  ${String(n).padStart(3)}  ${v}`);
  }
  return lines;
}

export const readMisses = (file = MISSES) => (existsSync(file) ? parseCsv(readFileSync(file, 'utf8')) : []);

/** Appends a row, creating the file with its header if needed. */
export function appendMiss(row, file = MISSES) {
  if (!existsSync(file)) writeFileSync(file, `${COLUMNS.join(',')}\n`);
  const text = readFileSync(file, 'utf8');
  appendFileSync(file, `${text && !text.endsWith('\n') ? '\n' : ''}${csvRow(row)}\n`);
}

// ---------- prompts ----------

async function prompt() {
  // A line iterator rather than rl.question(), which drops lines piped in
  // before each question is asked.
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
  const input = rl[Symbol.asyncIterator]();
  const ask = async (q, { def, check, hint } = {}) => {
    for (;;) {
      process.stdout.write(`${q}${hint ? ` ${hint}` : ''}${def ? ` [${def}]` : ''}: `);
      const next = await input.next();
      if (next.done) throw new Error('input ended before the row was complete; nothing saved');
      if (!process.stdin.isTTY) process.stdout.write(`${next.value}\n`);
      const a = next.value.trim() || def || '';
      const problem = check?.(a);
      if (!problem) return a;
      console.log(`  ${problem}`);
    }
  };
  const isDate = (a) => (DATE.test(a) ? null : 'Use YYYY-MM-DD.');
  const past = readMisses();
  const seen = (col) => [...new Set(past.map((r) => r[col]).filter(Boolean))];
  const suggest = (col, extra = []) => {
    const vals = [...new Set([...seen(col), ...extra])];
    return vals.length ? `(e.g. ${vals.slice(0, 5).join(' / ')})` : '';
  };

  try {
    const row = {};
    row.date_found = await ask('Date found', { def: chicagoDate(), check: isDate });
    row.show_date = await ask('Show date', { check: isDate });
    const venue = await ask('Venue', { check: (a) => (a ? null : 'Required.') });
    const data = loadData();
    const m = venueMatcher(data.venues, loadAliases())(venue);
    if (m?.id) {
      const name = data.venues[m.id].name;
      const use = await ask(`  Matches our venue "${name}". Use that name?`, { def: 'y' });
      row.venue = /^y/i.test(use) ? name : venue;
    } else {
      row.venue = venue;
      console.log('  (Not one of our venues.)');
    }
    row.act = await ask('Act');
    console.log(TYPES.map((t, i) => `  ${i + 1}. ${t}`).join('\n'));
    const t = await ask('Type', { hint: `(1-${TYPES.length})`, check: (a) => (TYPES[Number(a) - 1] ? null : `Pick 1-${TYPES.length}.`) });
    row.type = TYPES[Number(t) - 1];
    row.how_found = await ask('How found', { hint: suggest('how_found', ['Kevin post', 'band Facebook', 'venue post', 'customer']) });
    row.should_have_caught_via = await ask('Should have caught via', { hint: suggest('should_have_caught_via', ['npm run stale', 'npm run kevin', 'band page']) });

    console.log(`\n${csvRow(row)}`);
    if (!/^y/i.test(await ask('Append this row?', { def: 'y' }))) return console.log('Not saved.');
    appendMiss(row);
    console.log(`Saved to ${MISSES}.`);

    const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
    let branch = '';
    try {
      branch = git('symbolic-ref', '--short', '-q', 'HEAD');
    } catch {}
    if (MISSES !== join(ROOT, 'data', 'misses.csv')) return; // SITE_DATA points elsewhere
    if (branch !== 'main') {
      console.log(`On branch ${branch || '(none)'}: not committing. Commit data/misses.csv before the next inbox run.`);
      return;
    }
    const ok = await ask('Commit data/misses.csv now so the 9 AM / 5 PM inbox runs aren\'t skipped?', { def: 'y' });
    if (/^y/i.test(ok)) {
      git('commit', '-q', '-m', `Miss log: ${row.type}, ${row.venue} ${row.show_date}`, '--', 'data/misses.csv');
      console.log('Committed (not pushed; the next inbox run pushes it).');
    } else {
      console.log('Not committed. The inbox runs skip while data/ has uncommitted changes.');
    }
  } finally {
    rl.close();
  }
}

if (import.meta.main) {
  if (process.argv.includes('--report')) {
    for (const line of formatSummary(readMisses())) console.log(line);
  } else {
    try {
      await prompt();
    } catch (err) {
      console.error(`\nmiss: ${err.message}`);
      process.exit(1);
    }
  }
}
