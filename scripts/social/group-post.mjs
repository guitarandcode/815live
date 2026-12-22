// Text helpers shared by the post texts (post-text.mjs), the feed image and
// the New Year's Eve posts (nye-text.mjs). They were written for the Facebook
// group post (tonight-DATE-rockford-group.txt, 2026-12-08), which the daily
// script no longer writes (user, 2026-12-22).

const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}️‍⃣]/gu;
export const clean = (s) => String(s).replace(EMOJI, '').replace(/\s*[—–]\s*/g, ', ').replace(/\s+/g, ' ').trim();

const parts = (t) => {
  const hr = Number(t.slice(0, 2));
  const m = t.slice(3, 5);
  return { n: m === '00' ? `${hr % 12 || 12}` : `${hr % 12 || 12}:${m}`, ampm: hr >= 12 ? 'PM' : 'AM' };
};

// "6 PM"; merged slots "6:30 and 9 PM", or "11:30 PM and 12:30 AM" across midnight.
export function groupTime(times) {
  const p = times.map(parts);
  const same = p.every((x) => x.ampm === p[0].ampm);
  const words = p.map((x, i) => (same && i < p.length - 1 ? x.n : `${x.n} ${x.ampm}`));
  return words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0];
}

// "Beloit, WI" out of state, "Rockford" in Illinois.
export const townOf = (v) => (v.state && v.state !== 'IL' ? `${v.city}, ${v.state}` : v.city);
