// The post for the Facebook group "What's Happening in Rockford IL?"
// (tonight-DATE-rockford-group.txt; user request, 2026-12-08). The user posts
// it from their own profile, not the 815live Page. The group declines posts
// unless every event's location is typed in the text (the image doesn't
// count), so every line carries the venue, its street address and the town:
//
//   Live music around Rockford this week:
//
//   Wed 12/9, 6 PM: Lily Wendy at Abreo, 515 E State St, Rockford
//
//   Full list: 815live.com
//
// Rules: the town on every line, Rockford too; out-of-state towns get their
// state ("Beloit, WI"). "at", never "@" (a venue's own name may hold one).
// No hashtags, tags, emojis or em-dashes; never "no live music listed". One
// line per act per venue per night (lineup.mjs), with every start time.

const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}️‍⃣]/gu;
export const clean = (s) => String(s).replace(EMOJI, '').replace(/\s*[—–]\s*/g, ', ').replace(/\s+/g, ' ').trim();

// "Wed 12/9" for 2026-12-09.
export function dayDate(d) {
  const t = new Date(`${d}T12:00:00Z`);
  const wd = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(t);
  return `${wd} ${t.getUTCMonth() + 1}/${t.getUTCDate()}`;
}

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

// rows: merged lineup rows (act, venue, date, startTime, times?) in post order.
// Returns { lines, missingAddress: [venue ids] }.
export function groupPost(rows, venues, { tonightOnly = false, musicOnly = true } = {}) {
  const missingAddress = new Set();
  const lines = [
    `Live music${musicOnly ? '' : ' and more'} around Rockford ${tonightOnly ? 'tonight' : 'this week'}:`,
    '',
  ];
  for (const e of rows) {
    const v = venues[e.venue];
    if (!v) throw new Error(`Unknown venue "${e.venue}"`);
    if (!v.address) missingAddress.add(e.venue);
    const where = [clean(v.name), v.address && clean(v.address), townOf(v)].filter(Boolean).join(', ');
    lines.push(`${dayDate(e.date)}, ${e.startIsDoors && !(e.times?.length > 1) ? 'doors ' : ''}${groupTime(e.times ?? [e.startTime])}: ${clean(e.act)} at ${where}`);
  }
  lines.push('', 'Full list: 815live.com');
  return { lines, missingAddress: [...missingAddress] };
}
