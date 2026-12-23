// Moves past post files out of social/ into social/archive/YYYY-MM/.
//
//   node scripts/social/archive.mjs                    # today = Chicago date
//   node scripts/social/archive.mjs --today 2026-11-04 --dir /some/social
//
// What moves:
// - Top-level files named tonight-YYYY-MM-DD* (png, txt, mp4, -1.png, -fb.txt,
//   -reel.txt, coming-up variants, ...) dated before today.
// - nye/nye-YYYY-*: from January 2 of the next year, into archive/YYYY-12/.
// - features/815live-feature-ACT.jpg, -fb.txt, -instagram.txt and .json, together,
//   once the show date in the .json (written by feature.mjs) is before today.
//   No .json, or no usable date in it: left alone and reported. If any of them
//   is already in the month folder, none of them moves.
// Today's and future-dated files, brand images and anything else stay put.
// Safe to rerun: a file whose name already exists in its month folder is
// skipped and reported, never overwritten. Nothing is ever deleted.
// Run by the 9 AM job (~/.local/bin/815live-inbox.sh) before social:tonight.
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync } from 'node:fs';
import { join } from 'node:path';

const NAME = /^tonight-(\d{4})-(\d{2})-(\d{2})\b/;
const NYE_NAME = /^nye-(\d{4})-/;
const FEATURE_NAME = /^(815live-feature-.+?)(?:-fb\.txt|-instagram\.txt|\.jpg|\.json)$/;
const FEATURE_PARTS = ['.jpg', '-fb.txt', '-instagram.txt', '.json'];

const filesIn = (dir) =>
  existsSync(dir) ? readdirSync(dir).sort().filter((name) => statSync(join(dir, name)).isFile()) : [];

/** The show date feature.mjs saved, or null if there's none to trust. */
function featureDate(jsonPath) {
  try {
    const { date } = JSON.parse(readFileSync(jsonPath, 'utf8'));
    return new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date ? date : null;
  } catch {
    return null;
  }
}

export const chicagoToday = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(new Date());

/** Returns { moved: [[from, to]], skipped: [name], undated: [name] } (paths relative to dir). */
export function archiveSocial(dir, today) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) throw new Error(`Bad today: ${today}`);
  const moved = [];
  const skipped = [];
  const undated = [];
  /** Moves dir/sub/<names> to the month folder, all or (if one is already there) none. */
  const move = (sub, names, month) => {
    const destDir = join(dir, 'archive', month);
    if (names.some((name) => existsSync(join(destDir, name)))) {
      skipped.push(...names.map((name) => join(sub, name)));
      return;
    }
    mkdirSync(destDir, { recursive: true });
    for (const name of names) {
      renameSync(join(dir, sub, name), join(destDir, name));
      moved.push([join(sub, name), join('archive', month, name)]);
    }
  };

  for (const name of filesIn(dir)) {
    const m = NAME.exec(name);
    if (m && `${m[1]}-${m[2]}-${m[3]}` < today) move('', [name], `${m[1]}-${m[2]}`);
  }

  for (const name of filesIn(join(dir, 'nye'))) {
    const year = NYE_NAME.exec(name)?.[1];
    if (year && today >= `${Number(year) + 1}-01-02`) move('nye', [name], `${year}-12`);
  }

  const features = filesIn(join(dir, 'features'));
  for (const base of new Set(features.flatMap((name) => FEATURE_NAME.exec(name)?.[1] ?? []))) {
    const names = FEATURE_PARTS.map((part) => base + part).filter((name) => features.includes(name));
    const date = featureDate(join(dir, 'features', `${base}.json`));
    if (!date) undated.push(join('features', base));
    else if (date < today) move('features', names, date.slice(0, 7));
  }
  return { moved, skipped, undated };
}

if (import.meta.filename === process.argv[1]) {
  const arg = (flag) => {
    const i = process.argv.indexOf(flag);
    return i > -1 ? process.argv[i + 1] : undefined;
  };
  const dir = arg('--dir') ?? join(import.meta.dirname, '../../social');
  const today = arg('--today') ?? chicagoToday();
  const { moved, skipped, undated } = archiveSocial(dir, today);
  for (const [, to] of moved) console.log(`archived ${to}`);
  for (const name of skipped) console.log(`skipped ${name} (already in archive; left in social/)`);
  for (const name of undated) console.log(`left ${name}* (no show date in its .json)`);
  console.log(`social:archive: ${moved.length} moved, ${skipped.length} skipped (before ${today})`);
}
