# 815live design: "Telephone Pole"

A gig flyer stapled to a pole outside the bar: black ink and poster pink with
a strip of yellow tape, on newsprint. Flush-left, square corners, heavy rules,
no soft cards. The site (`src/styles/global.css`) and the social images
(`scripts/social/`) both follow this file; change them together.

## Palette

Light is the default; the site switches to "black stock" for
`prefers-color-scheme: dark`. Social images always use light.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--paper` | `#e4e2dd` | `#141414` | Background (newsprint) |
| `--ink` | `#141414` | `#ece9e3` | Text, heavy rules, borders, offset shadows |
| `--muted` | `#45423d` | `#b9b4ab` | Secondary text (venue · town, sources, dates) |
| `--accent` | `#b0124f` | `#ff6b9d` | Poster pink: category labels, "815", buttons |
| `--accent-text` | `#ffffff` | `#141414` | Text on pink |
| `--yellow` | `#ffd21a` | `#ffd21a` | Tape strips, ticket stub, today, skyline windows |
| `--on-yellow` | `#141414` | `#141414` | Text on yellow (always black) |
| `--hairline` | `#b4b0a8` | `#4a4740` | Quiet borders: empty calendar days, between rows at one start time |
| footer bg / text / muted | `#141414` / `#e4e2dd` / `#c9c5bd` | `#0a0a0a` / `#ece9e3` / `#b9b4ab` | Footer on black stock |

"Free" is a badge: yellow text on ink (light), ink text on yellow (dark).

Contrast, WCAG AA (normal text needs 4.5:1): every text pair above passes.
Lowest are pink on newsprint at 5.33 and white on pink at 6.90; ink on yellow
is 12.71. Don't put pink text on yellow, or muted text on ink.

## Fonts

Two families, both SIL OFL, self-hosted. No Google Fonts or other CDN.

| Family | Weights | Use |
| --- | --- | --- |
| **Anton** | 400 (only weight) | Headlines, show times, day tapes, nav, numerals, the 815 mark. Always UPPERCASE. |
| **Atkinson Hyperlegible** | 400, 700 | Everything else: act names in lists, venue, town, body copy, buttons. |

Files:

- Site: `public/fonts/anton-latin-400-normal.woff2`,
  `atkinson-hyperlegible-latin-{400,700}-normal.woff2` (`@font-face` at the
  top of `global.css`; Anton and Atkinson 400 are preloaded in `Base.astro`).
- Social images: satori can't read woff2, so the same fonts are committed as
  woff in `scripts/social/fonts/` (with their OFL licences). Load them from
  there; nothing is fetched.

Fallbacks: Anton → `'Arial Narrow', Impact, sans-serif`;
Atkinson → `system-ui, sans-serif`.

## Type sizes (site, 16.5px root body)

| Element | Font | Size / line height | Notes |
| --- | --- | --- | --- |
| Home "Tonight in the 815" | Anton | `clamp(2.4rem, 11.6vw, 5.4rem)` / 1 | "815" in pink; one line on a phone |
| Page h1 | Anton | `clamp(2.4rem, 10vw, 3.6rem)` / 0.95 | uppercase |
| Section heading (h2) | Anton | 2rem / 1 | uppercase |
| Day tape | Anton | 1.4rem / 1.15 | black on yellow, rotated −1.2°, 2px offset shadow |
| Multi-day page day heading | Anton | 2rem / 1 | full-width yellow strip, 6px rule above, "N events" at 1.1rem |
| Group bar (Music, Karaoke…) | Anton | 1.6rem / 1.15 | paper on a full-width ink bar, count at the right |
| Type button | Atkinson 700 | 1rem, 2.75rem tall | 2.5px ink border, count in pink; Free uses the Free badge's colours |
| Start time | Anton | 1.35rem / 1.2 | on its own line, once, above its shows (a 4.6rem column on category, venue and artist pages) |
| DJ / Open mic tag, cancelled / postponed | Atkinson 700 | 0.75rem, uppercase | white on pink |
| Tomorrow banner | Anton | 1.7rem / 1.15 | white on pink, full width |
| Category label | Anton | 0.95rem | pink, uppercase; category, venue and artist pages only |
| Show title | Atkinson 700 | 1.12rem / 1.25 | |
| Body | Atkinson 400 | 16.5px / 1.55 | |
| Venue · town · cover | Atkinson 400 | 0.95rem | venue link 700 in ink (400 in night rows) |
| Acts under a titled night row | Atkinson 400 | 0.88rem / 1.4 | two or more acts only |
| Nav | Anton | 1.1rem | current page: paper on ink |
| Buttons | Atkinson 700 | 0.85–1rem, uppercase | pink, square, 3px ink offset shadow |

## Night layout

The home page, `/tonight`, `/tomorrow`, `/this-weekend` and the date pages all
print a night the same way (`src/lib/night.ts`, `NightGroups.astro`):

- **Groups** in this order: Music (live music, DJ, open mic), Karaoke, Bingo,
  Trivia, Comedy, Other. Each opens on an ink bar with its count; types with
  nothing on are left out. One-night pages put type buttons above, plus Free.
- **Start times** once each, shows under them. 2px ink rule between times, 1px
  `--hairline` between rows at the same time.
- **Rows are one line:** "**Act** · Venue, Town · $10 · also at 9". The town is
  left out for Rockford, the price when unknown. Long ones wrap; never cut
  text off or shrink it. A dot stays with the item after it, so no
  line ends on one.
  - One act and a title: the act leads ("**Feestet** · Downtown After Dark ·
    Palace Wine Bar"). A title that only makes sense whole ("An Evening with
    X") leads by itself. The wording is `rowWords` in `src/lib/names.ts`.
  - Two or more acts and a title: the title leads, the acts it doesn't name go
    on a smaller second line. No title: "Headliner with Opener" leads.
  - Karaoke titled just "Karaoke": "**Venue** · Town", Rockford included.
  - The pink DJ / Open mic tag comes right after the bold name; there's no
    "Live music" label.
- **Tapping:** a row is at least 44px tall and all of it opens the show's page;
  the venue and "also at" times are their own links on top. Source and
  "Report a change" are on the show's page, not the row.
- **One row per act per venue per night** (`scripts/social/lineup.mjs`, shared
  with the images): "also at 9", linked to that slot's page. Every count on
  the site counts these rows.
- **Home is tonight only.** It ends with the pink Tomorrow banner, then the
  next days and links on black stock. It carries a finished copy of each nearby
  night and shows the visitor's, so it turns over at 4 AM by itself.
- **Several days on one page:** each day opens on the wide yellow strip.

**New Year's Eve guide** (`/new-years-eve`): the night layout with its own order (live music, DJs & parties, comedy, karaoke, other). Its rows also name Rockford, the age limit and Tickets. The home page links to it with one yellow strip (`.nye-link`) under the date, until the night has passed.

## Shapes and pieces

- **Rules, not cards.** 2px ink rules between shows; 6px rules
  open each day on multi-day pages and sit under the header. Square corners everywhere (radius 0).
- **Offset print shadow:** `3px 3px 0` ink on buttons, `5px 5px 0` on the
  facts box. No blurred shadows.
- **Tape strip:** yellow, Anton, slightly rotated: dates and day headings.
- **815 mark:** a yellow admission-ticket stub with a dashed tear line,
  "ADMIT ONE" and "815" in Anton (`src/components/Mark815.astro`; rotated −4°
  beside "LIVE"). A round Rockford postmark variant exists
  (`kind="postmark"`), unused.
- **Rockford skyline:** `src/components/RockfordSkyline.astro`, generated by
  `scripts/design/skyline.mjs`. viewBox 1200×240, river from y=178. Inks:
  buildings, trees and river `#141414`; far canopy and bridges `#b0124f`;
  windows, reflections and lamps `#ffd21a`; ripples `#e4e2dd`. On the home
  page it sits under the header; elsewhere it's a band above the footer.
- **Paper grain:** a tiny inline SVG noise tile at 9% alpha (site only).
- **Favicon:** `public/favicon.svg` (`scripts/design/favicon.mjs`).

## Social images

All rendered with satori + resvg from `scripts/social/lib.mjs`, which holds
this palette (`C`), the fonts, `ticket()`, `wordmark()`, `tape()` and
`skyline()` (read from the site's skyline component). Light palette only.

| Image | Size | Script | Notes |
| --- | --- | --- | --- |
| Profile picture | 1080×1080 | `npm run social:brand` | Ticket stub (no "ADMIT ONE") over LIVE at `PROFILE_SCALE` 1.28; the farthest ink (a ticket corner) is 513 px from centre, inside the 540 px circle crop. No small text. |
| Facebook cover | 1640×624 | `npm run social:brand` | Ticket + 815LIVE.COM + tape tagline inside the middle 1200 px; skyline full width below a 6px rule. |
| Link preview (og:image) | 1200×630 | `npm run social:brand` | The cover's layout; written to `public/og.png`. |
| Intro post, feed | 1080×1350 | `npm run social:brand` | `social/brand/intro.png` (not committed). Wordmark; "Who's playing tonight?" (Anton 116); "Now you know." on tape (76); 6px rule; subline (Atkinson 34, "Posted daily." 700 on its own line); Live bands, Karaoke, Open mics, Trivia & comedy as Anton 64 rows numbered 01–04 in pink, 6px rules top and bottom, 4px between; the lineup's footer with "Playing a show? Send it in:". |
| Intro post, Story | 1080×1920 | `npm run social:brand` | `social/brand/intro-story.png`: same sizes, top and bottom 250 px clear (the safe area leaves only ~70 px more room than the feed). |
| Daily post, feed | 1080×1350 JPG | `npm run social:tonight` | One image, 5 shows. See "Daily post" below. |
| Daily post, Reel | 1080×1920, 15 s | `npm run social:reel` | The same 5 shows on the tall poster, its acts coming in one at a time; the last frame is the whole poster. Also posted to Stories (no separate Story PNG since 2026-12-22). |
| New Year's Eve guide | 1080×1350 and 1080×1920 | `npm run social:nye` | The daily flyer's rows at full size, pages marked 1/4. Page 1: two-line headline, date tape, counts, a hand-picked "Big ones" section, pink link bar and skyline, all the message inside the middle square. Later pages: small header, no skyline. |

Daily post (`scripts/social/feed-image.mjs`): one feed image and the Reel's tall
poster with the same 5 acts, everything centred. Only the paper, the bar and the skyline run
full width. Feed: text and lines stay between x=130 and 950 (Facebook trims about
98 px off each side in groups), and the headline, the shows and the bar stay in the
centre 1080×1080 (y 135–1215) for square crops. Story and Reel: x=162–918,
y=220–1536, clear of the apps' buttons. Tests check both.

| Part | Font | Feed | Story, Reel |
| --- | --- | --- | --- |
| Wordmark | as the daily flyer | 58 px | 58 px |
| Headline: "Going out tonight?", "tonight?" in pink; "Tonight + coming up", "Tonight" in pink, when upcoming shows fill the poster | Anton | 94 px | 94 px |
| Date tape | Anton on yellow | 46 px | 50 px |
| Act(s), up to 5 of them | Anton, uppercase; shrinks to fit one line down to 40, then wraps to two balanced lines. On a shared bill each band's name stays on one line | 58 px (56 with upcoming shows), two lines up to 48 | 63 px, two lines up to 58 |
| Time (pink; an upcoming show's starts with its day, "Wed, Dec 23, 6 PM") and venue (ink) | Atkinson 700 | 36 px, down to 26 | 42 px, down to 26 |
| Event name without the act's ("Toy Drive"), then town or "downtown"; upcoming shows give only the town | Atkinson 400, muted, beside the venue | 8/9 of the venue's size | same |
| Rules above each act | ink | 3 px | 3 px |
| Bar: "See tonight's full lineup at 815live.com" / "Plus karaoke, comedy, bingo + DJ nights all week". When all of tonight is on the poster, "See the full week at 815live.com"; with upcoming shows the second line is "Karaoke, bingo, trivia + open mics too". Only kinds listed in the next 7 days | Atkinson 700 / 400 | 38 / 32 px, 100 px tall | 42 / 36 px, 120 px tall |
| Under the skyline | Atkinson 700 | "Playing soon? Send it in: shows@815live.com", 32 px | plain black |

Reel (`reel-timing.mjs`): everything but the acts shows from the first frame. Each act
rises 24 px and fades in over 0.4 s, one every 0.55 s from 0.3 s, all in by 2.9 s; then
it holds to the end, with no zoom or fade out.

Daily flyer (`scripts/social/flyer.mjs`; now only the New Year's Eve guide uses it):

| Part | Font | Size |
| --- | --- | --- |
| Wordmark | ticket stub + Anton LIVE | 58 px |
| "1 of 2" (busy nights) | Anton, yellow on ink | 36 px |
| Title ("Tonight in the 815", 815 pink) | Anton | 88 px / 0.95 |
| Date | Anton on a yellow tape strip | 42 px |
| Section label (Live music, DJ…) | Anton, pink | 28 px (tight 24) |
| Act(s) | Anton, uppercase, wraps | 42 px (tight 34) |
| Time · event · venue · stage · town | Atkinson 700 in ink for the time and the venue; 400 muted for the event title, stage and town | 26 px (tight 23), all one size; a wrapped line starts at the left edge |
| Rules between shows | ink | 4 px (tight 3) |
| Footer | skyline 1080×216, then a 84 px ink strip: 815LIVE.COM (Anton 54, yellow), "Playing soon? Send it in: shows@815live.com" (Atkinson 22/25, paper) | |

The act's name appears once. When a show's title repeats an act's name
(same name or one contains the other, ignoring case and punctuation), the
image shows only the rest of the title beside the venue ("Mana Kintorso
(Black Wednesday)" under MANA KINTORSO reads "Black Wednesday"), or no title
if nothing is left. The site does the same the other way round: under a show
title, the line-up skips acts the title already names. Both use
`src/lib/names.ts`.

Margins 64 px each side. Packing: everything at normal size, else tight,
else music on one tight image with other events in the room left (dropped
karaoke-first with a "+ N more at 815live.com" line), else music split over
images. Quiet nights (fewer than 3 music listings) are one "Tonight + coming
up" image; posts never say "no live music listed".

The site follows the same rule: it never says "no live music". A quiet night
on the home page lists tonight's other events, then reads "Quiet night for live
music. Here's what's coming up." over the next three nights with music, each
under its own day tape.
