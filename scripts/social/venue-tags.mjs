// Venues' Facebook Pages, for the daily posts.
//
// Pages live in data/venues/<slug>.json under `social`
// ({ fb, fb_verified, large }). A Page is used only when fb_verified.
//
// Priority (for the "tag by hand" top 5 and the report of Pages to fill in):
// category in TAG_ORDER, with the Coming Up list last; within that, smaller
// venues before `large` ones; then the order the venue first appears in the
// caption. A venue's priority is its best appearance, and each venue is
// counted once.

export const TAG_ORDER = ['live-music', 'dj', 'open-mic', 'karaoke', 'trivia', 'bingo', 'comedy', 'other'];
export const FB_TOP = 5;

export const fbPage = (v) => (v?.social?.fb_verified && v.social.fb ? v.social.fb : null);

// appearances: [{ venue: slug, category, coming?: boolean }] in caption order.
// Returns unique venue slugs, best first.
export function rankVenues(appearances, venues) {
  const best = new Map();
  appearances.forEach((a, i) => {
    const cat = TAG_ORDER.indexOf(a.category);
    const rank = a.coming ? TAG_ORDER.length : cat === -1 ? TAG_ORDER.length - 1 : cat;
    const key = [rank, venues[a.venue]?.social?.large ? 1 : 0, i];
    const prev = best.get(a.venue);
    if (!prev || cmp(key, prev) < 0) best.set(a.venue, key);
  });
  return [...best.entries()].sort((a, b) => cmp(a[1], b[1])).map(([slug]) => slug);
}
const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

export function planTags(appearances, venues, { top = FB_TOP } = {}) {
  const ranked = rankVenues(appearances, venues);
  return {
    ranked,
    fbTop: ranked.filter((s) => fbPage(venues[s])).slice(0, top),
    // Venues in this caption whose Pages need filling in or checking.
    needsWork: ranked.filter((s) => !fbPage(venues[s])),
  };
}

// One line per venue describing what's missing, for the report.
export function handleStatus(slug, v) {
  const s = v?.social;
  if (!s) return `${v?.name ?? slug} (${slug}): no social entry`;
  if (!s.fb) return `${v.name} (${slug}): no Facebook`;
  return s.fb_verified ? null : `${v.name} (${slug}): Facebook unverified (${s.fb})`;
}

// Never put an em-dash in anything we write.
export const noEmDash = (text) => text.replace(/\s*\u2014\s*/g, ', ');
