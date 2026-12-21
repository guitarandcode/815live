// Timing of the daily Reel, kept pure so it can be tested (user's Dec 20, 2026
// reel): everything but the acts shows from the first frame, the acts rise and
// fade in one at a time, all are in by 3 s, and the picture holds to the end.
export const FPS = 30;
export const SECONDS = 15;
export const FRAMES = FPS * SECONDS;
const FIRST = 0.3; // when the first act starts
const EVERY = 0.55; // seconds from one act to the next
const TAKES = 0.4; // seconds an act takes
const RISE = 24; // px an act comes up by
const RULE_TAKES = 0.15; // the line under an act, once it's in

const clamp = (x) => Math.round(Math.min(1, Math.max(0, x)) * 1e9) / 1e9;

/** Act `i` (from 0) at frame `n`: its opacity, how far below its place it is, and the opacity of the line under it. */
export function actAt(i, n) {
  const t = n / FPS - (FIRST + EVERY * i);
  const p = 1 - (1 - clamp(t / TAKES)) ** 3;
  return { opacity: p, dy: RISE * (1 - p), rule: clamp((t - TAKES + RULE_TAKES) / RULE_TAKES) };
}

/** The first frame with all `count` acts in place; every later frame is the finished picture. */
export const settledAt = (count) => Math.ceil((FIRST + EVERY * (count - 1) + TAKES) * FPS - 1e-9);
