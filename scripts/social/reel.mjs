// The daily Reel: the Story's picture as a 15 s 1080x1920 video, plus a short
// caption (user's Dec 20, 2026 reel). Always one, with the poster's 5 acts. The
// headline, date, yellow bar and skyline are there from the first frame; the acts
// come in one at a time, all by 3 s, then it holds: no zoom, no fade out. The last
// frame is the Story image. Needs ffmpeg (with libx264) on PATH.
//
//   node scripts/social/reel.mjs                 # today (Chicago)
//   node scripts/social/reel.mjs --date 2026-10-31
//   node scripts/social/reel.mjs --date 2026-10-31 --out /some/dir   # samples
//
// Reads social/reel-frames/YYYY-MM-DD.json and tonight-YYYY-MM-DD-story.png from
// `npm run social:tonight`. Writes social/tonight-YYYY-MM-DD.mp4 and
// social/tonight-YYYY-MM-DD-reel.txt. Nothing listed means no reel, and exit 0.
//
// Audio (outside the repo, because the repo is public; see docs/decisions.md):
// ~/815live-sources/audio/reel.m4a is copied as-is (already cut to 15 s, faded
// and loudness-normalized). A missing file means a silent video. Music is never
// fetched from anywhere.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { chicagoDate } from '../../src/lib/time.ts';
import { buildNow } from '../../src/lib/shows.ts';
import { TALL } from './feed-image.mjs';
import { FPS, FRAMES, SECONDS, settledAt } from './reel-timing.mjs';
import { reelFrames } from './reel-frames.mjs';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : undefined;
};
const OUT = arg('--out') ?? join(import.meta.dirname, '../../social');
const date = arg('--date') ?? chicagoDate(buildNow());
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`Bad --date: ${date}`);

const spec = join(OUT, 'reel-frames', `${date}.json`);
if (!existsSync(spec)) {
  console.log(`no graphic for ${date} (nothing listed?); no reel`);
  process.exit(0);
}
const { caption, poster } = JSON.parse(readFileSync(spec, 'utf8'));
const story = readFileSync(join(OUT, `tonight-${date}-story.png`));

const ff = spawnSync('ffmpeg', ['-hide_banner', '-encoders'], { encoding: 'utf8' });
if (ff.error) throw new Error('ffmpeg not found; install it (sudo apt install ffmpeg)');
if (!/libx264/.test(ff.stdout)) throw new Error('ffmpeg has no libx264 encoder');

const AUDIO = join(homedir(), '815live-sources/audio/reel.m4a');
const audio = existsSync(AUDIO) ? AUDIO : null;
const mp4 = join(OUT, `tonight-${date}.mp4`);
const enc = spawn('ffmpeg', [
  '-hide_banner', '-loglevel', 'error', '-y',
  '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${TALL.W}x${TALL.H}`, '-r', String(FPS), '-i', '-',
  ...(audio ? ['-t', String(SECONDS), '-i', audio] : []),
  '-map', '0:v', ...(audio ? ['-map', '1:a', '-c:a', 'copy'] : []),
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS),
  '-t', String(SECONDS), '-movflags', '+faststart',
  mp4,
], { stdio: ['pipe', 'inherit', 'inherit'] });
const done = new Promise((resolve) => enc.on('close', resolve));
const frameAt = await reelFrames(poster, story);
for (let n = 0; n < FRAMES; n++) if (!enc.stdin.write(await frameAt(n))) await new Promise((r) => enc.stdin.once('drain', r));
enc.stdin.end();
const status = await done;
if (status !== 0) throw new Error(`ffmpeg exited ${status}`);
console.log(`wrote ${mp4} (${SECONDS} s, all ${poster.acts.length} acts in by ${(settledAt(poster.acts.length) / FPS).toFixed(2)} s)${audio ? ` (audio: ${audio})` : ' (silent)'}`);

// ---------- caption ----------
const reelTxt = join(OUT, `tonight-${date}-reel.txt`);
writeFileSync(reelTxt, [caption, 'Times, covers and the full calendar: 815live.com', 'Got a show? shows@815live.com', '', '#Rockford #RockfordIL #LiveMusic #815', ''].join('\n'));
console.log(`wrote ${reelTxt}`);
