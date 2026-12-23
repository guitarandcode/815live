# 815live.com

Live music listings for the Rockford, IL area (the 815: Rockford, Loves Park,
Belvidere, …). Static Astro site, deployed to Cloudflare Pages.

## Local development

Requires Node 22.23+ (the repo pins 24 in `.node-version`; `fnm` picks it up).

```sh
npm install
npm run dev          # http://localhost:4321
npm test             # unit tests (date/timezone logic)
npm run build        # astro check + build to dist/ + JSON-LD validation
npm run preview      # serve dist/ locally
npm run test:build   # end-to-end: builds as if on Cloudflare (TZ=UTC) at pinned times
```

## Data

All listings are JSON files in `data/`, one record per file. **The filename is
the slug/ID and becomes the URL.** The schemas live in `src/content.config.ts`;
`npm run build` fails with a clear message if a file doesn't match, or if a show
references a venue or artist that doesn't exist.

Any record can set `"placeholder": true` for test data: it renders with a
"Sample" badge, gets `noindex`, and is left out of `sitemap.xml`.

### Add a venue: `data/venues/<slug>.json`

```json
{
  "name": "Mary's Place",
  "address": "602 N Madison St",
  "city": "Rockford",
  "state": "IL",
  "zip": "61107",
  "lat": 42.27361,
  "lng": -89.08602,
  "website": "https://example.com",
  "description": "One or two sentences."
}
```

`website` is optional. Get lat/lng from OpenStreetMap or Google Maps (right-click → coordinates).

### Add an artist: `data/artists/<slug>.json`

```json
{
  "name": "Band Name",
  "genres": ["indie rock"],
  "hometown": "Rockford, IL",
  "website": "https://example.com",
  "socials": { "facebook": "https://facebook.com/…", "instagram": "https://instagram.com/…" },
  "bio": "Short bio."
}
```

Only `name` is required; `genres`, `hometown`, `website`, `bio` and every `socials` key are optional. Allowed socials keys:
`facebook`, `instagram`, `bandcamp`, `spotify`, `youtube`, `tiktok`.

### Add a show: `data/shows/<YYYY-MM-DD>-<venue-slug>.json`

```json
{
  "date": "2026-11-14",
  "startTime": "21:00",
  "endTime": "00:30",
  "venue": "marys-place",
  "category": "live-music",
  "title": "Halloween Hijinks",
  "artists": ["headliner-slug", "opener-slug"],
  "cover": 10,
  "ticketUrl": "https://…",
  "notes": "21+",
  "status": "scheduled",
  "source": { "type": "facebook", "url": "https://facebook.com/events/…" }
}
```

- `date`/`startTime`/`endTime` are **Chicago local time**, 24-hour. An `endTime`
  earlier than `startTime` means after midnight.
- `category`: `live-music` (default), `karaoke`, `open-mic`, `trivia` (music trivia) or `comedy`. It sets
  the card label and the JSON-LD type (MusicEvent / ComedyEvent / Event).
- `artists` is the bill in order, headliner first. `title` is the event's own
  name. A show needs at least one of them; with both, the title is the heading
  and the bill shows underneath.
- `cover`: a number (dollars) = priced, `null` = **free**, leave it out = **unknown**.
- `status`: `scheduled` (default), `cancelled` or `postponed`. Cancelled shows
  stay listed, struck through.
- `source.type`: `facebook`, `venue-site`, `submission` or `manual`.
- `startIsDoors: true` when the source gives only a doors time: `startTime` is then the
  doors, and the pages, images and posts say "doors 7 PM". Remove it with the show time known.
- Optional: `endTime`, `category`, `title`/`artists` (one required), `cover`,
  `ticketUrl`, `notes`, `status`, `source.url`.
- Manually entered listings use `source.type: "manual"` with `source.url`
  pointing at the venue's calendar page. Record facts only; don't copy the
  venue's description text.
- Two shows at one venue on one day: add a suffix, e.g. `2026-11-14-marys-place-late.json`.

### Add a weekly event: `data/recurring/<venue-slug>-<name>.json`

```json
{
  "venue": "marys-place",
  "category": "open-mic",
  "title": "Open Stage",
  "weekday": "sunday",
  "startTime": "19:00",
  "endTime": "23:00",
  "months": [5, 6, 7, 8, 9],
  "host": "Host name",
  "cover": null,
  "skip": ["2026-12-27"],
  "source": { "type": "manual", "url": "http://marysplacebar.com/calendar/" }
}
```

Each build expands these into dated listings for the next 9 weeks (enough to
cover every date page), with IDs like `2026-10-25-marys-place-open-stage`; all
of them get pages, iCal entries
and JSON-LD. The home and category pages list a weekly event's dates only
within the next 7 days, and show each rule once in an "Every week" section. `months` (season), `skip` (dates off),
`endTime`, `host`, `cover` and `notes` are optional. A one-off show at the same
venue on the same date, starting within 2 hours of the weekly slot, replaces it.

## How "upcoming" works

The site is static, so the list of upcoming shows is fixed when it's built:

- At build time, shows dated before **today in America/Chicago** are dropped.
  Cloudflare builds run in UTC; everything here uses Chicago dates
  (`src/lib/time.ts`), so a 6pm build still lists tonight's shows.
- A small inline script hides days that have passed since the build, also
  using Chicago's date, not the visitor's timezone.
- Category pages (`/live-music`, `/karaoke`, `/open-mic`, `/trivia`, `/comedy`) always
  exist; a category's link in the filters and footer is hidden while it has no
  listings, and its empty page is noindexed and left out of the sitemap.
- `/this-weekend` is the current Fri–Sun on Friday–Sunday, otherwise the next one.
- The home page shows **tonight only**, grouped by type, then a Tomorrow banner.
  It turns over at 4 AM in the visitor's browser without a rebuild (DESIGN.md,
  "Night layout"). Weekly nights are on `/weekly`.
- `/date/YYYY-MM-DD` exists for today and the next 59 days with that day's
  listings (one-off and weekly). Empty date pages are noindexed and left out
  of the sitemap. `/calendar` is a month view of the same days.
- The date picker is a native `<input type="date">`; the inline script sends
  it to the date page. Without JS it submits to `/calendar`.
- The day strip's "Tonight"/"Tomorrow" labels are relabelled by the inline
  script if the page is viewed on a later day than it was built.
- `public/og.png` (the social-share card, 1200x630) is generated by
  `npm run social:brand` (satori, no browser) and committed; rerun it after
  brand changes. The look is in `DESIGN.md`.

**Daily ingest and rebuild.** `.github/workflows/daily.yml` runs at 08:17 UTC
(3:17am CDT / 2:17am CST):

1. `npm run ingest` runs each adapter in `scripts/ingest/adapters/`, updating
   `data/shows` (and creating bare artist records marked `"auto": true`).
2. Tests and the build must pass.
3. If `data/` changed, the bot commits and pushes; Cloudflare deploys the push.
   Otherwise it POSTs to the Cloudflare Pages deploy hook in the
   `CF_PAGES_DEPLOY_HOOK` secret so dates still roll over.

A failing adapter doesn't block publishing; the run is marked failed so you
notice. Run it manually from the Actions tab ("Daily ingest and rebuild" →
Run workflow; tick "full" to refetch every page). GitHub pauses scheduled
workflows after 60 days with no repo activity.

`BUILD_NOW=<ISO instant>` overrides the build's clock for testing, e.g.
`BUILD_NOW=2026-10-24T23:00:00Z npm run build`.

## Ingestion

`scripts/ingest/` (plain Node 24 TypeScript, no dependencies):

- `lib/http.ts` sends `User-Agent: 815liveBot/1.0 (+https://815live.com/about)`,
  checks robots.txt before every request and every redirect hop, and pauses
  1s between requests to a host.
- `lib/store.ts` reconciles. Files an adapter writes carry
  `source.uid = "<adapter>:<page>:<detail>"`; on a later run, shows from a
  re-parsed page are replaced, future shows whose page has disappeared are
  deleted, past shows are kept, and hand-entered files (no `uid`) are never
  deleted. Unchanged runs write nothing.
- `data/ingest/<adapter>.json` is per-adapter state (e.g. page → lastmod) so
  only new or changed pages are fetched.

Adapters:

- **`hard-rock-rockford`**: Hard Rock Casino Rockford's sitemap → event pages;
  lists the Hard Rock Cafe stage and Council Oak lounge (not Hard Rock Live).
  A page whose weekday doesn't match its date, or whose year can't be pinned
  down, is skipped with a warning and retried next run.

Run locally: `npm run ingest` (or `node scripts/ingest/run.ts --full`).

## SEO and feeds

- Show pages: `MusicEvent` JSON-LD (Place + PostalAddress, MusicGroup
  performers, Offer when priced, `isAccessibleForFree` when free).
- Venue pages: `MusicVenue`. Artist pages: `MusicGroup`. Home: `WebSite`.
- Unique title/description, canonical URL and Open Graph tags on every page.
- `/sitemap.xml`, `/robots.txt`, `/calendar.ics` (upcoming shows), `/rss.xml`.
- `scripts/check-jsonld.mjs` runs after every build and fails it if any page's
  JSON-LD is malformed or a show is missing required Event fields.

## Deploy (Cloudflare Pages)

The output is plain static files in `dist/`; no adapter is needed.

**Option A: Git-connected (recommended).** Push to GitHub, then in the
Cloudflare dashboard: Workers & Pages → Create → Pages → Connect to Git.

- Build command: `npm run build`
- Build output directory: `dist`
- Environment variable: `NODE_VERSION=24`

Every push to `main` deploys; other branches get preview URLs.

**Option B: direct upload with wrangler.**

```sh
npx wrangler login
npm run build
npx wrangler pages project create 815live --production-branch main   # first time only
npx wrangler pages deploy dist
```

Then add `815live.com` under the project's Custom domains.

`public/_headers` sets content types and caching for the feeds and hashed assets.

## Moving to a database later

The collections are flat on purpose. The table mapping is at the top of
`src/content.config.ts` (`shows` plus a `show_artists` join table with an
ordered `position`). Pages read data only through `src/lib/data.ts`, so
swapping JSON for SQLite/Postgres or a live loader means changing that one module.

## Social images

Rendered from `data/` with satori + resvg (no browser needed). Output goes to
`social/` (gitignored). The top level holds only the current day's `tonight-*`
files; New Year's Eve posts go to `social/nye/` and single-act features to
`social/features/`. `social:archive` moves `tonight-*` files once their day has
passed, the NYE files from January 2, and a feature's image and texts the day
after its show. It reads the show date from the `.json` that `social:feature`
writes next to the image; without one, the feature stays where it is.

```sh
npm run social:tonight                      # today's post image + captions
npm run social:swap 2 6                     # change a show on the feed image (see below)
npm run social:tonight -- --date 2026-10-31 # any date
npm run social:nye                          # New Year's Eve guide images and texts; rerun each posting day (social/nye/)
npm run social:feature -- --show SHOW_ID     # one-act feature image (social/features/); texts are written by hand
npm run social:reel                         # today's 5 shows as a 9:16 Reel + short caption (needs ffmpeg)
npm run social:brand                        # profile picture + FB cover (docs/redesign/social/), public/og.png, intro post (social/brand/)
npm run social:archive                      # move past posts to social/archive/YYYY-MM/ (the 9 AM job runs it)
npm run social:handles                      # venues with missing or unverified social handles
```

Each run makes the feed post, `tonight-YYYY-MM-DD.jpg`: always exactly one
1080x1350 image (Facebook crops several into a collage): "Going out tonight?",
5 shows, and a bar pointing to the site ("Tonight + coming up" when upcoming shows fill it). The headline, the shows and the bar stay inside the centre 1080x1080, so a square crop keeps them. The run
prints the 5 picks (1-5) and the alternates (6 and up); to change one:

```sh
npm run social:swap 2 6                       # put number 6 in spot 2
npm run social:swap 1 3                       # trade spots 1 and 3
npm run social:swap 2 groove hotel            # any listed show, by act or venue name
npm run social:swap 2 6 -- --date 2026-12-24  # another date
```

That rewrites the image and texts. Picks are saved in
`social/picks/YYYY-MM-DD.json` and every later run keeps them; a pick is only
replaced when its show is cancelled, postponed, moved or no longer listed, and
the run says so ("PICK REPLACED", also in the notes file). How shows are
suggested: `scripts/social/picks.mjs`. If an always-listed venue (Hard Rock, a
VFW, The Music Box, Mary's Place) turns up after the picks were saved, the run
prints "NOT ON THE IMAGE" with the command to add it.

The Reel uses a 1080x1920 version of the same poster, text kept clear of the
apps' buttons (no separate Story PNG since 2026-12-22). The whole
lineup is in the post texts and on the site. Names wrap or shrink, never cut off,
and every block is measured before it's placed. Fonts are the woff files in
`scripts/social/fonts/`, so every run renders the same. `social/reel-frames/`
holds what the Reel reads. Next to the images, all ready to paste:

- `tonight-YYYY-MM-DD-instagram.txt`: the Instagram caption. Venues whose Instagram
  is verified (`social.ig_verified` in `data/venues`) appear as @handle, and
  it says "Full week: link in bio". Same format as the Facebook post
  (`scripts/social/post-text.mjs`, the user's own format; never changed unless
  the user asks): the headline, TONIGHT with every listing that night in
  start-time order, COMING UP with the poster's upcoming shows, then the
  closing lines and hashtags.
- `tonight-YYYY-MM-DD-fb.txt`: the Facebook caption, with plain venue names
  (no Instagram handles) and "Full week: https://815live.com".
- `tonight-YYYY-MM-DD-notes.txt`: notes for you, not for posting: the
  picks and alternates, any replaced pick, and artist Facebook Pages worth
  tagging (also printed to the terminal).

The two caption files hold only the post text, ready to copy and paste;
anything meant for you goes in the notes file or the terminal. Tag priority
is in `scripts/social/venue-tags.mjs`. (Until 2026-12-22 the run also wrote
`-tags.txt`, `-fb-tag-by-hand.txt` and `-rockford-group.txt`; the user
stopped using them.)

`social:reel` turns the tall poster into `tonight-YYYY-MM-DD.mp4`: 1080x1920, H.264,
30 fps, 15 s. The 5 acts come in one at a time, all by 3 s, then it holds; the last
frame is the whole poster, drawn by `reel-frames.mjs`. Its audio is
`~/815live-sources/audio/reel.m4a` when that file exists (kept outside this
public repo); otherwise the video is silent. `tonight-YYYY-MM-DD-reel.txt` is
its short caption. The 9 AM / 5 PM timer runs it after the graphic.
