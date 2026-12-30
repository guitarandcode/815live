# Decisions log

Calls made while filling out listings unattended (session of 2026-10-24).

- **Robots rules aimed at Claude apply.** The fetching is done by Claude, so
  robots.txt groups for `ClaudeBot`, `Claude-User`, `Claude-SearchBot`,
  `Claude-Web` or `anthropic-ai` are honored as well as `*`; a disallow there
  wins. This rules out dice.fm, Bandsintown, Songkick and Rock River Current
  (all block Anthropic agents). It was adopted mid-session, after the DICE
  venue page had already been read and 20 Music Box shows pushed; that commit
  was reverted (see needs-review.md).
- **Geocoding source.** Earlier coordinates came from OpenStreetMap Nominatim's
  `/search`, which its robots.txt disallows. All venue coordinates were
  re-derived from the US Census geocoder (no robots.txt). Hard Rock didn't
  match; its pin uses Census's 7800 E State St (same block, approximate).
- **Robots-checked fetching.** Every request went through a helper that reads
  robots.txt first (Google-style matching: wildcards, `$`, longest rule wins)
  and refuses disallowed URLs. User-Agent: `815liveBot/1.0 (+https://815live.com/about)`.
- **Bot challenges are a stop sign.** Sites behind a Cloudflare "Just a moment"
  challenge (e.g. Pig Minds) were not fetched any further; no workarounds.
- **Hard Rock Casino Rockford: what counts as "local acts".** Published every
  act on the lounge stages (Hard Rock Cafe stage, Council Oak).
  Touring Hard Rock Live concerts weren't in the casino's upcoming-events list
  and aren't included.
- **Hard Rock year inference.** Pages give weekday + month/day without a year.
  All dates are within ~5 weeks and every stated weekday matches 2026, so
  the year is unambiguous.
- **Hard Rock double slots.** Emily Wendy, Kayla Seeber and Silk & Satin each
  list a 6 PM Hard Rock Cafe set and a 9 PM Council Oak set the same night.
  On each of those nights another act holds the opposite stage at the same
  hour, so these were read as two separate sets and published as two shows.
- **Hard Rock ZIP.** Casino pages say 61108; another source said 61107. Used
  the venue's 61108.
- **Cover unknown ≠ free.** Where a venue doesn't state a price, `cover` is
  omitted (unknown) rather than set to free.
- **Artist bios** are one line in my own words, built only from facts the
  venue or band states (hometown, genre, line-up type). Unknown hometowns are
  left blank rather than guessed.
- **New `trivia` category.** Added for music trivia (Screw City's Monday
  "Name That Tune"), labelled "Music trivia", JSON-LD type `Event`, page
  `/trivia`. General pub trivia without a music angle isn't listed.
- **Music Box (published from the user's paste).** 20 shows entered from the
  venue-site listing the user pasted: date, start time, title/artists, price
  ("From $X" recorded as X; "Free" as free). No ticket links or end times,
  since the paste had none and the earlier DICE-derived values were dropped.
- **Sunset Strip shows (from the user's paste of the band's Shows page).**
  Oct 24 at Grand Avenue Pub (Beloit) and Oct 31 at Benny's @ Nest. The paste
  had no URL and sunsetstripband.com / sunsetstriprocks.com are parked
  domains, so `source.url` is blank until the band's real URL is known.
  Added Grand Avenue Pub and Benny's @ Nest venue records (Census coordinates).
- **Hard Rock adapter (approved).** `scripts/ingest/adapters/hard-rock-rockford.ts`
  took over the 24 hand-entered Hard Rock shows (same file ids, identical
  facts; only `source` changed to `venue-site` + `uid`). It fetches robots.txt
  and the sitemap daily and only event pages whose `lastmod` changed. The
  bot's own User-Agent is `815liveBot`; the Anthropic-agent robots rule is for
  fetches Claude makes interactively.
- **Screw City karaoke is every other Thursday.** The venue's events page
  just says "Thursdays", but the venue's own karaoke flyer (same phone number
  as the events page) says every other Thursday and lists the dates: 9/3,
  9/17, 10/1, 10/15, 10/29, 11/12, 12/10. The weekly rule was replaced with
  one show per listed date (10/29, 11/12, 12/10 still upcoming). The flyer
  names the host, but no name is stored.
- **First inbox run (2026-10-24).** From flyers the user collected:
  Amp-O-Calypse at Screw City (Oct 24, free), Shattered Saloon's last three
  October dates, Mike Owens at Tad's on the Rock (Oct 29, 5:30–7:30), and
  Rural On Tap's Saturday karaoke (9 PM, weekly) plus its Oct 31 Halloween
  karaoke party (the calendar's "every Saturday 9PM" covers that date).
  - Years: the Shattered flyer and the Rural On Tap calendar give October
    dates; the calendar says 2026, and the Shattered dates all fall on the
    weekdays a bar would book in 2026 (Fri/Sat, plus two Wednesdays). Tad's
    flyer says "Thursday the 29th"; Oct 29, 2026 is a Thursday.
  - Addresses: Rural On Tap from several directory listings, Shattered
    Saloon from Rock River Current's 2022 opening story, Tad's from
    directories and a 2025 WIFR list. All three matched exactly in the Census
    geocoder. None has a working website (ruralontap.com is parked), so these
    shows have no `source.url`.
  - Left out: Rural On Tap's non-music events (bingo, darts, movie trivia,
    paint night, food specials); the going-away-party details on Tad's flyer;
    the bartenders' names on the Town Hall flyer.
- **Friendlier home page (2026-10-24).** Leads with "Tonight in the 815"
  (or tomorrow when tonight is empty) with the 7-day strip directly under the
  heading, so it's visible without scrolling past tonight's list on a phone.
  Added `/date/YYYY-MM-DD` for 60 days and `/calendar`; weekly rules now
  expand 9 weeks so every date page includes them. "This weekend" is labelled
  "Weekend" in the header so five links fit at phone width. No web fonts:
  headings use a condensed system-font stack (Avenir Next Condensed on iOS,
  Roboto Condensed on Android, Bahnschrift on Windows) and fall back to the
  plain sans elsewhere. The og:image is rendered once with headless Chrome
  and committed, so builds don't depend on fonts on the build machine.

- **Karaoke flyers (user's screenshots, 2026-10-24).** Published weekly
  karaoke from flyers: District Thu 9 PM; Shattered Saloon open mic & karaoke
  Thu 8 PM (category `open-mic`, one listing rather than two at the same
  slot); Benny's @ Nest Thu 8–12; Murphy's Pub & Grill Thu 9 PM (the flyer's
  five-week showdown ended 10/16, but it says karaoke is every Thursday); and
  the DJ's October schedule, limited to October (`months: [10]`):
  Rock-A-Bago Sun 7–11 (all ages), Benny's Roscoe Tue and Sat 8–12 (Saturday
  is contest qualifying), Broadway Joe's Fri 9–1. Left out: DJ and bartender
  names, drink specials, gift-card giveaways, and a "District with Sammy
  Heaton" post with no date or time.
  - Addresses: Rock-A-Bago (4303 W State St, SeatGeek/Roadtrippers listings as
    "Rock A Bago Hall"), Broadway Joe's (3907 Broadway, Rock River Current via
    search result and Patch), Murphy's (510 S Perryville Rd, Rockford Chamber
    directory and iExit). Benny's Roscoe's 5328 Williams Dr comes from a 2022
    Rockton-Roscoe News listing; a 2024 report confirms the Roscoe location
    but not the street address, so confirm when possible. Census matched all
    but Murphy's, whose pin is interpolated between Census's 450 and 600
    S Perryville Rd matches.
- **Facebook "concert" search paste (2026-10-25).** From the user's paste of
  Facebook event search results, published only local-scale live music:
  - Overflowing Cup (Josiah's Place), Beloit: Rex Carroll (Nov 7), Gary
    Gilleran (Nov 28), Ken Verheecke (Dec 5), Rusty Drake (Apr 10, 2027), all
    7 PM. The venue's own site gives 1175 Madison Rd and says all events start at
    7 PM there unless noted; its concert calendar page was empty. Genres are the
    tags in the event titles. (Songkick lists an old 310 State St address; not used.)
  - Carrie Newcomer, Thu Nov 12, 7 PM, Our Savior's Lutheran Church
    (3301 Corbridge Ln, from the event's Zeffy ticket page as shown in search
    results; Census match). Zeffy answers 403, so the page wasn't read; the
    price ($25 per the search snippet) is left as unknown.
  - Diamonds with The Nielsen Trust, Thu Dec 17 at Hard Rock Live: a local
    band, so included despite the "no touring Hard Rock Live concerts" rule.
    Facts from the casino's own event page (program 7 PM; doors 6, headliner
    8). The Hard Rock adapter reads only `upcoming-events/` pages, so this
    manual file won't collide with it.
  - Left out as out of scope: TobyMac and Derek Hough (touring arena/theatre),
    Rockford Symphony, Twilight in Concert, Coronado organ tour and Matt
    Mathews organ concert, Harlem High School's Kaleidoscope concert, a male
    revue at Rock-A-Bago, and a children's museum opening.
- **Inbox run (2026-10-25).** Crossroads Blues Society's "Music Off The Rock
  2026/2027" flyer: seven free blues shows at the RPL Nordlof Center (118 N
  Main St, J.R. Sullivan Theater), 6 PM with doors at 5, Oct 28 – Apr 24.
  Free admission is stated, so `cover: null`. The May show is "TBD" and not
  listed. Source link is the society's series page (robots allows; content is
  JS-rendered, so facts are from the flyer). Food-truck and beverage lines
  left out. A Shattered Saloon October flyer was a re-save of the one already
  filed; nothing new (Oct 30 and 31 were already listed).
- **815 area only (user rule, 2026-10-25).** List shows only in the 815 area:
  Rockford, Loves Park, Machesney Park, Belvidere, Roscoe, Rockton, South
  Beloit, Beloit WI and similar nearby towns. Out-of-area flyers are moved to
  `~/815live-sources/skipped/` (renamed `YYYY-MM_description.ext`) instead of
  sitting in the inbox. The rule and the inbox procedure are in `CLAUDE.md`,
  which the unattended inbox run reads. First use: In the Flesh at Rochaus,
  West Dundee (Nov 14), skipped.
- **Pig Minds comedy (2026-10-25).** Sat Nov 21, 7 PM stand-up by Next Stop
  Comedy, from the venue's own events calendar (pasted by the user; the
  site itself is behind a bot challenge) and the promoter's flyer from the
  inbox (an AVIF, converted to read it). Bingo, "Paws on the Patio" and
  other non-performance events left out; the October comedy night is past.
  Ticket link is the promoter's site from the flyer. Calendar says 6:30 AM–9 PM
  for the event block; the show time (7 PM) is from the text and flyer.
- **Hot Rod Nellie's, Pecatonica (2026-10-25).** From the user's paste of the
  bar's Facebook events list (address 122 S Jackson Rd, Census match):
  Halloween Bash with Rollin' Whiskey (Oct 31, 8 PM), Pablo & the Rhythmix
  (Nov 7, 8:30 PM), Jupiter Sky (Nov 28, 8 PM). "Rollin' Whiskey" follows the
  bar's spelling (Shattered's October flyer wrote "Rolling Whiskey"). Left
  out: 9-ball tournament, Witch's Night Out, pub crawl, line-dance lessons,
  bingo nights, Thanksgiving dinner. Karaoke after Nov 25's candle bingo has
  no start time, so it isn't listed.
- **Mary's Place Nov–Dec (2026-10-25).** From the user's paste of the bar's
  Facebook events list: Too Deep (Nov 7), The Handcuffs with Monkeymind
  (Nov 14), Pistol Pete (Nov 21), Hogleg with Lonely Teenage (Fri Nov 27),
  Kofi Baker's Psychedelic Trip (Dec 5), all 8 PM. Halloween Hijinks (Oct 30)
  was already listed and matches. No covers in the paste, so left unknown.
- **Mulligan's Pub & Grill (2026-10-25).** From the user's paste of the bar's
  Facebook page (address 2212 N Main St, Census match): "Helloween at
  Mulligan's", Fri Oct 30, 6 PM, posted by the band Faith In Vain, so listed
  with them as the act (the rest of the bill isn't given). Left out: costume
  party, pumpkin painting, and Sat Oct 31 "Halloween Wubs and Dubs ft
  Fontaine / Lil Byte" (DJ night; listed later the same day once DJ nights
  were added).
- **Benny's @ Nest (2026-10-25).** From the user's paste of the bar's Facebook
  events: Rebel Hearts (Sat Jan 9, 2027, 7 PM) and LynSkynyrd (Sat May 15,
  2027, 7 PM), each posted by the band. The three Oct 31 entries are one night
  (Sunset Strip's Fangbanger's Ball with the costume contest, 8:30 PM), which
  was already listed and matches.
- **Sources folders (2026-10-25).** `~/815live-sources/inbox/` now holds only
  new files. Files with an open needs-review question move to `waiting/`,
  and files that won't be listed (out of area, or out of scope like touring
  arena concerts) move to `skipped/`. Atmosphere's Winter Carnival tour at
  Hard Rock Live (Feb 6, 2027) was skipped as a touring concert.
- **DJ nights are listed (user rule, 2026-10-25).** New `dj` category
  ("DJ", page `/dj`, schema.org `MusicEvent`), placed after live music in the
  nav and the social graphic. First listing: Mulligan's "Halloween Wubs and
  Dubs" with Fontaine and Lil Byte, Sat Oct 31, 9 PM. Broadway Joe's Halloween
  party with DJ Karlo has no start time (needs-review), and neither does
  District's Wednesday DJ battle.
- **District Nov 6 (2026-10-25).** "One Night Only", Fri Nov 6, 7 PM, from the
  user's paste of District's Facebook events: the event is marked as music
  (🎶) and the venue's site says Fridays are live music, so it's listed as
  live music under that title. The paste doesn't say whether "One Night Only" is
  a band name. "Baddies Halloween Bash" (Oct 30, 9 PM) doesn't say what it is,
  so it went to needs-review. A sweep of all data for DJ acts found none
  besides Mulligan's.
- **Inbox run (2026-10-26, unattended).** Fourteen files.
  - **Best Dam Bar, Davis** (13965 Best Rd, Yelp/directories, Census match):
    Davis is in Stephenson County next to Durand, 815 area, so it's in. From
    the bar's Facebook events paste: 12 shows Oct 30 – Dec 31. Oct 30's two
    entries (band's and bar's) are one show. A Stereotype flyer for Oct 24
    was already past.
  - **Neighbors Bar & Grill, Loves Park**: the bar's own events list gives
    7745 Forest Hills Rd (matching the iExit listing; Census match) and the
    8 PM times that the waiting flyer lacked, so Oct 30 and Oct 31 are
    published along with Nov 6, 13 and 25; the needs-review entry is closed
    (the flyer's move out of `waiting/` is pending, see needs-review). Bingo and paint parties left out.
  - **Rock-A-Bago**: seven bands Nov 6 – Dec 19 plus a Dec 18 karaoke night
    (the event is named for the host; no name stored). Fast Lane's event says
    "Rock-A-Bago Lounge" with no address; read as the same bar. The Nov 19
    male revue is out of scope. Robert Dean (Oct 24) flyer was past.
  - **Grand Avenue Pub, Beloit**: the November 2026 calendar image doesn't
    name the venue, but the first-Sunday 2 PM Jack Farina Big Band slot,
    Sunday meat raffles and Thursday bingo match Gazette and Beloit Daily
    News listings for the pub, so it's published (13 shows). Bingo, meat
    raffles, drink specials left out. The image's right edge is cropped;
    Saturday names (Shuffle This, Stereo Type, Soul 2 Soul) are read as
    shown. "Stereo Type" is linked to the existing Stereotype; "Synergy" got
    its own record rather than being merged with The Synergy Band (R&B, Hard
    Rock), since nothing says they're the same. DJ Proper (Nov 25) is a `dj`
    show.
  - **Cahoots Rockford** (new venue, 314 Prairie St per its flyer and
    Facebook events; early press gave 505 N Madison for the same building
    project; Census match on Prairie St): Decades of Rock, Nov 7, one listing
    with set times (3/6/9 PM); ticket link is only a QR code, not read.
    Karaoke Nov 14 (free, all ages, per the event) and Dec 11 (cover unknown:
    the screenshot cuts off before the price line), both 7–10 PM.
  - **Buster's Bar & Grill, Loves Park** (new venue, 7113 N Alpine Rd from
    Yelp/My Rockford Guide; Census match): Acoustic Reverie, Nov 7, 7–10 PM.
    No year on the flyer; the next Nov 7 is 2026. Two copies of the flyer.
  - **No change**: Hot Rod Nellie's paste (all already listed; Holly still
    open, file in `waiting/`), Pablo & the Rhythmix flyer (already listed),
    Benny's @ Nest paste (already listed).
- **Home page split into Today / Later this week / Coming up (user request,
  2026-10-26).** Top section is "Today" before 5 PM and "Tonight" from 5 PM,
  with the date, and lists only that night. A night runs until 4 AM: shows
  starting before 4 AM count as the previous night, and a visitor at 1 AM
  still sees last night. Nothing listed → says so and links the next night
  that has events. Second section is tomorrow through Sunday ("Later this
  week"), or the next 7 days on Saturday and Sunday so it's never a single
  day. Third is "Coming up": the next ~8 one-off shows (whole days; weekly
  nights are left to "Every week"), then a calendar link. The daily build
  runs about 3 AM and is read all day, so the build sorts by its own
  calendar date and an inline script re-sorts by the visitor's Chicago night
  on load (rules shared in `src/lib/shows.ts`: `nightOf`, `laterWindow`,
  `dayPart`). The page carries the previous night and spare days, hidden, for
  that. The day strip's first chip follows the same Today/Tonight label.
  Date picker and type filters moved below Coming up so Today and Later sit
  together.
- **Footer social icons (user request, 2026-10-26).** "Follow us" text
  replaced by Facebook "f" and Instagram glyphs as inline SVG (Font Awesome
  Free brand icons, CC BY 4.0, credited in `Base.astro`), text colour with
  accent on hover, 44px tap targets, `aria-label`s and `rel="me"`. Not added
  to the header: at 360px the wordmark row already holds "Submit a show", and
  two more 44px targets would crowd it.
- **/submit page (user request, 2026-10-26).** Who it's for, what to send,
  a mailto button (subject "Show submission", body template with the
  fields), the 815-area-only and start-time-required rules. "Submit a show"
  is a pill in the header on every page (beside the wordmark on phones, after
  the nav on wide screens). Footer and About links point to /submit; it's in
  the sitemap. No form backend.
- **Review of the 2026-10-26 unattended run (0687c84).** Checked all 42 show
  files against their sources (Best Dam Bar, Rock-A-Bago and Neighbors
  event lists; Grand Avenue November calendar; Cahoots flyer and two event
  screenshots; Buster's flyer). Every date, start/end time, venue and act
  matches, weekdays agree with the year, and there are no duplicates of
  existing listings (same venue and date, or same act and date). The four new
  venues re-geocode to the same Census coordinates. Jack Farina Big Band's
  Beloit hometown is supported by the Beloit Daily News; Farina himself died
  in Feb 2024 per the same paper, but the pub's 2026 calendar still lists the
  band, so the listing stands. One unsupported detail removed (Buster's
  "video gaming and a patio"). The cropped Grand Avenue names and the
  Synergy/Stereotype calls moved to needs-review.
- **Trust fields on listings (user request, 2026-10-26).** Every show and
  recurring rule now has `checked` (date last compared with its source) and
  `source.kind` (`venue`, `artist`, `presenter`, `roundup`) when it has a URL,
  plus optional `source.also` for other postings of the same event. The site
  links the closest source (anything over a roundup); with no URL it falls
  back to the venue's website, labelled "Venue: …". Existing files were
  backfilled with `checked` = the date of their last commit, which is a lower
  bound (the 2026-10-26 review checked more than it changed). Ingested Hard
  Rock shows get `checked` when written, and `data/ingest/checked.json` holds
  each adapter's last clean run so unchanged shows still read as checked that
  day; the daily bot will commit that file each day. Each card has a small
  "source · Report a change" line (the checked date is on show pages only;
  the user dropped it from cards the same day); the report link is a
  mailto to shows@815live.com naming the listing. Footer: "Shows change;
  check with the venue before heading out." `lineupPartial` adds "more TBA"
  after the line-up.
- **Shifty Boys Unplugged, Best Dam Bar, Oct 30 (user, 2026-10-26).** End time
  11:30 PM, "Acoustic set.", source the Facebook event the user gave (not
  fetched). Kind set to `artist`: Best Dam Bar's list shows two events that
  night, one by the band and one by the bar, and the ID can't be matched
  without opening Facebook.
- **Cahoots Decades of Rock, Nov 7: `lineupPartial` (user, 2026-10-26).** The
  user says the line-up is incomplete. The flyer on file names three acts
  (Dirty Fishnet Stockings 3 PM, That 70s Band 6 PM, Sunset Strip 9 PM), and
  those stay listed.
- **Quiet-night graphic (user request, 2026-10-26).** When tonight has fewer
  than 3 listings, `npm run social:tonight` makes one "Tonight + this week"
  image: tonight on top (or "Nothing listed tonight."), then up to 6 one-off
  shows from the next 7 days, soonest first. It's a rolling window rather
  than "through Saturday", so Saturdays need no special case. Weekly nights
  aren't highlights. Busy nights keep the tonight-only image(s). The caption
  gets a matching "NEXT 7 DAYS" list. With nothing tonight and nothing in the
  week, no image is made.
- **Quiet-night highlights are live shows only (user, 2026-10-26).** The week
  list takes one-off `live-music` and `comedy` shows, and drops anything
  titled as a jam. Karaoke, open mics, trivia and DJ nights never appear
  there, even as one-off dates. Screw City's karaoke stays as dated shows, not
  a weekly rule: the flyer says every other Thursday and its dates aren't
  evenly spaced (11/12 is followed by 12/10).
- **Manual refresh (user request, 2026-10-26 afternoon).** 51 inbox files.
  Published: Whiskey's Roadhouse "Spooktacular Boo Bash" (Oct 30; flyer plus
  the Savage Gentlemen event for times and set order); Splitter's "Metal Night
  8" (Oct 30, fourth band unreadable, `lineupPartial`); Ashton Creek Band at
  Sheila's Daiquiri Lounge (Nov 6); Fozzy's 80's Hair Bands Music Bingo (Oct
  28, filed as `trivia`, since music bingo is a music game like Name That
  Tune) and Halloween DJ party (Oct 31); Rue Marché "Rue-Loween" karaoke (Oct
  30 and 31, 9 PM–2 AM, one-offs); Inscape Midtown Collective holiday boutique
  sets (Magtones Dec 4, Jeff Layng Dec 5); Hotel Goodwin rooftop Halloween
  Zombie Prom DJ night (Oct 31; the screenshot's "Saturday" was taken Mon Oct
  26, so Oct 31); Murphy's weekly Wednesday open mic, 7 PM (featured
  performers are first names only, left out). New venues: Fozzy's Bar & Grill
  (6246 E Riverside Blvd, Loves Park, the 2019 location per Northwest
  Quarterly), Sheila's, Splitter's, Inscape, Hotel Goodwin rooftop; all Census
  geocoded. Mary's Place Oct 30 gained the $10 cover and the cover-set names.
  Re-confirmed and `checked` bumped: Reverend Raven, Mike Owens at Tad's,
  Rollin' Whiskey at Hot Rod Nellie's, Harpo's Revue and Shifty Boys at Best
  Dam Bar, Cahoots Decades of Rock, Broadway Joe's Friday karaoke (9 PM).
  Skipped: past dates (14), out of area (Sterling, Elizabeth, Ottawa,
  Hampshire, Janesville, Chicago area), plain bingo and a joker drawing.
  Highway 20 Brewing turned out to be in Elizabeth (Jo Daviess County), not
  Freeport. Oregon and Freeport shows wait on an area decision.
- **Area rule: about 30 minutes from downtown Rockford (user, 2026-10-26).**
  Freeport, Oregon, Belvidere, Davis, Roscoe and Beloit are in; Sterling,
  Dixon, Ottawa and farther are out. CLAUDE.md and /submit updated. Added the
  Oregon/Freeport Halloween shows: Burn N' Bush at Tipsy Hog (101 S 3rd St,
  address from the Oregon Area Chamber directory), Sheez-It at Chrissy's Corner
  (17 N River Rd, from the city of Oregon's listing; the full band, not the
  Sheez It Duoz acoustic act), The Real Deal at Kings Bar & Grill, Freeport
  (linked to the existing The Real Deal record from Best Dam Bar; same name,
  not otherwise verified). No earlier skipped files were from Freeport or
  Oregon.
- **Maxine's Social, Oct 29–31: listed at doors (user, 2026-10-26).** The flyer
  gives only "doors open at 6 PM", so the three nights are listed at 6 PM with
  the note "Doors 6 PM; start time not announced." Tipsy's Tavern's Halloween
  DJ party is skipped until a time and address turn up.
- **Mary's Place Oct 30: the newer flyer wins (user).** Joie De Vivre dropped
  from the bill.
- **Quiet-night graphic title** now reads "Tonight + Next 7 Days" (user), to
  match its section heading; the caption's first line matches.
- **Grand Avenue Pub blues night moves to Thursdays (user, from Rockford's
  Local Music Scene daily post, 2026-10-26).** Tonight's "Last Monday Night
  Blues with Billy Flynn" (7 PM) is a one-off. The weekly Thursday 7 PM rule
  starts Oct 29 and is titled "Blues Night", the venue's name on its November
  calendar, which also names other acts on Nov 5, 12 and 19 (those one-offs
  take precedence over the rule) and has no Thursday Nov 26 (Thanksgiving,
  added to `skip`). Source kind `roundup` as the user asked; the post has no
  URL on file, so nothing is linked and the cards fall back to the venue's
  website.
- **No visible time zone (user, 2026-10-26).** Readers are local, so "All
  times Central" (home, date, category and this-weekend pages), the "CT" after
  show-page times and the footer's "Listings updated" stamp, and the RSS item
  text are gone. Graphics and captions had none. JSON-LD and the .ics feed
  keep the Chicago offset/TZID so search engines and calendars read times
  correctly. (Cards already dropped "Checked [date]" earlier the same day.)
- **Inbox run (scheduled, 2026-10-26 evening).** 6 files, nothing published.
  Skipped as past: Kurt Karaoke at Rock-A-Bago (Oct 23), Chad Foster at
  Neighbors (Oct 23), Stereotype at Best Dam Bar (Oct 24), The Tom Mac Group at
  Inscape (Oct 24). Skipped as out of scope: Mulligan's pumpkin painting (Oct
  28). Addison Johnson at Boxcars Pub & Grub, Clinton WI (Oct 28) waits on an
  area call, since Clinton is about 30 minutes or more away (see needs-review).
- **Inbox run (scheduled, 2026-10-27).** 8 files. Published: Grand Avenue Pub
  "Spooky Bash" with DJ Audiboi (Sat Oct 31, 9 PM–1 AM, `dj`, new artist);
  Shattered Saloon "Zombie Prom Karaoke" (Thu Oct 29, 8 PM), filed as a one-off
  `karaoke` show that takes precedence over the Thursday open mic & karaoke
  rule that night. Shattered's Oct 30 (Mothman) and Oct 31 (Stereotype) re-confirmed,
  `checked` bumped; its Wed Oct 28 Halloween bingo left out (plain bingo).
  Skipped: Alex Wilson Band at the Uptowner, Milwaukee (out of area); Rusty
  Fox open mic, Sterling (out of area); Stereotype at Best Dam Bar Oct 24
  (past, a second copy). Waiting: Grand Avenue Pub's Fri Oct 30 Mr. Pink (DJ or
  band?), Regal Beagle at "Morts Pub" (no town; maybe Mort's Bar & Grill,
  Freeport), Rascals' Halloween party with The Wolfman (DJ or performer; Loves
  Park address from directories only).
- **Quiet-night graphic heading is now "Coming Up" (user, 2026-10-27).** The
  title reads "Tonight + Coming Up" and the week's section label "Coming up";
  the caption's first line and its list heading ("COMING UP") match. The
  window is still the next 7 days and the cap still 6 shows. The home page's
  weekend "Next 7 days" section label is a different feature and is unchanged.
- **Social captions: no repeated town (user, 2026-10-27).** The town in
  parentheses after a venue (and after the "·" on the image) is left out when
  the venue's name already contains it, so "Benny's Roscoe", not "Benny's
  Roscoe (Roscoe)". Rockford is still never shown. Of the current venues only
  Benny's Roscoe was affected (Cahoots Rockford and Hard Rock Casino Rockford
  are in Rockford). The user also asked for one display name per venue in the
  caption; it already uses each venue's `name` from `data/venues` in both
  sections, and "The Music Box of Rockford" appears nowhere in the data (only
  as DICE's promoter name in docs/venue-sources.md), so nothing changed there.
- **Daily Reel (user, 2026-10-27).** `npm run social:reel` turns the day's
  graphic (page 1 on busy nights; no graphic means no reel) into
  `social/tonight-YYYY-MM-DD.mp4` (1080x1920, H.264 High, yuv420p, 30 fps,
  15 s, `-preset veryfast`, CRF 18) and a short `-reel.txt` caption (the
  post's title line, the site and email, the hashtags). The graphic sits at
  84% on the brand background (#12110f, no bars), centered at (470, 900)
  rather than mid-frame, so at full zoom its content spans x 45–895 and
  y 346–1454: clear of the Reels UI in the right 15% (x > 918) and bottom 20%
  (y > 1536). Zoom is linear 100→108% over all 450 frames, with 0.6 s fades in
  and out to the background color. Frames are drawn by resvg with a
  fractional transform and piped to ffmpeg: zoompan, even on a 4x canvas,
  jittered by up to 1.5 px between frames; the resvg version measured smooth
  (under 0.1 px off the curve, lossless). Audio is
  `~/815live-sources/audio/reel.m4a`, outside the repo because it's the user's
  own recording and the repo is public; missing means a silent video. That
  file is 1:12–1:27 of the user's track "Chirp", with a 0.3 s fade in (no
  click at the cut) and a 1.5 s fade out, two-pass loudnorm to -14 LUFS
  (linear gain, so the fades keep their shape), AAC 192k; the generator
  copies it in as-is. Music is never
  downloaded. The 9 AM / 5 PM timer script (`~/.local/bin/815live-inbox.sh`)
  runs it right after the graphic; a reel failure is noted in the
  notification but doesn't fail the run. `/social/` was already gitignored,
  so videos are never committed.
- **Event image in JSON-LD is the site card (2026-10-27).** Google recommends
  `image` for Event rich results. Venues have no image field and we never copy
  venue images, so every event uses `/og.png`. `check-jsonld.mjs` now requires
  an absolute `image` on every event.
- **/tonight, /tomorrow and /free (2026-10-27).** "Tonight" and "tomorrow" use
  the build's Chicago date and the 4 AM night rule (a 1 AM set is part of the
  night before), like the home page. The daily workflow already rebuilds every
  day at 08:17 UTC (deploy hook when data is unchanged), so no new cron is
  needed; a hidden note links to the right /date page if a build is missed.
  "Free" means `cover` null or 0; an omitted (unknown) cover isn't claimed as
  free. Weekly nights appear only for the next 7 days, as on the home page.
- **robots.txt blocks AI training crawlers only (user, 2026-10-27).** GPTBot,
  CCBot, Google-Extended, ClaudeBot, Bytespider, Meta-ExternalAgent are
  disallowed; search and user-initiated agents stay allowed.
- **Ingest: Crawl-delay honored, dry run, hand-entered shows win (2026-10-27).**
  `http.ts` waits the site's Crawl-delay between requests (Mendelssohn sets
  60 s). `run.ts --dry-run` prints each show it would add, change or delete
  and writes nothing. When a hand-entered show exists at the same venue on the
  same date, an adapter leaves it alone and logs any time mismatch, rather
  than adopting it as the Hard Rock adapter does by id. Adapters match
  performer names against data/artists (ignoring case, punctuation and a
  leading "The") and log `ASK` when a new name shares its first two words
  with an existing act.
- **Tiered prices (2026-10-27).** Where a venue lists advance, door and
  student prices, `cover` is the advance (lowest general) price and the full
  line goes in notes ("Tickets: $20 In Advance / $25 At the Door / $6
  Student.").
- **Music Box stays manual (2026-10-27).** Re-checked: the venue's own API
  (api.themusicboxrockford.com) has no events endpoint; listings come only
  from the DICE widget. DICE's partner API has no robots.txt but needs the
  widget's partner key, which was issued to the venue for its site, and every
  other DICE host disallows ClaudeBot/anthropic-ai with `ai-train=no`. Not
  automated without permission from the venue or DICE.
- **New adapters (2026-10-27).** `mendelssohn-pac` (Event Organiser iCal +
  event pages), `rpl-nordlof` (Communico iCal, Nordlof Center only, keyword
  music filter), `inscape-collective` (Wix event sitemap + Event JSON-LD).
  Details and fallbacks are in each adapter's header and in venue-sources.md.
  The daily workflow's timeout went from 15 to 25 minutes because the
  Mendelssohn crawl delay makes its first run about 7 minutes.
- **Palace Wine Bar (user, 2026-10-27).** Venue added (202 N Main St, from the
  bar's site; Census coordinates). Every item came from the bar's own
  calendar page (palacewinebar.com/calendar): weekly "Downtown After Dark"
  (Fri 8:30–10:30 PM, jazz) and "Local Sounds" (Sat 7–9 PM), each held every
  week from late July through Oct 24, are recurring rules; Halloween Eve with
  The Vintage Beau (Fri Oct 30, 8:30–10:30) and Halloween Night with DJ Rated
  AG (Sat Oct 31, 8–11, `dj`, DJ as the billed act) are one-offs and replace
  that week's series nights through the usual 2-hour dedupe. No cover stated.
  Comedy and poetry nights there aren't regular enough to add. Abreo stays
  out until there's a flyer or post for "Dive Bar Live" (its site 403s).
- **Mary's Market Roscoe (user, 2026-10-27).** Venue added (4866 Bluestem Rd,
  Census). Weekly Thursday "Live Music at Mary's", 5:30–7:30 PM, skipping
  Nov 26 (closed) and Dec 24/31 ("Holiday Hours", see needs-review). Named
  performers through Dec 17 are one-offs; Clark Kelly and Emilio Salinas
  reuse existing artists. Dec 10 is titled "Christmas Jazz".
- **Trinadora and the Abram Collier Nonet (user, 2026-10-27).** Trinadora
  (also billed "Trinadora Rocks") is a performer: artist added and the
  Inscape Halloween Party (Sat Oct 31, 2–4 PM) hand-entered with them, so the
  adapter leaves it alone. The Abram Collier Nonet is a separate act from the
  Quintet; the adapter created it and it was filled in (jazz, Chicago).
- **Recurring horizon: 8 weeks (user, 2026-10-27).** Weekly rules are
  expanded only 8 weeks out from the build's Chicago date
  (`RECURRING_HORIZON_WEEKS` in src/lib/data.ts, the one place to change it):
  at most 8 dated listings per rule, all within the next 56 days, in pages,
  the sitemap, iCal and RSS. Before this it was 9 weeks (to cover all 60 date
  pages). The daily build moves the window forward. Dated one-offs (adapters
  and hand-entered shows) are not limited, so date pages 57–60 list one-offs
  only. No show files had to go: everything dated past the horizon is a
  one-off with a named act. Build tests that rely on weekly rules now build
  against tests/fixtures/data (`SITE_DATA`) instead of real listings.
- **Every "today" is America/Chicago (user, 2026-10-27).** Cloudflare and
  GitHub Actions build in UTC, so no page uses the host clock's date. "Today"
  is always `chicagoDate(NOW)` (src/lib/time.ts) at build time, and
  `nowNight` (Chicago, 4 AM rule) in the browser. That covers /tonight,
  /tomorrow, /this-weekend, the home page, the calendar, date pages and the
  sitemap's /date/ URLs (both from `datePageDates()`), iCal and RSS, and
  ingest's `today`. Calendar arithmetic on dates stays timezone-free (UTC
  noon/midnight on date strings). A build test pins 02:00 UTC (9 PM the
  previous day in Chicago) and checks every one of these uses the Chicago
  date.
- **Date pages end at the recurring horizon (user, 2026-10-27).**
  `DATE_PAGE_DAYS` is now `RECURRING_HORIZON_WEEKS * 7` (56, was 60), so no
  date page is missing its weekly nights. The sitemap, calendar, date picker,
  day strip, prev/next links and day-heading links all come from the same
  window and stop there. Shows beyond it keep their own show pages.
- **4 AM Chicago rebuild Worker (user, 2026-10-27).** GitHub's scheduled
  ingest has been starting 5–7 hours late (8–10 AM Chicago), and a failed
  test or build skips the rebuild. `workers/daily-rebuild/` is a cron-only
  Cloudflare Worker (crons 09:05 and 10:05 UTC; it posts only on the one that
  is 4 AM in Chicago, so CDT uses 09:05 and CST 10:05) that POSTs the Pages
  production deploy hook, rebuilding main as it is. The hook URL is the
  Worker secret `DEPLOY_HOOK_URL`, never in the repo; no fetch handler and
  `workers_dev = false`, so it has no public URL. The user deploys it by hand
  (commands in its README); the GitHub workflow is unchanged.
- **Inbox run (scheduled, 2026-10-27 afternoon).** 11 files. Published:
  Sheila's Daiquiri Lounge "Thirsty Thursday Karaoke", a weekly rule (Thu
  7–11 PM, from the bar's own "Every Thursday" flyer; host names and phone
  numbers left out), which closes the Sheila's karaoke tip in needs-review;
  Sheila's Halloween Costume Party with DJ Solow Dolo (Sat Oct 31, 8 PM–midnight,
  `dj`, new artist). From Stereotype's own dates post (weekdays all match
  2026): Benny's @ Nest (Sat Nov 21, 7 PM, stuffed animal drive) and
  "Blackout Wednesday" at Splitter's inside Park Lanes (Nov 25, 8 PM). The
  post's "Shattered Bar Loves Park" is read as Shattered Saloon. It also
  confirms the band behind Grand Avenue's cropped Nov 14 "Stereo Type" (it
  calls the night Emo Night, now the title), so that needs-review item is
  closed. Re-confirmed and `checked` bumped: Stereotype at Shattered Oct 31,
  Reverend Raven at the Nordlof Oct 28 (band's event: 6 PM, doors 5), Rue
  Marché karaoke Oct 30–31. Skipped (out of area): open jam at Red's on 7th,
  Delavan WI; El Lobo Acoustic Experience at Studio Winery, Lake Geneva WI.
  Waiting: Stereotype's HydeOut Bar (no location), Whiskey's Dec 12 and
  Shattered Dec 31 dates (no times); Sensations at Grand Avenue Tue Oct 27
  (no time); Rockton Inn "Hard Dance Halloween" ("This Saturday", undated);
  Buchanan St Pub Halloween party (no entertainment named); Polly Says at
  Genoa Veterans Home (Genoa is borderline on distance).
- **Internal links to /tonight, /tomorrow and /free (2026-10-27).** The
  header's "Tonight" now goes to /tonight; the home link is the wordmark.
  "Tomorrow" didn't fit the header: on phones the nav already needed 339px
  of a 313–328px row (360–375px screens), and Tomorrow made it 427px, pushing
  Venues and Artists off-screen. It goes on the home page instead: a link row
  under the day strip (Tonight's full list, Tomorrow, This weekend, Free
  shows), and the strip's own Tomorrow chip. One rule (`dayHref` in
  src/lib/data.ts) sends links to the build's today and tomorrow to /tonight
  and /tomorrow and every other day to its date page. It applies to the day
  strip, the home page's night headings and "Next up". Base's inline script
  repeats it with `data-day-link`: on a page older than the visitor's night,
  /tonight would be stale too, so every day link falls back to its date page.
  "Free" is the last chip in the category filter row (always shown, since
  /free always exists), and /free shows the row with Free selected. The
  pages aren't near-duplicates. The home page is "815live: Live music in
  Rockford, IL" with h1 "Tonight in the 815" and covers the week, coming up
  and weekly nights. /tonight is "Live Music in Rockford Tonight" with h1
  "Live music in Rockford tonight" and covers only tonight. Date pages keep
  "Live music in Rockford on <day>" and the date as h1. So no canonical
  changes. /date/<today> keeps a self-canonical instead of pointing to
  /tonight, because that canonical would flip every day on a static page
  (Google tends to ignore unstable canonicals). It would also hide the date
  page on the one day "Rockford music October 31" searches matter most.
  Today's and tomorrow's date pages link to /tonight and /tomorrow instead,
  so internal links favor the landing pages. Past shows are dropped from the
  sitemap: their pages stay up for old links, but no listing links to them.
  `tests/build.e2e.ts` fails if any sitemap URL has no plain `<a href>` from
  another page; it found exactly those past shows.
- **Other events are a side door; music stays the core (user, 2026-10-27).**
  No new field: the `category` decides music vs. other (`src/lib/categories.ts`),
  so the two can't disagree. Music is `live-music`, `dj` and `open-mic` (music
  open stages); other is `trivia`, `bingo` (new), `karaoke`, `comedy` and
  `other` (new catch-all, e.g. a poetry open mic). Weekly rules already handle
  repeating nights. Per the user, games are other even when musical: Fozzy's
  "Music Bingo" moved from `trivia` to `bingo`, and Name That Tune stays `trivia`.
  Shattered's "Open Mic & Karaoke" and Maxine's unspecified open mic stay music
  `open-mic` as before and are flagged in needs-review instead of re-filed by guess.
  - Pages. The home page, /tonight, /tomorrow, date pages and /free list
    music first, then an "Also happening" (or "Also free") block. If there's no
    music, the page says "No live music listed" and shows the other events
    below. On the home page only Tonight shows a night's other events: a night
    with no music is left out of Later this week and Coming up, "Next up" skips
    to the next music night, and "Every week" splits into music then "Also
    every week".
  - The filter row is All, the music categories, Free, then a dashed "Other
    events" chip linking to the new /other-events. That page and the other
    category pages add a second row (Trivia, Bingo, Karaoke, Comedy). At 360px
    the main row wraps to two lines (checked by screenshot). 'other' has no
    page of its own.
  - /trivia is now "Trivia nights in Rockford, IL" (was music trivia). /bingo
    is new. /karaoke and /comedy titles are unchanged, as are every music
    page's titles and canonicals. Empty category pages stay noindexed and out
    of the sitemap. Category pages are linked from /other-events and every
    "Also happening" block, not the header.
  - JSON-LD: `MusicEvent` for music (open mics included, previously `Event`),
    `ComedyEvent` for comedy, `SocialEvent` for trivia, bingo and karaoke,
    `Event` for other. Bands are performers only on music; comedians become
    `Person`; trivia and karaoke hosts aren't listed as performers.
    check-jsonld rejects a `MusicGroup` performer on a non-music event.
  - Social graphic (replaced 2026-10-28, see "Tonight graphic lists every
    category" below): busy nights are music only. On quiet nights (under 3
    music listings) other events fill whatever room the music and the week
    leave, at the bottom under a muted "Also tonight" in smaller rows. If they
    don't fit, the last row reads "+ N more on 815live.com". The caption lists
    them last. Coming-up highlights are live music only; comedy was dropped.
  - Ingestion: `scripts/ingest/lib/classify.ts` returns a category or a
    question. Inscape and Hard Rock use it, and CLAUDE.md carries the same
    rules for inbox runs, where a question goes to needs-review.
- **Show page titles: time, then stage, only on collisions (user, 2026-10-27).**
  Same act, venue and day happens with two sets (Music Box early and late) and
  with Hard Rock's two stages, and those pages shared a `<title>`. Colliding
  indexable pages now add their Chicago start time ("…, Friday, November 27,
  9 PM"), and their stage too if the times also match ("…, 8 PM, Main stage",
  from the "On the X stage." note; the description names the stage as well).
  `og:title` uses the same string. All other titles are byte-for-byte
  unchanged; URLs, canonicals, the sitemap and robots.txt didn't change. In a
  pinned before/after build, 8 titles changed (4 pairs), all resolved by time.
  `showPageTitles()` in src/lib/data.ts. A build test fails if two indexable
  pages share a title or meta description, on real and fixture data.
- **Inbox run (scheduled, 2026-10-28 morning).** 5 Facebook screenshots, no
  new listings. Re-confirmed: Cahoots "Decades of Rock" Sat Nov 7 (same flyer,
  reposted by Rockford's Local Music Scene; `checked` bumped) and The Stevee
  Nix at Hard Rock Sat Nov 7, 9 PM (a RAWLE share calling it "Farewell show 1
  of 2"; the record is the Hard Rock adapter's, so it's left to the bot).
  Skipped: The Spins at Danny's on Douglas, Elgin (out of area); Highway 20
  Brewing's open mic and Cowboy Neil posts (Elizabeth, out of area, as on
  10-26); Crazy Times Pub & Grub's weekly specials board (its only listable
  item, Tue 10/27 bingo at 6:30, is past; the rest is food, a meat raffle, a
  joker drawing and a pub crawl). The board doesn't say the bingo is weekly;
  if it is, it could become a `bingo` rule. Waiting: a cropped Crossroads
  Blues Society post for Fri Oct 30 (see needs-review). This run couldn't
  switch to `main` (switching branches needs approval), so it was committed
  on `other-events` and not pushed.
- **Daily job order (user, 2026-10-28).** `~/.local/bin/815live-inbox.sh`
  (timer `815live-inbox.timer`, 9 AM and 5 PM) runs in this fixed order
  (step 0, the branch guard, was added later the same day; see "Daily job runs
  only on a clean main" below):
  1. Inbox: `claude -p "process the inbox"` (skipped when the inbox is
     empty), retried on a non-zero exit. The run commits its own changes.
  2. Gate: `npm run social:tonight` runs only if step 1 finished (claude
     exited 0, or there was nothing to do) and its work is committed
     (`git status --porcelain -- data docs` is empty). Otherwise the graphic
     and reel are skipped, today's existing files are left alone, and a
     critical notification says why. A file left in the inbox after a
     successful, committed run is still reported but doesn't block it.
  3. `git pull --rebase` (best effort, for the ingest bot's commits), then
     `npm run social:tonight`, regenerated from scratch (today's PNGs and
     caption are deleted first). This is the last step that reads listing
     data, so nothing that changes listings runs after it.
  4. `npm run social:reel`, which only reads the graphic and caption from
     step 3 (it has to come after it), then the notification.
  The gate applies to the 5 PM run too. Keep this order if the script changes;
  an uncommitted edit in `data/` or `docs/` now blocks the day's graphic.
- **Tonight graphic lists every category (user, 2026-10-28).** Karaoke,
  trivia and bingo were on /tonight but missing from the graphic, which showed
  other events only on quiet nights, in small muted rows that no longer fit
  once the week list was full. Now `npm run social:tonight` uses the same
  night as /tonight (the 4 AM rule, recurring dedupe) and shows all of it,
  grouped by category in `CATEGORIES` order: live music, DJ, open mic, then
  trivia, bingo, karaoke, comedy, other events. Other events use full-size
  rows under their own category labels, not "Also tonight", and the caption
  lists every one. Checked against the build for Oct 28 to Nov 7: same
  number of listings each night.
  - Room: music always fits (busy nights still spill onto more images).
    Other events take the room left on the last image. When they don't fit,
    rows are dropped karaoke first, then trivia, bingo, other, comedy (latest
    start first within each), and a "+ N more at 815live.com" line is added.
    Text never shrinks. The last music row leaves room under it for that
    line, so it can move to a new image instead of crowding the line out (Oct
    30: 3 images, all three karaoke nights shown).
  - Quiet nights (under 3 music listings): tonight comes first, all
    categories, then "Coming up" in whatever room is left. If none is left,
    the header reads "Tonight in the 815" instead of "+ Coming up". The
    coming-up list keeps its exclusions: one-off live music only, no weekly
    nights, open mics, jams or DJs.
  - Titles wrap to two lines instead of being cut off ("Reverend Raven & the
    Chain Smokin' Altar Boys"). Rows with a wrapped title are 48 px taller.
    satori measures each title (`measure()` in scripts/social/lib.mjs), so
    pagination knows the real height. Past two lines the title ends in an
    ellipsis (`lineClamp`). The venue line still truncates on one line.
  - Section labels are the category names from `CATEGORY_LABEL` ("Trivia",
    "Bingo", "Karaoke"). Music trivia and music bingo show under Trivia and
    Bingo, as on the site.
- **Daily job runs only on a clean main (user, 2026-10-28).** The morning
  inbox run committed its listings on `other-events`, where the site never
  sees them, because the repo had been left on that branch. Before the inbox
  step, `~/.local/bin/815live-inbox.sh` now checks that the repo is on `main`
  with a clean tree. If not, it skips the whole run (no inbox, no graphic, no
  reel) and sends a critical notification naming the current branch, logged
  in `runs.log`. "Clean" means no changes to tracked files and no untracked
  files in `data/` or `docs/`. Untracked files elsewhere (e.g. a stray
  `.patch` at the root) don't block it. After fixing, rerun with
  `systemctl --user start 815live-inbox.service`.
  - Same day: `other-events` (non-music events, show title disambiguation,
    the tonight graphic changes, the 10-28 inbox run) was finished (tests and
    build passing, no TODOs) and went to `main` in full. The script's
    `git pull --rebase` before the graphic linearized the local merge commit,
    so `main` ended up as a fast-forward to `other-events` (same commits,
    same tree). Any unpushed local merge commit will be flattened the same way.
- **Three calls from the user (2026-10-28).**
  - Open mics at Shattered Saloon (its Thursday "Open Mic & Karaoke Night")
    and Maxine's Social are music: `open-mic`, under Open mic like Murphy's.
    Both were already filed that way pending this answer, so no listing
    changed. The two needs-review items are closed, and CLAUDE.md says not to
    flag them again.
  - Crossroads Blues Society: only their 815-area events are listed (the
    usual coverage rule, Oregon and Freeport included); out-of-area ones are
    skipped. The pending Fri Oct 30 post (hosts Paul Prue and Peter Chase)
    is neither added nor skipped. The screenshot cuts off the venue,
    Crossroads' site loads its events with JavaScript (not readable),
    and a web search found nothing. It stays in `waiting/`, with the rule
    noted in needs-review. Added to CLAUDE.md for inbox runs.
  - Tonight graphic labels: joining artist names with "+" ("The Forty Twos +
    King Falcon") is intentional, even where the site shows an event title
    ("The Forty Twos with King Falcon"). Not a mismatch to fix.
- **Inbox run (scheduled, 2026-10-28 evening).** 16 files (one an exact
  duplicate of another, filed next to it in the Maxine's folder). Published: Mustang's Bar & Grill, South
  Beloit (new venue, 482 Gardner St, from local event listings that agree;
  Census geocoded), "Spooky Movies Trivia" Wed Oct 28, 6:30 PM, a one-off
  `trivia` show. The flyer says "the game always starts at 6:30", but not that
  it's weekly, so no rule; the host company is left out. Mulligan's
  "Helloween" Fri Oct 30 updated from the full flyer: music 7 PM (was 6, the
  door time, now in notes), with Reckless Redemption (new artist), Faith In
  Vain and Lights Out Alaska; Blood & Bone Burlesque named in notes, not as a
  music act; "bring a non-perishable item" left out (no cover stated).
  Re-confirmed, `checked` bumped: Sheez-It at Chrissy's Corner (Oct 31),
  End Fight Scene at Maxine's (Oct 31; still no start time), Murphy's
  Wednesday open mic, Whiskey's Wednesday karaoke. Skipped: Wisconsin Comedy
  Takeover at the Rusty Fox, Sterling, and HitWave 80's at Sundance Saloon,
  Mundelein (out of area); Durand's Halloween on the Square (kids' parade and
  trunk-or-treat); Hot Rod Nellie's Witch's Night Out (costume contest, left
  out on 10-25 too) and blind-draw darts tournament (like the 9-ball
  tournament); the Thanksgiving Eve bar crawl (a bus between bars, no
  entertainment). Waiting: Regal Beagle at "Morts Pub" (second copy, still no
  town) and Rascal's "Bingo for a Cause" Nov 19 (venue unconfirmed, as for
  its Halloween party).
- **Inbox run (scheduled, 2026-10-29).** 15 files. Published: On The Rocks
  (new artist) at Splitter's, Sat Oct 31, 8 PM–midnight (closes that part
  of the Splitter's needs-review item); Marco's Slots (new venue, 7164
  Cherryvale N Blvd, Rockford, from the event page; the Census geocoder only
  matched it as "7164 N Cherryvale Mall Dr", the same block near the mall)
  "Halloween Bangaroo 4", Sat Oct 31, 8 PM, as `dj` (the DJ isn't named);
  Valley Tap, German Valley (new venue, 45 Church St from the bar's own
  flyer, Census geocoded; about 25 minutes west of Rockford, so in area)
  Halloween karaoke Fri Oct 30, 9 PM–midnight (DJ name left out); Whiskey's
  Roadhouse first-Friday open stage Nov 6 and Dec 4, 7:30 PM, `open-mic`
  (PA, drums and bass amp provided, so it's for musicians). The host band
  and the featured act ("12-& lightning", name unclear) are left off.
  Re-confirmed, `checked` bumped: Gang of Martians at the Music Box,
  Rollin' Whiskey at Hot Rod Nellie's and Stereotype at Shattered (Oct 31;
  the last two gained an 8 PM–midnight end time), Murphy's Wednesday open
  mic. Skipped: The Hurricane Project at Johnny's Blitz, Westmont (out of
  area); the Rusty Fox open mic (the Rusty Fox is in Sterling, out of area,
  as on 10-28); The Groove Hotel's band page (no upcoming dates). Waiting:
  Mullarkey's Pistol Whip (no town; the only match is Mount Morris, borderline),
  Mustang's Halloween DJ (no time), On A Roll's open mic (kind not stated),
  Trifecta Trio at Hidden Creek Estates (not a known public venue).
- **Inbox run (scheduled, 2026-10-30).** 7 files. Published: Mister Pink's
  Halloween Show at Grand Avenue Pub, Fri Oct 30, 8 PM–midnight, as
  `live-music` (new artist). The Facebook event's cover photo shows a
  five-piece group, one in a drumsticks shirt, so it's a band, not a DJ.
  That closes the 10-27 Mr. Pink item; the costume-contest prizes are left
  out. The Synergy Band's 2026 schedule graphic and Grand Ave flyer: Sheila's
  Daiquiri Lounge Nov 21 and Dec 12, Screw City Tavern Dec 5 (all 8:30 PM),
  and "Inscape, Rockford" Dec 19, 8 PM, read as Inscape Midtown Collective,
  the only Inscape in Rockford. The Nov 13 Grand Ave show ("Synergy" on the
  pub's cropped calendar) is the same act per the band's own flyer, so it now
  points to `the-synergy-band`. Hard Rock's Nov 28 (adapter-owned) matches.
  "Mothman" renamed to Mothmen (slug `mothmen`): a hand-drawn "Mothmen at
  Shattered, Oct 30th 2026, 8:00 PM" flyer makes two sources against one.
  Re-confirmed, `checked` bumped: Gang of Martians at the Music Box Oct 31
  (gained an 8 PM–midnight end time; still free). Waiting: the Lyran Society
  fish fry with Blind Eye Willis (members-and-friends event, no address),
  New Mill Tap's Halloween karaoke (no date shown), and The Synergy Band's
  Jul 9, 2027 Music on Chicago in Freeport (no location). Nothing skipped.
- **Inbox run (scheduled, 2026-10-30 afternoon).** 5 files. Published: DJ Dez
  (new artist) at Tad's on the Rock, "Halloween Neon Creepy Carnival Party",
  Fri Oct 30, 9 PM–2 AM, as `dj` (the bartender, drink specials and
  costume-contest prizes are left out). Re-confirmed, `checked` bumped:
  Stereotype's Emo Night at Grand Avenue Pub, Nov 14, 8 PM–midnight (band's
  own post). Skipped: "Keys for Kids" dueling pianos at the Sandwich Moose
  Lodge, Sandwich IL (out of area); Brass From The Past at McCormick Place,
  Chicago, Oct 29 (out of area and past). Waiting: a third copy of the Regal
  Beagle "Morts Pub" flyer (still no town).
- **Inbox run (scheduled, 2026-10-31).** 2 files. Published: Katie's Cup
  (new venue, 504 7th St, Rockford, Census-geocoded) Acoustic Open Mic,
  first Thursdays 7–8:30 PM, Sept 2026–May 2027 per the flyer in the
  Facebook event screenshot. `open-mic` because the flyer says acoustic,
  with sound and an acoustic guitar provided. Recurring rules are weekly
  only, so the seven remaining dates (Nov 5, Dec 3, Jan 7, Feb 4, Mar 4,
  Apr 1, May 6; weekdays checked) are separate show files. Host names left
  out. Waiting: New Mill Tap "Open Mic Open Jam" with Monarch Blues Band
  (flyer says only "Friday", no date). Nothing skipped.
- **Multi-page Reel (user, 2026-10-31).** On busy nights `npm run
  social:reel` now uses every page of the graphic (`tonight-DATE-1.png`,
  `-2`, ... in order) instead of page 1 only: 7.5 s per page (4 pages = 30 s),
  capped at 30 s, so more than 4 pages split the 30 s evenly (whole frames per
  page, so 7 pages come to 29.9 s). Each page fades in from and out to the
  brand background over 0.5 s (drawn as image opacity per frame, the same
  blend as ffmpeg's fade to a color; the first and last frame of each page are
  pure background) and zooms 100→105% linearly from its own start, on the
  same 84% scale and (470, 900) center, so it stays inside the 108% safe box.
  Same encode as before (1080x1920, H.264 High, yuv420p, 30 fps,
  `-preset veryfast`, CRF 18). A single page is unchanged (15 s, 108%, 0.6 s
  fades, `reel.m4a` copied); checked byte-identical against the old script.
  Audio for multi-page reels is `~/815live-sources/audio/reel-30s.flac`: 30 s
  of "Chirp" from the same 1:12 start, 0.3 s fade in, two-pass loudnorm to
  -14 LUFS (linear gain; -13.9 LUFS, peak -3.3 dBFS), no fade out. The reel
  trims it to the video length and adds a 2 s fade out (AAC 192k). If it's
  shorter than the video, the run fails with a message instead of looping.
  Timing lives in `scripts/social/reel-timing.mjs`, tested in
  `tests/reel.test.ts`.
- **Venue tags in the social captions (user, 2026-10-31).** Venues carry
  `social: { ig, fb, verified, large }`; only verified handles are used.
  `npm run social:tonight` now writes the Instagram caption
  (`tonight-DATE.txt`, still the file the Reel reads: verified venues as
  @handle on first mention, at most 20, every line "Act at Venue"), the
  Facebook caption (`-fb.txt`: plain names with "@" as before, plus the top 5
  venues to tag by hand) and `-tags.txt` (image tags: handles that didn't fit
  in the caption first, then the rest). Priority: live music, DJ, open mic,
  karaoke, trivia, bingo, comedy, other, Coming Up last; smaller venues before
  `large` ones (Hard Rock, Mendelssohn PAC, Nordlof). Handles were researched
  2026-10-31; `npm run social:handles` lists what's missing or unverified.
  Rules in `scripts/social/venue-tags.mjs`, tested in `tests/venue-tags.test.ts`.
- **Shattered Saloon is now Shattered Bar (user, 2026-10-31).** New owners,
  same address. `name` changed, the old name kept in the new `aliases` field
  (flyers still use it), slug and file stay `shattered-saloon` so links and
  past listings don't break. Its "Shattered Bar Loves Park" Facebook page is
  verified; no Instagram yet. Inbox processing matches venues by name and
  aliases (CLAUDE.md, step 1).
- **Venue tag calls (user, 2026-10-31).** Instagram accepted for Mulligan's
  (@mulligans_of_rockford), Splitter's (@parklanesbowlil, the Park Lanes
  account; Splitter's is inside Park Lanes) and Mendelssohn PAC
  (@mendelssohnpac). Kings' @kings_barandgrill dropped (no city to match).
- **Our Savior's Lutheran Church address (user, 2026-10-31).** 3300 Rural St,
  61107, per the church's own website and Facebook page, replacing 3301
  Corbridge Ln (from a Zeffy ticket page). Census coordinates updated.
- **Facebook tag-by-hand list in its own file (user, 2026-11-01).** The
  "(Tag these venues by hand:)" block moved out of `tonight-DATE-fb.txt`, so
  the Facebook caption pastes as is. The list (same top 5, same order, one
  "Name: page URL" per line) is now `tonight-DATE-fb-tag-by-hand.txt` next
  to `-tags.txt`, empty when no venue has a verified Facebook page. The
  `tonight-DATE` prefix keeps it in the daily job's cleanup.
- **Venue verification per platform (user, 2026-11-01).** `social.verified`
  is replaced by `ig_verified` and `fb_verified`. An Instagram handle is used
  (caption @mention, image tag) only when `ig_verified`; a Facebook Page is
  used (tag-by-hand list) only when `fb_verified`. All 43 venues were migrated
  with their old value on both flags. The Rooftop at Hotel Goodwin: no
  Instagram, `fb_verified: true`, so it shows as plain text on Instagram and
  can still be tagged by hand on Facebook. The handles report lists each
  platform separately (missing or unverified).
- **Inbox run (scheduled, 2026-11-01).** 9 Facebook screenshots; every
  weekday checked against 2026. Published: Shattered Bar's November and
  December flyers (the bar's own), 17 one-offs, Nov 6 to Dec 31, mostly
  8 PM (Wait, What? Nov 7 and Hang Ten Nov 20 at 7 PM; DJ Turn 1 Sat Dec 26,
  9 PM, `dj`). "Followed by DJ" after Wait, What? is a note (DJ not named).
  "Hang 10" is the existing Hang Ten. NYE with Stereotype (Thu Dec 31, 8 PM)
  closes that part of the Stereotype needs-review item. It falls on the
  Thursday open mic & karaoke rule at the same hour, so the usual recurring
  dedupe hides the rule that night. The flyers' "Karaoke & Open Mic Night
  every Thursday" re-confirms the rule (`checked` bumped). 10 new artists.
  Tipsy Hog (Oregon) November: Korey Pepper Nov 14, EJ Kane Nov 25, Mother
  of All Duos Nov 28, all 6–9 PM (new artists). L A Drive (new artist) at
  the Freeport Eagles Club, Fri Nov 6, 6–9 PM: new venue, Fraternal Order of
  Eagles Aerie 679, 1200 W Galena Ave, from the club's own site (no
  robots.txt; it says the club serves "members as well as the general
  public") and the Greater Freeport Partnership directory; Census geocoded.
  Rebel Hearts at Neighbors, Nov 6: added Sheez-It (the flyer's "special
  guests") and the 8–12 end time. Re-confirmed, `checked` bumped: Too Deep
  at Mary's Place, Nov 7, 8 PM. Skipped: Regal Beagle's "Gobble Til You
  Wobble Wednesday" at Riverfront Bar & Grill, Peru IL (out of area; it
  doesn't settle where "Morts Pub" is either). Waiting: Hard Rock's November
  lounge graphic. Two adapter times disagree with it, and the acts the
  adapter doesn't have yet were left to it rather than hand-entered, because
  a guessed file id would become a permanent duplicate (see needs-review).
- **Inbox run (scheduled, 2026-11-02).** 2 Facebook screenshots, no new
  listings. Re-confirmed: Cahoots "Decades of Rock" Sat Nov 7 (same flyer and
  line-up; `checked` bumped, `lineupPartial` kept per the user's 10-26 call)
  and The Stevee Nix at Hard Rock Sat Nov 7, 9 PM ("Farewell show 1 of 2",
  the band's event page; adapter-owned record, left to the bot). Nothing
  skipped or waiting.
- **Inbox run (scheduled, 2026-11-02, second).** 10 files. Added:
  - Los Austeros de Durango with Estilo 815 and Nivel XV at District, Sun
    Nov 8, 4 PM (promoter flyer; "Domingo 8 Noviembre", Nov 8, 2026 is a
    Sunday). Regional Mexican band, club show, so in scope. RSVP phone left
    out. 3 new artists.
  - Grunge Unplugged at Buchanan St Pub, Belvidere, Sat Nov 7, 8 PM (the
    pub's own post). New venue `buchanan-st-pub`: 111 Buchanan St from the
    pub's Oct 31 flyer (see needs-review), Census matched. No website, so no
    `source.url`.
  - "Turkey Day Hangover Show" at The Witches Haven, Rockton, Sat Nov 28:
    six bands, music 6:30 PM, doors 6, $5, all ages (flyer in an 815 music
    scene group post). New venue `the-witches-haven`, 4075 W Rockton Rd from
    the flyer, Census matched. `source.url` is the Facebook event link shown
    in the post (stored, not fetched), kind `presenter`. 6 new artists.
  - Re-confirmed, `checked` bumped: Stefan Hilleshime at Grand Avenue Pub
    Thu Nov 5 (event says the blues night moves from Monday to Thursday from
    Nov 5, matching the rule), McKenna Faith Winters there Fri Nov 6, Too
    Deep at Mary's Place Sat Nov 7, Cahoots Decades of Rock (same flyer as
    the earlier run), Rural On Tap's Saturday karaoke rule.
  - Left out: Hot Rod Nellie's free line-dance lessons (first Wednesday
    monthly, 7 PM), as on 10-25.
  - Waiting: Rural On Tap's November calendar (trivia, bingo, DJ nights with
    no times) and Rascals Bar and Grill's November band line-up (venue still
    unconfirmed). See needs-review.
- **Inbox run (scheduled, 2026-11-03).** 5 Facebook screenshots, no new
  shows. Nov 6 is a Friday and Nov 7 a Saturday in 2026.
  - Music Box "this week" post: Sophie Coyote (new artist) added as special
    guest to Logan Metz, Fri Nov 6, 8 PM. Tue Nov 3 Karaoke & Open Mic got
    `endTime` 22:00 and a sign-up note; the host name in its notes was
    removed (facts-only rule). Its music-or-other call is in needs-review.
    Monday "Industry Night" isn't listed (not an event in scope).
  - Re-confirmed, `checked` bumped: Grunge Unplugged at Buchanan St Pub Nov 7
    (same post as 11-02, here via an 815 music scene share; free pool and
    drink specials left out), the Witches Haven Turkey Day Hangover Nov 28
    (event page says 6 PM, matching doors; music 6:30 per the flyer), and the
    Whiskeys Roadhouse open stage Nov 6 (RAMI group post; note now names the
    featured duo, host band left out).
  - Waiting: That Gurl at Rascals, Sat Nov 7, 8 PM (venue still
    unconfirmed). Nothing skipped.
  - Reviewed by the user the same day, decided from the sources:
    - Music Box Tuesday: the post says "Karaoke & Open Mic Night with
      [host]! 7–10 PM | Sign-ups at 6:30 PM in person or in advance on our
      event page / Come sing, perform, or enjoy the show!", under "THIS WEEK
      AT THE MUSIC BOX!"; the 10-24 venue listing says "KARAOKE/OPEN MIC
      NIGHT". Both name it karaoke and open mic. Shows take one category, and
      neither says the open mic is for musicians, so it stays `karaoke` with
      the venue's title, which names both. Neither source says weekly, so it
      stays as dated shows (Nov 3, Nov 17), not a recurring rule. The
      needs-review item is closed. The host name left in the Nov 17 entry's
      notes was removed (facts-only rule); its `checked` stays 10-24, since
      this week's post doesn't cover Nov 17.
    - Rascals / That Gurl: no town in the post, so it stays held.
    - Music Box Nov 6 cover 15.08: matches the source (the 10-24 venue
      listing: "From$15.08", recorded as X per the Music Box rule). The
      11-03 post gives no cover. Unchanged.

## 2026-11-02: Verified only with a handle

`ig_verified` / `fb_verified` mean a human checked an actual handle. The
2026-11-01 migration had copied the old single flag onto both platforms, so
13 venues with no Instagram handle had `ig_verified: true` and Valley Tap had
`fb_verified: true` with no Facebook page; all were set to false. The venue
schema now rejects a verified flag without its handle. Same day, the last
em-dashes in docs were replaced; the `mdash` entry in
`scripts/ingest/lib/html.ts` stays because it decodes source HTML.

## 2026-11-03: Skipped runs fail loudly

The 9 AM scheduled run processed 5 inbox files but committed nothing, and no
tonight graphic was made, while systemd recorded the run as a success.

- **Cause.** The headless `claude -p` run only has an allowlist of exact
  command prefixes (`Bash(npm test)`, `Bash(git status:*)`, ...). It tried
  `cd ... && npm test`, `PATH=... npm test`, `npm --prefix ... test` and
  `git -C ... status`, all denied, and stopped without trying the plain
  forms (the 11-02 runs hit the same denials but fell back to plain
  `npm test`). The gate then correctly skipped the graphic, but the script
  exited 0.
- **Fix in `~/.local/bin/815live-inbox.sh`.**
  - Every skip now exits 1, so `systemctl --user status 815live-inbox` and
    the journal show a failure: the clean-main guard, an inbox step that
    fails or leaves uncommitted changes, and a failed `social:tonight`. Each
    sends a critical notification titled "815live daily: FAILED" saying what
    was skipped (inbox, graphic, reel) and why, and prints it to stderr.
    A reel failure or "nothing listed tonight" still exits 0.
  - When a later run (usually 5 PM) hits a dirty tree, the guard message
    lists the uncommitted files and names the earlier run that left them,
    instead of only "working tree isn't clean".
  - The unattended prompt now says to run `npm test`, `npm run build` and the
    git commands in their plain form, one per call, with no `cd`/`PATH=`/
    `-C`/`--prefix` (the script already starts in the repo with Node on
    PATH). CLAUDE.md says the same for unattended runs.
  - `STATE` and `REPO` can be overridden (like `INBOX` and `CLAUDE_BIN`)
    so the failure paths can be tested against a scratch clone.
- **Pull before the inbox step (user, 2026-11-03).** The ingest bot's 10:17
  commit got the morning's two commits rejected on push. The script now runs
  `git pull --rebase` right after the clean-main guard, before the inbox
  step, so the headless run starts from origin's tip. If the pull fails
  (offline, auth) or the rebase conflicts, the run is skipped: a conflicted
  rebase is aborted first (repo left as it was), then the script exits 1
  with a critical "815live daily: FAILED" notification and a `RUN SKIPPED`
  line in `runs.log`. The best-effort pull before the graphic stays, for bot
  commits that land during the inbox step.
- **Legends Bar and Grill, Machesney Park (inbox, 2026-11-03).** New venue
  from a Facebook event screenshot (Jim & Manda, Sat Nov 14, 7 PM). The
  flyer's street number was cropped ("…Superior Ave"); 618 Superior Ave,
  61115 comes from two directory listings (Yellow Pages, iExit) and fits the
  flyer and the map pin near Harlem Rd. Census geocoder matched it.
- **Inbox run (scheduled, 2026-11-04 morning).** 6 files. Published: Last
  Call 815 at Benny's @ Nest, Sat Nov 7, 7 PM (Facebook event screenshot
  taken Tue Nov 3 saying "Saturday at 7 PM", so Nov 7). Re-confirmed,
  `checked` bumped: Miles Nielsen & the Rusted Hearts early and late shows
  at the Music Box, Nov 27 (6:30 PM on the event; tickets on the venue
  site); The Real Deal at Best Dam Bar, Nov 25, which gained an 8 PM–midnight
  end time from the band's event (its title "Black Wednesday" left as the
  venue's "Blackout Wednesday"). District's pop-up karaoke was Tue Nov 3,
  already past, so nothing added; filed under the venue. Skipped (out of
  area): Rusty Fox Alehouse's Lord of the Rings trivia (Sterling/Rock
  Falls). Waiting: Harlan Jefferson at Sheila's Daiquiri Lounge Nov 21,
  which overlaps The Synergy Band's listing there.
- **Inbox run (scheduled, 2026-11-04 evening batch).** 33 files (32 Facebook
  screenshots, one flyer); every weekday checked against 2026 (Nov 4 is a
  Wednesday; "Saturday"/"Friday"/"Tomorrow" on screenshots taken Nov 4 read as
  Nov 7, Nov 6, Nov 5).
  - Added: Fozzy's (all from the bar's own events): Pop Princesses Ladies
    Night Music Bingo Wed Nov 4, 7 PM and Pop Royalty Music Bingo Wed Nov 18,
    7 PM (`bingo`, games are other); Disney's Pixar & Pals Trivia Tue Nov 24,
    6 PM; DJ Dez Fri Nov 20 and the Black Wednesday Glow Party Nov 25, VJ
    Eddiemix Sat Nov 21, DJ Visio Fri Nov 27, all 9 PM `dj`. District: Scorpio
    SZN with DJ Tydal Wave, Fri Nov 6, doors 9:30 PM, and a weekly Thursday
    rule "The Hideaway" (DJ Nunu, doors 9:30 PM, the bar's "every Thursday"
    event). The DJ is the act on a DJ night, so the name is kept (as with DJ
    Dez before), stored as the rule's `host`. Rural On Tap: Black Out
    Wednesday, Nov 25, 10 PM, DJ Giovanny (closes that needs-review line).
    Ivy Ford at Screw City Tavern, Sat Nov 7, 8–11 PM (the tavern's post).
    The Shifty Boys Unplugged at Macktown Lounge, South Beloit, Sat Nov 7,
    7–10 PM (the duo's post; FB event link stored, not fetched).
    Naughty Kat Bingo at Rockton Inn, Wed Nov 4, 7 PM (hosts left out).
  - New venues: `macktown-lounge` (1339 Dearborn Ave, South Beloit 61080,
    from the band's post) and `rockton-inn` (102 E Main St, Rockton 61072,
    from the bar's own Oct flyer); both Census matched. 4 new artists.
  - Re-confirmed, `checked` bumped: Shifty Boys at Rock-A-Bago Nov 6 (gained
    8–11 PM end time and the duo's FB event link) and Pistol Pete there Nov 7
    (8 PM–midnight); Harpo's Revue at Best Dam Bar Nov 7 (the event calls it
    "Harpo's Band", 8–11:59 PM); Music Box Nov 6 Logan Metz/Sophie Coyote,
    Nov 13 Six Mile Grove, Dec 3 Pat McCurdy, Dec 4 Steepwater Band; Grand
    Avenue Pub Nov 5 Stefan Hilleshime (and the Thursday blues rule) and Nov
    14 Stereotype; Grunge Unplugged at Buchanan St Pub Nov 7; Shattered's
    November line-up except Nov 7 (see needs-review); Rural On Tap's
    Saturday karaoke rule (Nov 28 "80's Hairband Karaoke", 9 PM).
  - District's "Karaoke for Cash" Thursday post gives no start time (only
    happy hour at 7), so the 9 PM rule is unchanged; host and specials left
    out. Filed under the venue.
  - Skipped: Embers Rise (Battle Creek MI and Ringle WI dates, out of area);
    Screw City's "Justice for Kesha" fundraiser, Nov 6 (benefit party with
    no performer named, out of scope).
  - Waiting: District "Juke Me" Nov 7 (no time), Jon Hayes at the Music Box
    Nov 18 (no time), Pig Minds Black Wednesday (no music time), Rollin'
    Whiskey at Louie's Tap House (Nov 7 vs Dec 7), Shattered's Wait, What?
    time (7 vs 8 PM).

## 2026-11-04: Social archive

- **Past posts move to `social/archive/YYYY-MM/` (user, 2026-11-04).**
  `social/` was filling up with every day's `tonight-YYYY-MM-DD*` files
  (png, captions, reel mp4). `npm run social:archive`
  (`scripts/social/archive.mjs`) moves top-level files whose name starts
  `tonight-YYYY-MM-DD` with a date before today (America/Chicago) into the
  month folder. Today's and future-dated files, the brand images and
  anything not named that way stay in `social/`. Safe to rerun: a name
  already in the month folder is skipped and reported (left in `social/`),
  never overwritten, and nothing is deleted. Tested in
  `tests/social-archive.test.ts`.
- **9 AM run only.** `~/.local/bin/815live-inbox.sh` runs it in step 3 after
  the pull and before `social:tonight`, only when it isn't the evening run.
  A failure is logged and the run carries on. `social:tonight` and
  `social:reel` are unchanged and still read and write today's files at the
  top of `social/`, as does the evening "same as morning" check.
- **No git or .gitignore change.** The whole `/social/` folder is
  gitignored (nothing in it was ever tracked), so there was no history to
  keep with `git mv`, and `social/archive/` is already covered.
- **First run, 2026-11-04.** 50 files (Oct 26 to Nov 3) moved: 29 to
  `archive/2026-10/`, 21 to `archive/2026-11/`. The 2-byte
  `tonight-2026-10-29.txt` (rewritten Oct 31) was archived as is.

## 2026-11-05: Inbox (Palace Wine Bar, Jim & Manda repeat)

- **Mark Malin Trio at Palace Wine Bar, Fri Nov 6.** From the bar's own
  event post (screenshot taken Wed Nov 4, "This Friday at 8:30 PM",
  "Downtown After Dark: Mark Malin Trio", 202 N Main St). One-off show with
  the artist added; it replaces that week's "Downtown After Dark" series
  night through the 2-hour dedupe, like Halloween Eve. The post gives no end
  time or cover, so both are left out.
- **Jim & Manda at Legends, Sat Nov 14.** Jim Thomas's own post repeats the
  date already listed (added 2026-11-03); no time stated, so the existing
  7 PM listing stands and only `checked` was bumped.

## 2026-11-05: Inbox (scheduled, evening batch)

16 files (Facebook screenshots and flyers); weekdays checked against 2026
(Nov 5 is a Thursday, so "Saturday" = Nov 7, "Tomorrow" = Nov 6).

- **Added: John Major at Buchanan St Pub, Fri Nov 6, 6–9 PM.** The pub's own
  "last minute booking" post and flyer (111 Buchanan St, Belvidere). Artist
  `john-major` created. No cover stated, so omitted.
- **Added: Cahoots Comedy Night with Kristen Toomey, Fri Nov 20, 8–10 PM,
  $10 cover** (`comedy`). From the FATS Productions / Cahoots event. The
  event's location line says "101 S Main St", but the flyer itself says
  314 Prairie St, which matches our venue record, so the record stands.
  The comedian goes in the title (no artist record, like other comedy).
- **Re-confirmed, `checked` bumped:** Murphy's Wednesday open mic (7 PM;
  the Nov 4 featured act is past), Shattered's Thursday Open Mic & Karaoke
  (8 PM; open-mic per the 2026-10-28 ruling), Sheila's Thirsty Thursday
  Karaoke (7–11 PM), Katie's Cup first-Thursday acoustic open mic (Nov 5 and
  Dec 3; Sept 2026–May 2027 per the event), Whiskey's first-Friday open stage
  (Nov 6, Dec 4), District's Los Austeros de Durango (Sun Nov 8, doors 4 PM;
  early-bird $20 tickets "this week only" and a truncated Eventbrite link,
  so no cover or ticket link stored), The Witches Haven's Turkey Day Hangover
  Show (Nov 28).
- **Cahoots Decades of Rock (Nov 7): `lineupPartial` removed.** The full
  flyer now shows exactly three sets (Dirty Fishnet Stockings 3 PM, That 70s
  Band 6 PM, Sunset Strip 9 PM); the earlier entry came from a cropped post.
- **Past, nothing added:** Whiskey's Halloween party (Oct 30), filed under
  the venue. Paul Bronson at Hidden Creek Estates, Roscoe (Oct 30): past and
  marked cancelled on the event; moved to `skipped/`.
- **Waiting:** Stereotype at "Hyde Out Bar 'n' Grill" Nov 7 (likely the
  Poplar Grove Hydeout, unconfirmed), Broadway Joe's Blackout on Broadway
  Nov 25 (no time), The Couch Coins at Lisa's Pub, Rochelle (area call),
  and a second Rollin' Whiskey / Louie's Tap House screenshot (same date
  conflict).

## 2026-11-06: Tonight's fixes and Kevin's Friday post (user session)

- **User-confirmed corrections** (the user checked the venues' own ads):
  Buchanan Street Pub 6 PM is John Major (already listed; `checked`
  bumped). The Freeport Club and Freeport Eagles Club are one venue: the
  `freeport-eagles-club` record keeps its name and now carries "The Freeport
  Club" and "Freeport Club" as aliases (there was no second record).
  McKinley James at Hard Rock: 9 PM to midnight on the Hard Rock Cafe stage
  (`endTime` added by hand to the adapter-owned file; the adapter doesn't
  parse end times and the next ingest runs after the show). Whiskey's
  first-Friday open stage: the featured act is now "a father and son duo". The
  earlier note named "12-string Mike and Chris Michael" and was replaced;
  host band left out per the host-names rule. Salt.Rockford: no music, not
  added.
- **Kevin's "Rockford's Local Music Scene" daily post (Fri Nov 6)** added
  as `source.type: "manual"`. `source.url` is the venue's own site only where
  one was confirmed (Splitter's/Park Lanes, Lyran Club, Butterfly Club);
  otherwise empty. New venues, all Census-geocoded: The Stockholm Inn, Wild
  Cherries (Belvidere), Jax Pub (Loves Park), The Butterfly Club (Beloit WI),
  The Lyran Club, New Mill Tap (New Milford), CJ's Public House, Easy Tiger
  (Loves Park), Windsor Pizza Parlor (address confirmed on its own site),
  Scanlan's Bar & Grill. New artists: Eddie Rebel, Jeff Wunderlich, Mike
  Williamson & Friends, The Rocksurfers, DJ B-Side, DJ Slick, DJ Diiovanny.
  - DJ names are the act on `dj` nights (as before), but karaoke hosts are not
    ("KJ Lisa" and "It's Just Karaoke" are left out). On the New Mill Tap
    open mic/jam the host band is left out and the featured player (Pistol
    Pete) is in notes, like Whiskey's featured acts.
  - All karaoke and DJ nights are one-offs: none of these bars posts a weekly
    schedule on a site of its own (Windsor's site has none; the rest have no
    site on record). Broadway Joe's October-only rule was left alone.
  - Cahoots Decades of Rock (Nov 7): "fundraiser for homeless veterans" added
    to notes. The times already matched the venue's flyer. Kevin's "That 70's
    Band Chicagoland" is the existing That 70s Band, named as on the flyer.
  - Skipped per the user: The Mill "Friday night grooves" (no act or type),
    the play "1984" at Rock Valley College, and bars listed with no event.
  - Held (see needs-review): Noche de las Calaveras (music not confirmed) and
    DJ Dee Franko at Ho-Chunk Gaming Beloit (no Census match for the address).

## 2026-11-06: `source.file` and the image audit (user request)

- **`source.file`** (shows and recurring rules): the original under
  `~/815live-sources/` the listing came from, e.g.
  `venues/district/2026-11_scorpio-szn.jpg` (format `venues|bands/<slug>/<file>`
  or `waiting|skipped|kevin/<file>`). Optional in the schema; `npm test`
  checks the format, and the file's existence where the folder exists (not
  in CI). Backfilled on 184 listings from the 149 files filed in the last
  14 days: when several files back one listing, the earliest-filed file in
  the listing's own venue folder (or its band folder) was used. Adapter-owned
  listings get none. Today's Kevin listings point at
  `kevin/2026-11_kevin-daily-2026-11-06.txt`, the user's retyping of his post.
- **Audit** (full table in `docs/source-audit-2026-11.md`): 149 files
  re-read. One event was missed: Shattered's Halloween Bingo, Wed Oct 28
  (past, not added). Nothing upcoming was missing. Not counted as misses:
  dates already past when filed, and items left out by earlier calls (Neighbors'
  Monday Bingo for a Cause and paint nights, Grand Avenue's Thursday bingo
  and meat raffles, Hot Rod Nellie's line dancing, Rock-A-Bago's male revue).
  Two small gaps, both past: Fozzy's Oct 31 party lists no act (the flyer
  says DJ Visio), and Splitter's Metal Night 8 has a fourth band logo that
  can't be read.
- **New rule in CLAUDE.md:** count every event on an image first, create
  one listing per item with `source.file`, and check the count before
  moving the file.
- **Fixes from the audit:** tonight's Rural On Tap DJ is DJ Giovanny (the
  bar's own Black Out Wednesday event spells it that way); Kevin's
  "Diiovanny" artist record was removed. Whiskey's Nov 6 featured act is
  back in notes: the RAMI post in the venue folder names "12-string Mike
  and Chris Michael", the father and son duo, so the review item is closed.

## 2026-11-06: Kevin's daily post is a cross-check, not a source (user)

- A pasted copy of Kevin's "Rockford's Local Music Scene" daily post (text
  starting "Here's the daily post cued up") is never auto-published. The
  inbox run compares it with `npm run listings -- --date D` and writes a
  `## Kevin cross-check: <date>` section to needs-review (he has / we don't,
  differences, we have / he doesn't), then files the text under
  `~/815live-sources/kevin/`. Entries with no actual event and ones marked
  as not happening are ignored. His data never overrides a venue's own
  source. Procedure in CLAUDE.md.
- New `npm run listings -- --date YYYY-MM-DD` (scripts/listings.mjs): every
  listing for a night, one-offs plus expanded weekly rules after the site's
  dedupe, with the data file each comes from. Added to the timer script's
  allowlist as `Bash(npm run listings:*)`, and the run prompt names the Kevin
  rule (script backup:
  `~/.local/state/815live-inbox/815live-inbox.sh.bak-20261106`).
- Today's listings from Kevin's Nov 6 post were added by hand at the user's
  request (Part 1 above), before this rule existed.

## 2026-11-06: Non-show images in the inbox (user)

The user is syncing the phone's Pictures/Facebook folder (everything saved
from Facebook) into the inbox, so some files won't be shows. Those go to
`skipped/` as `YYYY-MM_not-a-show-<desc>.ext` with one line in the run
summary, not to needs-review, and never stay in `inbox/`. Unclear maybe-shows
still go to `waiting/`. Rule in CLAUDE.md step 3.

## 2026-11-06: Ho-Chunk Gaming Beloit coordinates (user)

The user confirmed 777 Willowbrook Rd, Beloit WI 53511 (Google, the casino's
site) and asked for the Willowbrook Rd / Colley Rd intersection from
Nominatim (the casino is at its southeast corner). Nominatim's robots.txt
disallows `/search` (and `/reverse`, `/lookup`) for all agents, and Overpass
(`/api/`) and api.openstreetmap.org (`/api/`) do too, so OSM wasn't queried.
The same intersection came from Census TIGER/Line 2025 roads for Rock
County (`tl_2025_55105_roads`, www2.census.gov, allowed): the one vertex
Willowbrook Rd and Colley Rd share, 42.50689, -88.99474. New optional venue
field `coordsSource` records this. Published: DJ Dee Franko, Fri Nov 6,
9:30 PM (from Kevin's Nov 6 post, as the user asked). CLAUDE.md's geocode
rule now says what to do when Census has no match.
- **Noche de las Calaveras** (Nicholas Conservatory, Nov 6, from Kevin's
  post): not listed, per the user. Dropped from needs-review.

## 2026-11-06: fb-saves/ pipeline dropped (user)

A receive-only `fb-saves/` folder with a timer step copying new files into
the inbox was added and then removed the same day, in favor of the existing
two-way inbox: Facebook saves go straight into `inbox/`, and non-shows move
to `skipped/` as `not-a-show-*` (see "Non-show images in the inbox" above).
The `~/815live-sources/fb-saves/` directory was left in place, unused.

## 2026-11-06: Fozzy's adapter (user)

`scripts/ingest/adapters/fozzys.ts` (id `fozzys`): fozzys.net's Modern Events
Calendar. Event pages come from `mec-events-sitemap*.xml` (lastmod), each
page gives its post id, and `/?method=ical&id=N` gives the event. The iCal
labels times `TZID=UTC`, but they're Chicago wall clock (DJ Visio Fri Nov 27
is "21:00" there and "9 PM" in its own text), so the label is dropped and
the times are read as America/Chicago (test: `fozzys: "UTC" iCal times are
read as Chicago local`, fixture `tests/fixtures/fozzys/`). End times are left
out (MEC writes a 23:55 placeholder). Classified with `classifyEvent`; specials,
dinners, darts and giveaways are skipped. "DJ X — Live DJ" lists DJ X as the
act; "No cover" / "Free to Play" means free. Hand-entered Fozzy's shows on
the same date win (as for every adapter). At most 40 page + iCal fetches per
run; entries untouched for 60+ days are skipped. The adapter is
`onlyWhenNamed`: the nightly CI ingest doesn't run it; the 9 AM timer run
does (`npm run ingest -- fozzys`, step 0d of `815live-inbox.sh`), commits and
pushes its changes after test and build, or discards them on failure. First
dry run: 6 new listings (DJ nights Nov 7, 13, 14, 28; country music bingo
Nov 11; Harry Potter trivia Nov 10). Venue record gets website fozzys.net.
Script backup: `~/.local/state/815live-inbox/815live-inbox.sh.bak-20261106c`.

## 2026-11-06: Inbox run (scheduled, evening)

12 Facebook screenshots. Nov 7, 2026 is a Saturday; Dec 23, 2026 a
Wednesday; Jan 30, 2027 a Saturday.
- **Published:** Jason D. Petitt Band (new artist) at Best Dam Bar, Sat
  Jan 30, 2027, 8:30–11:30 PM (two screenshots of the same event, both filed
  under the venue); New Mill Tap karaoke, Sat Nov 7, 7 PM (title "Karaoke";
  host and light-show details left out); A Holiday Evening with Miles &
  Kelly at the Music Box, Wed Dec 23, doors 6:30, show 7:30 PM, cover the
  lowest tier ($18.85) with the full price line in notes and the DICE link
  as `ticketUrl` (new artists `miles-nielsen`, solo, kept separate from
  `miles-nielsen-and-the-rusted-hearts`, and `kelly-steward`).
- **Re-confirmed, `checked` bumped:** Pablo & the Rhythmix at Hot Rod
  Nellie's Nov 7 8:30 PM (the event tags it "Seward, Illinois", the
  township; same bar); McKenna Faith Winters at Grand Avenue Pub Nov 6
  8–11 PM; Andrew Diehl, Grand Avenue Thursday blues Nov 12 7 PM; Pistol
  Pete at Rock-A-Bago Nov 7 8 PM–midnight (event location reads "Rock-A-Bago
  Hall & Mama C's pizza", tagged Winnebago; taken as the same venue).
- **Filed, no change:** a personal birthday event at Whiskey's tonight
  mentioning a band doing songs at the open mic; it backs up the existing
  Nov 6 open stage listing. Filed under the venue; nothing added.
- **Waiting:** Music Box's Lone Canary "Friday, December 5th" (Dec 5 is a
  Saturday); District's HUNKS / Sex Toy Bingo Nov 11 (scope call); another
  Stereotype "HydeOut Bar" post and another copy of Rascals' November
  line-up (still no town for either). Nothing skipped.

## 2026-11-07: Inbox run (scheduled, morning)

- **New venue:** Eilert's, 1100 W Galena Ave, Freeport (Census match;
  in area). Comedy night Nov 14 listed as `comedy`, free; the three
  comedians named in the title, the host left out.
- **Confirmed:** The Real Deal at Best Dam Bar, Blackout Wednesday Nov 25,
  8 PM to midnight, already listed; `checked` bumped and `source.file`
  pointed at the venue's own event screenshot.
- **One-off, not a rule:** Mulligan's Trivia Night, Tue Dec 1, 7 PM. The
  post shows one date only, so it's a single show; prizes left out.
- **New artist:** Land of Linkin (Linkin Park tribute), NYE at Neighbors,
  `lineupPartial` for the TBA guests.
- **Skipped (out of area):** Doug n Kev at Sportsman's Tap, LaSalle (Nov 13);
  Dirty Harry Duo at Cooms Corner, Lockport (Nov 6, also past). The cropped
  Tim Logsdon post under the LaSalle one (Lisa's Pub, Rochelle, "Saturday")
  has no date and is out of area; not listed.

- **Caption file labels (user request, 2026-11-07).** The Instagram caption is
  now `tonight-DATE-instagram.txt` (was `tonight-DATE.txt`), matching the
  Facebook `-fb.txt`; `social:tonight` always writes both, and `reel.mjs`
  reads the `-instagram.txt` one. The Facebook caption keeps plain venue names
  (never IG handles). The "(Tag these pages when you post:)" block of artist
  Facebook Pages is now in the Facebook caption only, not the Instagram one.

- **Post files are post text only (user rule, 2026-11-07).** `-instagram.txt`
  and `-fb.txt` must never contain anything but the post itself. Notes for
  the poster go to `tonight-DATE-notes.txt` (artist Facebook Pages to tag,
  which used to be a "(Tag these pages when you post:)" block in the FB
  caption) or the terminal.

- **No "No live music listed" (user rule, 2026-11-07).** Posts never say it.
  On a night with no music, the graphic and both captions just leave the line
  out: other events (trivia, karaoke, ...) still show, then Coming Up. A night
  with nothing at all posts only the week: heading "Coming up in the 815"
  (graphic) / "Coming Up in the 815 🎶" (caption). With nothing in the next
  7 days either, no files are made, as before.

- **Instagram caption: tag every line, "link in bio" (user request,
  2026-11-07).** A tagged venue's @handle now goes on every line it appears
  on, not just the first, within 20 @mentions for the whole caption. Each
  ranked venue's first mention is counted first; repeats get what's left, in
  caption order. The Instagram calendar line reads "Full calendar: link in
  bio" (links don't work in IG captions); Facebook keeps the URL.
- **Artist names (user-confirmed from the acts' own pages, 2026-11-07).**
  `that-70s-band` is "That 70's Band Chicagoland"; `sheez-it-duoz` is
  "Sheez-It Duoz" (hyphenated like `sheez-it`). Slugs kept.

## 2026-11-08: Inbox run (scheduled, morning)

13 files (one arrived during the run). Weekdays checked: Nov 13, 2026 Fri;
Nov 14 Sat; Dec 5 Sat; Jan 2, 2027 Sat; Jan 30, 2027 Sat; Apr 30, 2027 Fri.
- **Published:** Master Plan (new artist) at Rock-A-Bago, Sat Nov 14,
  8 PM–midnight (venue's Facebook event); Random AF Farewell Show at Shattered
  Bar, Sat Jan 2, 2027, 8 PM; Titan Fun Key (new artist) at Grand Avenue Pub,
  Beloit, Fri Apr 30, 2027, 8 PM (the event's tagline title left out).
- **Re-confirmed, `checked` bumped:** Best Dam Bar's December bands (BCT,
  Rat Baxter, Hanks Neighbors, Decades, Rollin' Whiskey NYE) from the bar's
  December graphic; Jason D. Petitt Band at Best Dam Bar Jan 30 (third copy
  of the event); Los Austeros de Durango with Estilo 815 and Nivel XV at
  District tonight, 4 PM (second copy of the flyer); Hang Ten at Rock-A-Bago
  Nov 13, 8 PM (the event says 8 PM–12 AM but its banner says 8–11, so no end
  time); Blue Steel at Shattered Bar Dec 5, end time midnight added from the
  event.
- **Mary's Place, Nov 14:** a second copy of The Handcuffs / Monkeymind
  flyer shows "8 pm / 21+ / $10"; `cover: 10` added.
- **Filed, past:** Mustang's "Saturday Party" DJ night, Sat Nov 7, 9 PM;
  The Shifty Boys Unplugged at Macktown Lounge Nov 7 (already listed).
- **Waiting:** Best Dam Bar Friday karaoke Dec 4/11/18 (no time); Broadway
  Joe's DJ Marshun "Tonight" (no date); Shifty Boys Unplugged at Backyard
  Grill and Bar, Loves Park, Nov 14 (no Census match for the address).
  Nothing skipped.
- **Late arrivals (same run):** Jupiter Sky at Hot Rod Nellie's, Nov 28,
  8 PM (flyer gives no weekday or year; the next Nov 28 is a Saturday in 2026)
  matched the existing listing, which gained the flyer as `source.file` and
  a bumped `checked`; another copy of the Hang Ten event, filed.

## 2026-11-10: Inbox run (scheduled, evening)

18 files. Weekdays checked: Wed Nov 11, Thu Nov 12, Fri Nov 13, Sat Nov 14,
Sat Nov 21, Thu Nov 26, 2026 all match.
- **Published:** Rockstar Karaoke at New Mill Tap, Sat Nov 14, 7 PM (host
  name left out); Comedy Night at Mustang's, Wed Nov 11, 8 PM, free (four
  comedians named in the title, as with Eilert's); Rat Baxter at Wild
  Cherries, Sat Nov 14, 7–11 PM, free, 21+; 2000's Pop Culture Trivia (Rock
  Valley Pub Trivia) at Cahoots, Wed Nov 11, 6:30 PM, free; John Major at
  Buchanan St Pub, Fri Nov 13, 6–9 PM (the pub's own post); Open Mic Night
  with Acoustic Revolution (new artist) at New Mill Tap, Fri Nov 13, 8:30 PM.
- **New Mill Tap open mic is music.** The duo's event says they play songs
  at the open mic, and the bar's earlier flyer calls the Friday night "Open
  Mic Open Jam" with music from 8:30 PM, so it's `open-mic`. Whether it's
  weekly is still open (see needs-review).
- **Re-confirmed, `checked` bumped:** Andrew Diehl at Grand Avenue Pub
  Nov 12 (his own post); Stereotype Emo Night at Grand Avenue Pub Nov 14
  (band flyer); The Handcuffs / Monkeymind at Mary's Place Nov 14 (venue
  post); Next Stop Comedy at Pig Minds Nov 21 (venue post). VJ EddieMix at
  Fozzy's Nov 13 is adapter-owned and matched; the post was filed.
- **Skipped:** Mark from Wait, What? at Fatty's Pub & Grille, Fri Nov 13
  (the only Fatty's Pub & Grille found is in DeKalb, out of area); Hot Rod
  Nellie's Thanksgiving dinner and dart tournament (out of scope).
- **Waiting:** Audiodrive NYE at "SM&SF Club" (unknown venue); Lino's Jazz
  Thursday (no time); Mortimer's Roadhouse Extreme Music Bingo (address not
  confirmed by Census); a third copy of the Shifty Boys Unplugged / Backyard
  Grill post.

## 2026-11-11: Inbox run (scheduled)

13 files. Weekdays checked: Thu Nov 12, Fri Nov 13, Sat Nov 14, Wed Nov 25,
Fri Nov 27, Fri Dec 11, 2026 all match ("Tomorrow" on a Nov 11 screenshot =
Thu Nov 12; "Friday" on another = Nov 13).
- **Published:** Jonathan Garrett Trio (new artist) at Palace Wine Bar,
  "Downtown After Dark", Fri Nov 27, 8:30–10:30 PM (the bar's event; it
  replaces that week's series night, as with Mark Malin Trio; the ticket
  link shows only "exploretock.com", so no URL stored); Back Yard Karaoke at
  Mulligan's, Thu Nov 12, 9 PM–midnight (a one-off: the event doesn't say
  weekly); Country Music Singo at Shattered Bar, Thu Nov 12, 8 PM, `bingo`
  (a music game; overlap with the Thursday open mic rule in needs-review).
- **Re-confirmed, `checked` bumped:** Katie's Cup first-Thursday acoustic
  open mic, Dec 3 through May 6 (the Nov 5 event, now past); Jim & Manda at
  Legends, Sat Nov 14, end time 10 PM added from the bar's flyer (Jim
  Thomas's post, also filed, names Mj Miller as the duo partner; the
  listing keeps the flyer's "Jim & Manda"); Hang Ten at Rock-A-Bago, Fri
  Nov 13, end time 11 PM added (the event now says 8–11 PM, matching its
  banner).
- **Skipped (out of area):** Uncle Mike & The Hitman at Red's on 7th,
  Delavan WI; Sheez-It at The Bears Den, Amboy IL; The Whiskey Kittens at
  Newman's Corner Pub, Hampshire IL. **Skipped (out of scope):** Mulligan's
  Ugly Sweater Christmas Party, Fri Dec 18 (anniversary party with
  giveaways, no music named), and Shattered's Sunday meat raffle (Nov 15).
- **Waiting:** Inscape Open Mic Night, Dec 11 (kind of open mic not stated);
  a second copy of Broadway Joe's Thanksgiving Eve DJ Slick flyer (still no
  time).

## 2026-11-11: Inbox run (scheduled, second)

2 files. Weekdays checked: Sat Nov 14 and Sat Nov 21, 2026 both match.
- **Re-confirmed, `checked` bumped:** Next Stop Comedy at Pig Minds, Sat
  Nov 21, 7 PM (Next Stop Comedy's own ad: same date, time and ticket site).
  The listing keeps its venue source and file; the ad was filed as
  `venues/pig-minds-brewing/2026-11_next-stop-comedy-ad.png`.
- **Waiting:** District "Girls Just Wanna Have Fun" with DJ Nunu, Sat Nov 14
  (no start time). The cropped neighbouring post (Broadway Joe's veterans'
  food discount) isn't an event. Nothing skipped.

## 2026-11-12: Inbox run (scheduled)

16 files. Weekdays checked: Thu Nov 12, Fri Nov 13, Sat Nov 14, Wed Nov 18,
Wed Nov 25, Thu Nov 26, Sat Nov 28, 2026 all match ("Tomorrow" on Nov 12
screenshots = Fri Nov 13; "Saturday" = Nov 14).
- **Published:** Friday the 13th with DJ B-Side at CJ's Public House, Fri
  Nov 13, 8 PM (`dj`; tarot readings noted, photo ops left out); Rollin'
  Whiskey at Buster's Bar & Grill, Sat Nov 14, 8 PM–midnight (the band's
  event; link read from the screenshot's status bar); The Stevee Nix "Final
  Farewell Show" at Benny's @ Nest, Wed Nov 25, 7–11 PM (the act's event);
  "The Thanks Killing Show" at Whiskey's Roadhouse, Sat Nov 28, 8 PM, $5:
  Reckless Redemption, Lights Out Alaska, Next To Eternity (new artist) and
  a fourth band whose logo can't be read (noted on the listing; one
  listing).
- **Re-confirmed, `checked` bumped:** Rat Baxter at Wild Cherries Nov 14
  (second copy of the flyer); Andrew Diehl blues night at Grand Avenue Pub
  Nov 12 and The Synergy Band there Nov 13 (the pub's events); Split Signal
  at Shattered Nov 13 (end time midnight added from the event) and Audio
  Drive Nov 14; Shattered's Country Music Singo Nov 12 (the bar's "This
  Week" graphic adds "Karaoke to follow", now in notes); District's
  Thursday Hideaway rule. Murphy's November calendar shows karaoke on
  Thanksgiving (Nov 26), which the Thursday karaoke rule already covers
  (rule left as is, no time given).
- **Skipped (out of area):** a punk show at The Hub, Harvard IL (about 40
  minutes from downtown); KaBoom Acoustic Tunes at Legends Bar & Grill,
  Erie IL. **Out of scope:** Shattered's Sunday meat raffle; Murphy's
  Friendsgiving, Black Friday ladies' night and spin-the-wheel nights
  (giveaway nights, no music named).
- **Waiting:** Murphy's DJ and trivia nights (no times); Ryan V Music at
  Poison Ivy (venue unknown); Top Dollar Slots Windsor karaoke (venue
  unknown, schedule conflict); a fourth copy of the Shifty Boys / Backyard
  Grill post.

## 2026-11-13: Inbox run (scheduled)

1 file. "This Friday" on a Music Box post from about Nov 11 (screenshot
Nov 12) = Fri Nov 13, 2026 (weekday checked).
- **Re-confirmed, `checked` bumped:** "An Evening with Six Mile Grove" at
  the Music Box, Fri Nov 13 (`data/shows/2026-11-13-the-music-box.json`).
  The post gives no time or cover, so 8 PM and the cover stay from the
  earlier source; `source.file` stays on the original flyer. Screenshot
  filed as `venues/the-music-box/2026-11_six-mile-grove-this-friday-post.png`.

## 2026-11-13: Inbox run (scheduled, afternoon)

4 files. Fri Nov 13, Sat Nov 14 and Sat Nov 28, 2026 weekdays checked.
- **New venue: Grand Slam, Beloit** (173 W Grand Ave, address from its
  Facebook event; US Census geocoder match). No social links stored (the
  page URL isn't visible in the screenshot).
- **Published:** Pistol Pete at Grand Slam, Sat Nov 14, 7–10 PM. The event
  says "Tomorrow" and the screenshot was taken Fri Nov 13 at 1:15 PM, so
  Nov 14. Best Dam Bar karaoke tonight (Fri Nov 13), 8 PM: the bar's post
  says "DJ Stylez Karaoke 8pm tonight" while the graphic says "Live DJ
  Event"; the bar's own text names it karaoke, so `karaoke`, title
  "Karaoke", DJ name left out. Hot Rod Nellie's Friday karaoke, Nov 13,
  8:30 PM (bar's post from 3h before the screenshot; host name and the
  Joker drawing left out). It shows Holly as the karaoke host, which
  answers the old Oct 30 "Pre-Game with Holly" question (past).
- **Updated:** Missing Links at Shattered Bar, Sat Nov 28: end time 11 PM
  from the band's Facebook event, `checked` bumped; `source.file` stays on
  the venue's November flyer, the event screenshot filed with it.
- **Not listed:** a cropped neighbouring post about a "Shanahan's Thursday
  ProJam" (no date or town shown); a meme post next to the Nellie's post.
- Nothing skipped or moved to waiting.

## 2026-11-16: Inbox run (scheduled, morning)

6 files: five Facebook event screenshots (times shown in GMT, converted to
Chicago, CST = GMT−6) and one flyer. Weekdays checked: Fri Nov 20, Sat
Nov 21, Wed Nov 25, Fri Nov 27, Sat Nov 28, 2026 and Sat Jan 2, 2027 all
match.
- **Re-confirmed, `checked` bumped (no other change):** Dirty Pop at
  Shattered, Sat Nov 21, 8 PM; Sunset Strip at Shattered, Fri Nov 27, 8 PM
  (Black Friday); Random AF Farewell Show at Shattered, Sat Jan 2, 2027,
  8 PM. Each listing keeps its `source.file`; the event screenshots were
  filed in `venues/shattered-saloon/`.
- **Updated:** Jupiter Sky at Hot Rod Nellie's, Sat Nov 28: end time
  midnight (event says 8 PM–12 AM), `checked` bumped. Screenshot filed as
  `venues/hot-rod-nellies/2026-11_jupiter-sky-event.png`.
- **Waiting:** a third copy of Broadway Joe's Thanksgiving Eve DJ Slick
  flyer (still no time); Trifecta Trio at After the Vine, Fri Nov 20
  (no Census match for the venue address; the event says Rockford, but the
  shop is in Rockton). Nothing skipped.

## 2026-11-17: Inbox run (scheduled)

6 Facebook screenshots (taken Mon Nov 16; event times shown in GMT,
converted to Chicago, CST = GMT−6). Weekdays checked: Wed Nov 18, Thu
Nov 19, Fri Nov 20, Sat Nov 21, 2026 all match.
- **Added:** "Friends Thanksgiving Episodes Trivia" (Rock Valley Pub
  Trivia) at Cahoots, Wed Nov 18, 6:30 PM, free (`trivia`, one-off).
- **Updated:** DJ Dez at Fozzy's, Fri Nov 20: end time 1:30 AM from the
  venue's post. Vintage Vinyl at Rock-A-Bago, Sat Nov 21: end time
  midnight (event says 8–12). `checked` bumped on both; `source.file`
  stays on the original sources, and the new screenshots are filed in the
  venue folders.
- **Re-confirmed, `checked` bumped:** Danny Grams Acoustic at Rock-A-Bago,
  Fri Nov 20, 8–11 PM (the event title misspells it "Gramd").
- **Skipped (out of scope):** male revue at Rock-A-Bago, Thu Nov 19 (same
  call as the earlier Rock-A-Bago male revue).
- **Waiting:** Mulligan's Back Yard Karaoke, Thu Nov 19 (no time).

## 2026-11-17: Inbox run (scheduled, evening)

9 files: two flyers and seven Facebook screenshots. Weekdays checked: Thu
Nov 19, Fri Nov 20, Sat Nov 21, Sun Nov 22, Fri Dec 11 and Sat Dec 12, 2026
all match.
- **Added:** Rebel Hearts at The Club Tavern, Beloit WI, Sat Nov 21,
  6–10 PM (the band's Facebook event). New venue `club-tavern`: the event
  shows only "The Club Tavern, Beloit, Wisconsin"; the address (1975 Porter
  Ave, Beloit 53511) comes from Make Music Beloit's venue listing and the
  Census geocoder matched it. Tony Loya with Los Elevados de Chicago and
  Destrampados de Chicago at District, Sun Nov 22, doors 4 PM (one listing,
  `lineupPartial`; the special guest's name can't be read, see
  needs-review). Harlan Jefferson at Sheila's Daiquiri Lounge, Sat Nov 21,
  9–11 PM: Sheila's now posts it itself, which answers the earlier "who
  plays Nov 21" question for Harlan (live painter left out; The Synergy
  Band overlap still open). 4 new artists.
- **Re-confirmed, `checked` bumped:** District's Thursday Hideaway (the
  flyer now says "The Hideaway Room"; rule title left as is, `source.file`
  moved to the new flyer) and Thursday karaoke (another "Karaoke for Cash"
  post, still no start time, so 9 PM is unchanged); Sheila's Thirsty
  Thursday Karaoke, 7–11 PM; Ivy Ford (Nov 19) and Blue Olives (Nov 20) at
  Grand Avenue Pub. "Bingo & Blues" on Thursday follows the 2026-10-26 call
  (bingo left out, blues listed).
- **Skipped:** Savana and Matthew Adam at Studio Winery, Lake Geneva WI,
  Fri Nov 20 (out of area); Grand Avenue Pub's Sunday meat raffle (out of
  scope).
- **Waiting:** Grand Avenue Pub, Sat Nov 21 (Blood Brothers in the pub's
  new post vs. Soul 2 Soul from its November calendar); J.R. Sullivan's
  Hometown Holiday at the Nordlof Center, Dec 11–12 (no times); the Tony
  Loya flyer (special guest unreadable).

## 2026-11-18: Inbox run (scheduled, morning)

One file, a RAWLE roundup post (Nov 14). Its Clark Kelly at Hard Rock
(Sat Nov 14) is past and already listed. The Dec 4 Illuminated caroling at
Anderson Japanese Gardens (Guilford High School 6 PM, Voices of Harlem 7 PM)
wasn't published: school choirs were left out before (Harlem High School's
Kaleidoscope), but this one is inside a public ticketed event, so the scope
call went to needs-review and the file to `waiting/`.

## 2026-11-19: Inbox run (scheduled, morning)

Three files, nothing new published. Nov 20, 2026 is a Friday.

- **Re-confirmed, `checked` bumped:** Shattered Bar's November live-music
  flyer (another copy): Hang 10 Nov 20 7 PM, Dirty Pop Nov 21, Rollin
  Whiskey Nov 25, Sunset Strip Nov 27, Missing Links Nov 28 (all 8 PM),
  all already listed; Nov 6–14 past. The Thursday Karaoke & Open Mic rule
  was re-checked too (no time on this flyer; 8 PM unchanged). Filed as
  `venues/shattered-saloon/2026-11_november-live-music-resave.jpeg`;
  `source.file` stays on the original copy.
- **Skipped:** The Rusty Fox open mic, Sterling, Nov 19 (out of area).
- **Waiting:** a band flyer for Rascals Bar, Loves Park, Sat Nov 21, 8 PM
  (act not named; first source with the town). See needs-review.

## 2026-11-20: Inbox run (scheduled, morning)

Two files, both Shattered Bar (Loves Park). Nov 26, 2026 is a Thursday.

- **Re-confirmed, `checked` bumped:** the bar's own post, "Karaoke every
  Thursday Night at 8 pm", with its "Open Mic Night & Karaoke, every
  Thursday" graphic. The Thursday rule stays `open-mic` at 8 PM (settled
  2026-10-28). Filed as
  `venues/shattered-saloon/2026-11_karaoke-thursdays-8pm-post.jpg`;
  `source.file` stays on the original flyer.
- **Added:** Thanksgiving Karaoke Night, Thu Nov 26, 7 PM, `karaoke`
  (the host's Facebook event, venue address 5440 N 2nd St, Loves Park).
  It falls within the dedupe window of the Thursday 8 PM rule, so it
  replaces that night's open mic slot on the site, like Singo on Nov 12.
  See needs-review.

## 2026-11-20: Inbox run (scheduled, evening)

Five screenshots. Weekdays all match 2026 (Nov 20 Fri, Nov 21 Sat).

- **Added:** That Gurl at Ho-Chunk Gaming Beloit, tonight (Fri Nov 20),
  8–10 PM, `live-music` (the band's own post: "tonight has been changed to
  8–10p"; Facebook's event card shows "Today at 8 PM" on the Nov 20
  screenshot). New artist `that-gurl`.
- **Added:** Rockstar Karaoke at New Mill Tap, Sat Nov 21, 7 PM, `karaoke`
  (venue's own share; host name and light-show details left out).
- **Re-confirmed, `checked` bumped:** Shattered Bar's "Thanksgiving Week"
  graphic (Rollin Whiskey Wed 25, Karaoke Thu 26 7 PM, Sunset Strip Fri 27,
  Missing Links Sat 28, all 8 PM); Rebel Hearts at Club Tavern Nov 21 6–10.
  `source.file` stays on the earlier copies.
- **Waiting:** Rebel Hearts flyer ("special guests from Sheez-It", act or
  members unclear); a revised Murphy's November calendar (still no times).
  A cropped Crossroads Blues Society post under the Murphy's calendar shows
  only a headline (no date or venue), so nothing was taken from it.

## 2026-11-21: Inbox run (scheduled)

One screenshot: Hot Rod Nellie's "Upcoming Events" holiday flyer (bar's own
Facebook post), filed as `venues/hot-rod-nellies/2026-11_holiday-events.jpg`.
The flyer has no weekdays or year; the next dates are 2026 and "Every
Thursday" matches Thanksgiving (Thu Nov 26, 2026). 13 dated items + 2 weekly
nights, all accounted for:
- **Added:** Candle Bingo Wed Nov 25 7 PM and Christmas Bingo Wed Dec 9
  7 PM (`bingo`, themed nights like Rockton Inn's Naughty Kat Bingo; the
  10-25 call left Nellie's bingo out before `bingo` was a category); Free
  Fall Sat Dec 5 8 PM–midnight (new artist); Ugly Christmas Sweater Party
  with Three Good Men Sun Dec 6 2–5 PM (new artist); Pablo & the Rhythmix
  Sat Dec 12 and Rollin' Whiskey Sat Dec 19, 8 PM–midnight; Karaoke Sat
  Dec 26 8:30 PM; NYE Karaoke Thu Dec 31 8:30 PM (replaces that week's
  7 PM Thursday slot via dedupe).
- **New weekly rules:** Thursday karaoke 7 PM and Friday karaoke 8:30 PM
  (hosts, Queen of Hearts and joker drawings left out). Thanksgiving's
  "karaoke 7 PM" falls on the Thursday rule; dinner left out.
- **Re-confirmed:** Jupiter Sky Sat Nov 28, 8 PM–midnight, `checked` bumped.
- **Left out:** karaoke after the Nov 25 bingo (still no time; needs-review
  item updated), 9-ball tournaments Nov 29 and Dec 30, line dancing Dec 2
  (as before). Cropped neighbouring posts aren't events.
- Nothing skipped or moved to waiting.

## 2026-11-21: Inbox run (scheduled, evening)

36 files (two of them byte-identical copies of one flyer). Weekdays checked against
2026: Nov 21 Sat, Nov 25 Wed, Nov 28 Sat, Dec 1 Tue, Dec 4/11/18/25 Fri,
Dec 5/12/19 Sat, Dec 15/29 Tue, Dec 31 Thu. Image cropping wasn't allowed
in this run, so small print was read from the full-size images.

- **Added:**
  - Thanksgiving Mega Bash, Apollo Night Club (new venue; flyer brands it
    "Apollo Activity Center", kept as an alias), 104 N State St, Belvidere
    (Census match), Wed Nov 25, doors 8 PM–2 AM, $30 presale, 17+: Banda
    Potrillos, Banda El Recuerdo, La Ultima Banda, DJ Mannu Mixx (all new
    artists). A nightclub banda bill, not an arena concert, so in scope.
  - New Year's Eve Karaoke, The Town Club (new venue), 1900 St Lawrence
    Ave, Beloit WI (Census match), Thu Dec 31, 4 PM (host's event; host
    name left out).
  - District Friendsgiving Party, Sat Nov 21, doors 9 PM, `dj`: DJ Tydal
    Wave and new DJ Famous Shon (District's own post). The two other people
    pictured are billed with nicknames, not as DJs, so left out.
  - Hot Rod Nellie's karaoke after Candle Bingo, Wed Nov 25, 9 PM (bar's
    event).
  - Pig Minds Christmas Music Bingo, Sat Dec 5, 7–9 PM, free (`bingo`;
    post text says "Friday", see needs-review).
  - Whiskey's Roadhouse: Toys for Tots Winter Festival, Sat Dec 12, music
    2–10 PM, admission one unopened toy, six readable acts (new: Gilded
    Cages, Jackson Strong, Austin Karr & The Rock River Revival Band),
    `lineupPartial`; Christmas Onesie Party, Sat Dec 19, 8 PM–midnight, no
    cover, Acoustic Millennium Band + two unnamed bands, `lineupPartial`.
  - Rural On Tap December (calendar + three events): Christmas Movie
    Trivia Tue Dec 1 7 PM; DJ nights Fri Dec 4 (Santa's After Dark), Dec 11
    (Not So Silent Night, new DJ Vanny G), Dec 18 (Grinchmas), Dec 25,
    all 10 PM; White Elephant Bingo Tue Dec 15 and Top Tunes Bingo Tue
    Dec 29, 7 PM. Christmas PJ Karaoke (Dec 12, 9 PM) and Ugly Sweater
    Karaoke (Dec 19) are covered by the Saturday 9 PM rule (`checked`
    bumped). Left out: Joker Jackpot Wednesdays, free pizza and darts
    nights, Pie Raffle Dec 5, cookie exchange Dec 14, ornament decorating
    Dec 20, NYE balloon drop/champagne toast (no music named).
- **Changed:** Grand Avenue Pub Sat Nov 21 is now BloodBrothers, 7–11 PM
  (event by the band and the pub), replacing Soul 2 Soul 8–12 from the
  cropped November calendar. New artist `blood-brothers`.
- **Re-confirmed, `checked` bumped:** Tipsy Hog EJ Kane Nov 25 and Mother
  of All Duos Nov 28 (6–9 PM); Rollin' Whiskey at Shattered Nov 25 8 PM;
  Turkey Day Hangover at The Witches Haven Nov 28; Thanks Killing Show at
  Whiskey's Nov 28 (fourth logo still unreadable). Past and matching, filed
  only: Danny Grams at Rock-A-Bago Nov 20, Anthony Geraci at RPL Nordlof
  Nov 20, Best Dam Bar karaoke Nov 20 (8 PM).
- **Skipped:** Wisconsin Comedy Takeover at The Rusty Fox (Sterling, out
  of area); The Second City at Hard Rock Live, Nov 27–28 (touring Hard Rock
  Live show); First Fridays in Downtown Rockford, Dec 4 (district-wide
  event, no act or venue named); Rural On Tap pie raffle; Greater Rockford
  Chamber annual dinner (out of scope); old posts from a Facebook search
  for "rockford new years eve" (Embassy Suites NYE 2025, Embers Rise NYE
  2023, Music Box NYE 2024 and December 2025, Buster's NYE 2025, Top Dog
  NYE 2025): all past.
- **Waiting:** Music Box Redwood Duo Nov 28 (time and act differ),
  Mortimer's Blackout Wednesday (no date, venue unconfirmed, mixed night),
  AudioDrive at the SM&SF Club (still no address).

## 2026-11-22: Inbox (scheduled, afternoon)

1 file (Facebook event screenshot).

- **Added:** McKenna Faith Winters with Leinaala & Dave at Legends Bar and
  Grill, Sat Nov 28, 7–10 PM (weekday checks out for 2026; the post says
  Machesney Park, so it's our `legends-bar-and-grill`, not the Erie IL
  Legends skipped earlier). New artist `leinaala-and-dave`. No cover
  stated. No `source.url`: the only event link visible is a truncated
  browser status-bar URL, not certainly this event's.

## 2026-11-23: Inbox (scheduled, evening)

14 files (5 flyers, 9 Facebook screenshots).

- **Added:** District Naughty Bingo, Tue Nov 24, 7:30 PM (`bingo`, free to
  play, so `cover: null`); District "Y2K Pajama Jam" with DJ Tydal Wave,
  Wed Nov 25, doors 9 PM, 21+ (`dj`; contest prizes left out); New Mill Tap
  "Rockstar Karaoke: The Night Before", Wed Nov 25, 7 PM (`karaoke`, host
  name left out); The Rocksurfers at The Mill Saloon, Wed Nov 25, 8–11 PM
  (new venue `mill-saloon`, 9032 N 2nd St, Machesney Park, Census
  geocoded); Grand Avenue Pub "Stateline All-Stars Musical Showcase: Gary's
  25th Stateline Musical Anniversary", Sun Feb 28, 2027, 3 PM (weekday
  checks out; new artist `gary-mcadams`; `lineupPartial` because the
  "regional musical icons" guests aren't named).
- **Updated:** STEREOtype at Splitter's Nov 25 gets an 8 PM–midnight end
  and its first `source.file` (band's post); Fast Lane at Rock-A-Bago Nov 28
  gets the event's 11:59 PM end and points at its Facebook event screenshot.
- **Re-confirmed, `checked` bumped:** Fozzy's Glow Party Nov 25, Tipsy Hog
  EJ Kane Nov 25, Jupiter Sky at Hot Rod Nellie's Nov 28, McKenna Faith
  Winters with Leinaala & Dave at Legends Nov 28. Extra copies filed in
  the venue folders with `-2` names.
- **Skipped:** The Rusty Fox (Rock Falls/Sterling): Golden Hour Nov 25 and
  Wisconsin Comedy Takeover Nov 28, out of area.
- **Waiting:** Chad Foster at Bootie's Main Tap, Pecatonica, Nov 25 (street
  address only from search snippets; directory pages 403'd); Rollin'
  Whiskey at Rascals Nov 28 (venue town still unconfirmed).

## 2026-11-25: Inbox (user session)

8 Facebook screenshots.

- **Added:** Rat Baxter "Thanksgiving Bash" at Benny's @ Nest, Sat Nov 28,
  7-11 PM; The Real Deal at Screw City Tavern, Sat Nov 28, 8 PM-midnight
  (both from the act's own event; weekdays check out; no `source.url` since
  no event link is visible).
- **Updated:** Whiskey's Christmas Onesie Party Dec 19 now names all three
  bands. The sharper screenshot plus the earlier copy show logos for Osiris
  and Gravel Creek Band (new artists); with Acoustic Millennium Band that
  makes the stated three, so `lineupPartial` is dropped. Hogleg and Lonely
  Teenage at Mary's Place Nov 27 gets its first `source.file`.
- **Re-confirmed, `checked` bumped:** Hot Rod Nellie's holiday flyer (same
  flyer as 2026-11-21, 13 dated rows plus the weekly rules; pool tournaments and
  line dancing left out as before). Nov 26 karaoke is the Thursday rule.
- **Past, already listed:** Blue Olives Nov 20 and BloodBrothers Nov 21 at
  Grand Avenue Pub; filed only.
- **Waiting:** Music Box December Open Mic - Karaoke, Dec 1 and 15 (no time).

## 2026-11-26: Inbox (scheduled)

9 files (2 flyers, 7 Facebook screenshots).

- **Added:** Music Box "Karaoke & Open Mic Night", Tue Dec 1 and Tue Dec 15,
  7–10 PM (`karaoke`, as in November). The venue's Facebook event screenshot
  gives "Dec 1 at 7 PM – Dec 15 at 7 PM" and "7PM to 10PM", which answers
  the open time question; the needs-review item is closed and the earlier
  waiting file moved to `venues/the-music-box/`. Event link stored (visible
  in the address bar). Wait, What? at The Mill Saloon, Sat Nov 28, 8 PM
  (band's post). The Mystery Dates at Grand Avenue Pub, Fri Dec 18,
  8 PM–11:59 PM (event by the band and pub; its "8:01 PM" start entered as
  8 PM).
- **Re-confirmed, `checked` bumped:** Shattered Bar's Thanksgiving week
  (Rollin Whiskey Nov 25 past; Karaoke Nov 26 7 PM; Sunset Strip Nov 27 8 PM,
  also from the bar's own event; Missing Links Nov 28 8 PM); Sheila's
  Thirsty Thursday Karaoke rule (7–11 PM; phone numbers and host names left
  out); Whiskey's Christmas Onesie Party Dec 19 (third copy).
- **Skipped:** Crazy Times Pub & Grub "11th Annual Billy Bigley Memorial
  Race", Sat Nov 28 (food times only, no music or other listable event).
- **Waiting:** Best Dam Bar Sat Nov 28: a new flyer says GR3 (Guitar Ronnie
  Trio) at 8 PM where we list The Mystery Dates.

## 2026-11-28: Inbox run (scheduled)

19 files (3 flyers, 16 Facebook screenshots). Every stated weekday checks
out for 2026.

- **Added:** Fozzy's December events from the bar's own Facebook events
  (none are in the `fozzys` adapter's data yet; hand-entered ones win over it
  on the same date): Battle Of The Boy Bands Ladies Night Music Bingo Wed
  Dec 2, 7–9 PM; DJ Visio Fri Dec 4, 9 PM; Christmas Movie Trivia Part 1
  Tue Dec 8, 6–7:30 PM; Nashville Giants Music Bingo Wed Dec 9, 7–9 PM;
  VJ Eddiemix Fri Dec 11, 9 PM; Naughty Or Nice Party with DJ Dez Sat
  Dec 12, 9 PM; Holiday Remix Music Bingo Wed Dec 16, 7 PM ("Free To Play",
  so `cover: null`); New Year's Eve Bash with DJ Dez Thu Dec 31, 9 PM–1:30 AM.
  Music bingo is `bingo` (games are other). Prizes and contests left out.
  Murphy's 16th Anniversary Party with DJ Visio, Sat Dec 5, 9 PM–close (`dj`;
  giveaways and drink specials left out). Plant Bingo at The GOAT Pub &
  Grill, Thu Dec 3, 6–8 PM, free (new venue `the-goat-pub-and-grill`,
  1428 N Main St, Rockford 61103 from the venue's own flyer, Census
  geocoded).
- **Updated:** Redwood at The Music Box, Sat Nov 28 (Stroll on State): 7–10 PM
  instead of 6:30 PM. The venue's own Stroll on State flyer and the band's
  post both say 7–10; the old 6:30 came from the venue website on Oct 24.
- **Re-confirmed, `checked` bumped:** Jupiter Sky at Hot Rod Nellie's Nov 28,
  McKenna Faith Winters with Leinaala & Dave at Legends Nov 28, Mother Of All
  Duos at Tipsy Hog Nov 28, Whiskey's Christmas Onesie Party Dec 19 (fourth
  copy of the flyer). Copies filed in the venue folders.
- **No change:** Murphy's Thanksgiving Karaoke Thu Nov 26 (past; the weekly
  Thursday karaoke rule covers it), filed in the venue folder. A cropped CJ's
  Public House "Plaid Friday" post below The GOAT's post shows no date, time
  or act (Plaid Friday was Nov 27, past). A post from Jim Thomas says he
  won't be at The Music Box on Tuesday (Dec 1) and Riley Kelly Sanders will
  be there instead. Our Dec 1 Karaoke & Open Mic Night listing names no
  performer or host, so nothing changes; filed under the venue as
  `2026-12_jim-thomas-tuesday-change.jpg`.
- **Waiting:** a second copy of Rollin' Whiskey at Rascals Nov 28 (tagged
  Loves Park, still no street address).

## 2026-11-29: Listing-health scripts (user session)

- **Added `npm run stale`, `gaps`, `recurring`, `kevin`, `check`, `miss`,
  `miss-report`** after two Nov 28 cancellations (Rat Baxter at Benny's @
  Nest, The Sensations at Grand Avenue Pub) went out unnoticed. All are
  read-only except `miss`, which appends to `data/misses.csv`.
- **`npm run check` now means the morning report.** The old `check`
  (`astro check`) is `npm run check:types`; nothing called it, and
  `npm run build` runs `astro check` itself.
- **Windows.** `stale --days N` covers today through today + N; age counts
  from today; "more than" is strict (checked exactly 14 days ago is fresh).
  `recurring` flags a `months` list missing this month *or* next month, so a
  month-by-month schedule shows up before it runs out.
- **`npm run kevin` is leads only.** It never writes to `data/`. Kevin's venue
  names map to our slugs in `data/aliases.json`, then venue names/aliases,
  then a fuzzy main-words match (ambiguous or no match = "Unknown venues").
  Times are PM unless marked AM. A header weekday that doesn't fit the date
  within six months is an error, never a silent jump to another year. A
  series listing with no act named (Palace "Local Sounds") counts as "he has,
  we don't" for his named act, not as a conflict.
- **`misses.csv` lives in `data/`, so it must be committed** or the 9 AM / 5 PM
  runs skip. `npm run miss` offers to commit just that file when on `main`.

## 2026-11-29: Inbox run (scheduled, afternoon)

- **Maze Books, Diaper Drive Show, Fri Dec 4, 7–9 PM (acoustic).** Flyer
  forwarded on Messenger (poster not shown). Dec 4, 2026 is a Friday. Acts:
  Emily Wendy (existing artist, matched by name), Beth & Kyle (Super Brick)
  and Fish (FH&TB, Fishhead and the Bones), both new artists. `live-music`;
  `cover` omitted (donations asked, no cover stated). The flyer's info site,
  fishheadandthebones.com, is `source.url` (`presenter`; not fetched). New
  venue `maze-books`: 406 E State St, Rockford 61104 (Rock River Current,
  MapQuest and Enjoy Illinois agree; the flyer says "in downtown Rockford"),
  Census match 42.26820, -89.08847.
- **Buchanan St Pub December lineup (the pub's own post).** Published Justin
  Jones Dec 11 and DJ Turn 1 Dec 18. "DJTURN1" is the existing `dj-turn-1`
  (on a DJ night the DJ is the act, as at Shattered Dec 26). The other three
  nights are in needs-review; the file is in `waiting/`.

## 2026-11-30: Inbox run (scheduled, morning)

- **Pig Minds, The Opry Jamboree All Acoustic Open Mic, Tue Dec 1.** Desktop
  screenshot showed "11 PM – 2 AM GMT" (browser set to GMT); converted to
  5–8 PM Chicago (CST, UTC-6), matching the stated 3-hour duration.
  `open-mic`: the event says "All acoustic Jam and Open Mic", i.e. for
  musicians. One-off listing; nothing in the post says it repeats.
- **Louie's Tap House, That Gurl, Sat Dec 5, 7–10 PM.** New venue
  `louies-tap-house`, 5689 Elevator Rd, Roscoe 61073 (address from the event
  page), Census match 42.42760, -89.00549.
- **Neighbors, Mehgan Williamson Acoustic-Causing Chaos, Sat Dec 12, 8 PM.**
  New artist under the event's co-host name.
- **Shattered Bar, Don't Tell Mom, Sat Dec 19.** Already listed from the
  December flyer; the event page confirms 8 PM and adds an 11 PM end.
  Artist name corrected to "Don't Tell Mom". Guest drummer name left out.

## 2026-11-30: Inbox run (scheduled, evening)

- **Grand Avenue Pub December calendar.** 11 listings published (see the
  needs-review section for the list); Dec 12 "Date Night" and the Dec 16
  BMHS jazz band are open, so the file is in `waiting/`. One-off Thursday
  blues listings name the featured player, as in November; the weekly rule
  skips Dec 24 (closed) and Dec 31. "Chucked featuring Krank Daddis" is
  listed by title only. Unnamed Dec 26 DJ listed as "DJ Night", `dj`.
  New artists: Giles Corey, Perry Webber, "Looper" Lucas, Paolo Apuli,
  Nauti-Nauti.
- **Emily Wendy's December schedule (her own post).** New: Abreo, Wed Dec 9,
  6–8 PM, and Hard Rock Casino Rockford, Thu Dec 31, 6–8 PM (no stage given;
  manual listing, so watch for a duplicate if the Hard Rock adapter picks it
  up). Maze Books Dec 4 re-checked. Wolfden Brewing, Bloomingdale, Dec 5:
  out of area. New venue `abreo`, 515 E State St, Rockford 61104 (address
  from the post and our venue-sources notes), Census match 42.26732,
  -89.08691. This is the public post the 2026-10 note asked for before
  adding Abreo.
- **Whiskey's Open Stage, Fri Dec 4.** Event page (shown in GMT: Dec 5,
  2–6 AM = Dec 4, 8 PM–midnight CST); kept 7:30 PM sign-up start, added the
  midnight end and the featured player (Kenny Tindle of Osiris) in notes,
  as with November's.
- **That Gurl at Louie's Tap House, Sat Dec 5.** Louie's own post confirms
  12/5 at 7 PM (the event card's "Sun, Dec 6" is the UTC date). Filed under
  `venues/louies-tap-house/`; no data change (checked already today).
- **Skipped:** Toys for Tots metal show at Trademark Events Center,
  Woodstock IL, Sat Dec 12 (out of area); Lola Blu, Dec 1, Nashville TN
  (cropped story, out of area).
- **Waiting:** The Rat Pack Review NYE at "The Lombardi Club" (weekday
  doesn't match 2026, no address); the newer Whiskey's Toys for Tots flyer
  (Gilded Cages replaced by Rock & Roll Institute).

## Inbox run (scheduled, 2026-12-01)

16 files. Facebook event times shown in GMT were converted to Chicago time
(GMT-6). Weekdays checked against the 2026/2027 dates.

- **Added:** District "Wet Wednesday", Wed Dec 2, doors 9 PM, DJ Tydal Wave,
  `dj` (the "Finish the Lyrics" game is a segment of a DJ night, like the
  contests at District's earlier Tsunami Ent. nights; noted, not split out);
  Danny Grams acoustic, Hard Rock Café Stage, Sat Dec 5, 6–8 PM; Broadway
  Joe's "Christmas Unplugged", Sat Dec 12: Jordyn Jenkins 6–8 PM and Nathan
  Fry 8–11 PM (two listings, new artists); Three Good Men at Tad's on the
  Rock's holiday customer appreciation party, Wed Dec 16, 6–9 PM; Land of
  Linkin and Polly Wants Nirvana, Whiskey's Roadhouse, Sat Jan 30 2027,
  8 PM (event shows Sun Jan 31, 2 AM GMT).
- **Re-confirmed** (`checked` bumped): Grand Avenue Pub Chucked Dec 4 (title
  corrected to "Chucked with the Krank Daddies" from the event), Jack Farina
  Dec 6, Mystery Dates Dec 18, Boom Boom Room Dec 31; Pig Minds Christmas
  Music Bingo Dec 5 and Opry Jamboree open mic Dec 1; That Gurl at Louie's
  Dec 5.
- **Skipped:** Rusty Fox amateur comedy contest (Sterling, out of area);
  Tipsy's Tavern DJ Graves, Sat Nov 28 (past); Sheila's Daiquiri Lounge
  Stroll on State DJ (Nov 28, past).
- **Waiting:** Mullarkey's December lineup (Mount Morris; the area call is
  still open, added to the existing Mullarkey's needs-review item).

## Inbox run (scheduled, 2026-12-01, evening)

4 files.

- **Hard Rock Casino Rockford December lineup** (3 screenshots of a repost of
  the casino's graphics). 26 lounge sets hand-entered (14 Cafe stage, 12
  Council Oak), since the adapter has posted nothing for December and the
  month starts Dec 4; ids follow the adapter's pattern to limit duplicates
  (see needs-review). Danny Grams Dec 5 already listed (matches). Diamonds
  with The Nielsen Trust, Dec 17, re-checked. Emily Wendy Dec 31 time differs
  from her own post (left as is; needs-review). Left out as touring Hard Rock
  Live shows: Gary Owen (Dec 11), Chris Isaak (Dec 18), Derek Hough (Dec 19),
  Righteous Brothers (Dec 31). 19 new artists.
- **The Straight 8's at Best Dam Bar, Davis, Sat Jan 23, 2027, 7:30 PM** (the
  band's Facebook event; Jan 23, 2027 is a Saturday). New artist.
- **Waiting:** the Cafe-stage screenshot (Emily Wendy time question).

## Inbox run (scheduled, 2026-12-02)

21 files (16 Facebook screenshots, 5 flyers). Event times shown in GMT
converted to Chicago (GMT-6); weekdays checked against 2026/2027.

- **Added:** Jackyl "X-Mas Eve Part 2" with Cody Parks and the Dirty South,
  Dark Sun and Modifire, Sat Dec 5, 6 PM, Etix ticket link. "The Apollo
  Theatre AC" is our `apollo-night-club` (same address, 104 N State St,
  Belvidere; Apollo Activity Center), so its names were added as aliases.
  A theatre show, not an arena tour, so it's in. Four new artists.
- **Added, new venue Disco Chicken** (212 E State St, Rockford 61104;
  address from Enjoy Illinois/MapQuest listings and local news, Census match
  42.26923, -89.09047): "Woo's Winter Wonderland", Fri Dec 4, 9 PM–late,
  `dj` (JLatin, Nonsense, King Woo; new artists; the closing "Holiday B3B"
  is noted, not an act) and "Jungle Fowl" drum & bass, Sat Dec 12,
  9 PM–2 AM (cropped lineup; needs-review).
- **Added, new venue Benny's Bourbon Tequila Slots** (7125 Harrison Ave,
  Rockford 61112, address from the event; Census match 42.24015,
  -88.97897; not the same as Benny's Roscoe or Benny's @ Nest): Classic
  Trivia Night, Thu Dec 3, 6:30 PM, `trivia`, one-off (nothing says it
  repeats).
- **Added:** The Rocksurfers, Mill Saloon New Year's Eve, Thu Dec 31,
  8 PM–12:30 AM; Tad's on the Rock karaoke, Sat Dec 5, 7 PM (one-off; host
  name left out).
- **Re-confirmed** (`checked` bumped): That Gurl at Louie's Dec 5; Chucked
  with the Krank Daddies Dec 4; Mystery Dates Dec 18; Three Good Men at
  Tad's Dec 16 (second copy of the flyer); Land of Linkin/Polly Wants
  Nirvana at Whiskey's Jan 30; Evon J. Sams Trio Dec 4 (the trio's own
  flyer: "Farewell Performance", Council Oak, 6–9 PM; title added); Rat
  Baxter at Best Dam Bar Sat Dec 12 (event adds "Christmas Bash" and a
  midnight end; `source.file` now the event screenshot); Murphy's Wednesday
  open mic, 7 PM (December headliner post; per-week headliners not split
  out).
- **Skipped (out of area):** Sunset Strip at Leisure Lanes, Monroe WI
  (Dec 18) and Bowl-A-Vard Lanes, Madison (Dec 4); Polly Says at Winner's
  Circle, Virgil IL (Dec 6); KaBoom Acoustic Tunes at The Bears Den, Amboy
  IL (Dec 5).
- **Waiting:** Sunset Strip at Grand Avenue Pub Dec 19 (band's event says
  8:30 vs the pub's 8 PM); Jungle Fowl cropped lineup; Intimate Affairs
  "Soul, Sip & Sing" (Beloit, DJ or singing night?); a second copy of the
  Rat Pack Review Lombardi Club NYE flyer.

## Inbox run (scheduled, 2026-12-02, evening)

- **Chris Lewis December schedule** (his own post, screenshot): six dates.
  Added Inkwell Books & Threads, Rockton, Sat Dec 5, 1-3 PM (new venue,
  106A W Main St; address from Roscoe News and NewPages, Census match on
  106 W Main St); Tipsy Hog, Oregon, Sat Dec 12, 2-5 PM; The Hunt Club,
  Oregon, Sat Dec 26, 1-4 PM (new venue, 101 S 1st St, from Visit Northwest
  Illinois and the city directory, Census match). New artist `chris-lewis`.
  Katie's Cup open mic Thu Dec 3, 7-8:30 PM matches our listing (re-checked;
  host name not added). Boar's Nest, Darien WI, Dec 4: out of area, not
  listed. Mullarkey's (Mt. Morris) Jan 1: noted under the existing
  Mullarkey's needs-review entry (area call still open).

## Inbox run (scheduled, 2026-12-03, morning)

- **Wired Cafe "Wired After Dark" First Friday** (venue's own post,
  screenshot): one event. Fri Dec 4, 5-7 PM, Naomi Patten & Monaleto
  Iverson, holiday jazz, no cover. New venue `wired-cafe`, 414 E State St,
  Rockford (address from the flyer, Census match). New artists
  `naomi-patten`, `monaleto-iverson`. The other posts in the screenshot
  (a video, a meme) had no event.
- **The Black Freighter / Dead Drugs / The Wretched Refuse / Heavy Toll**,
  7th Street Space, DeKalb, Dec 4: out of area, skipped.

## Inbox run (scheduled, 2026-12-03, afternoon)

- **Added (December):** Andrew Robinson at Poison Ivy Pub, Roscoe, Thu Dec 3,
  5:30-8:30 PM (the pub's own post); new venue `poison-ivy-pub`, 5765
  Elevator Rd (address from MapQuest/roadtrippers/Roscoe News, Census match).
  That also settles the old "Poison Ivy" venue question (Ryan V Music, Nov 12,
  past). Sheila's Daiquiri Lounge: Ladies Night Pt. 2 with DJ Solow Dolo, Fri
  Dec 4, 8 PM-midnight; Sunday R&B Day Party with new artist
  `dj-finemindzpolo` (name as printed, stylised script), Sun Dec 6, 4-8 PM,
  no cover; Redwood Band, Fri Dec 11, 8-11 PM. District: DJ NuNu vs DJ Tydal
  Wave, Fri Dec 4, doors 9:30 (new artist `dj-nunu`); Grown & Sexy with new
  artist `dj-hype-em-up`, Sat Dec 5, doors 9:30 ("free before 10:30" goes in
  notes, cover after that unknown, so no `cover`). DJ Slick at Benny's @
  Nest, Sat Dec 5, 9 PM-1 AM, no cover. The Magtones sing-along at JR Finally
  Art during the Rockton Christmas Walk, Sat Dec 5, 1-3 PM; new venue
  `jr-finally-art`, 210 W Main St, Rockton (Visit Beloit listing, Census
  match). The ornament make-and-take and stocking giveaway were left out.
- **The Steepwater Band album release at the Music Box, Fri Dec 4:
  postponed.** The notice doesn't name the venue, but it's "The Steepwater
  Band's album release show for this Friday 12/4", which is only our Music
  Box listing. Set `status: "postponed"` (the site shows it as postponed)
  rather than deleting it; move it when the new date is posted.
- **The Real Deal's schedule (band's own post, updated 12-1-2026):** 18
  dates, all Saturdays except Hard Rock Fri Dec 18 and Kings NYE Thu Dec 31
  (weekdays checked). Published 15: Kings Bar & Grill Dec 31 (9 PM), Apr 3,
  Sep 25 and Dec 18 2027; Best Dam Bar Jan 9, Apr 17, Jun 12, Sep 11;
  Shattered Bar Mar 20 (7 PM); Sheila's Mar 27, Jul 10; Screw City Tavern
  May 8; Grand Avenue Pub May 15, Aug 28; Mulligan's Jun 19 (Juneteenth);
  8 PM unless noted. Hard Rock Dec 18, 9 PM was already listed under "The
  Real Deal Band"; the band listing it on its own schedule shows they're the
  same act, so the listing now uses `the-real-deal`. Rascals (May 1, Aug 7)
  held with the other Rascals items.
- **Re-checked, `checked` bumped:** Whiskey's Christmas Onesie Party Dec 19;
  The Synergy Band at Sheila's Dec 12 (now has its flyer as `source.file`);
  District's Thursday Hideaway rule; Tad's karaoke Dec 5; Broadway Joe's
  Christmas Unplugged Dec 12 (both sets); Maze Books Diaper Drive Dec 4; Best
  Dam Bar's December band nights (BCT Dec 5 now points to the bar's own
  post).
- **Skipped:** Mark from Wait, What? at Fatty's Pub & Grille, Fri Dec 4 (same
  call as Nov 13: the only Fatty's Pub & Grille found is in DeKalb).
- **Waiting:** Fozzy's VJ Eddiemix "this Saturday" (no date); Tad's Dec 9
  birthday party with Robert Dean and karaoke (no set times); Austin Karr at
  "Grand Avenue Pub" Jan 22, 2027 (event says Rockford); Sheez-It at The
  Idle Hour, Mount Morris (area call); Buchanan St Pub anniversary party Dec 5
  (now names a DJ; still a private celebration); Hometown Holiday (still no
  times); another copy of Best Dam Bar's December graphic (karaoke time).

## Inbox run (scheduled, 2026-12-07)

- **Published:** Austin Karr & The Rock River Revival Band at Grand Avenue
  Pub (Beloit), Fri Jan 22, 2027, 8-11 PM. The band's new post gives the
  pub's Beloit address (132 W Grand Ave), which settles the waiting item
  (its event had said only "Rockford, IL"). Both files moved to
  `bands/austin-karr-and-the-rock-river-revival-band/`.
- **Re-checked, `checked` bumped:** The Real Deal at the Hard Rock Cafe
  stage, Fri Dec 18, 9 PM-12 AM (band's own event; now its `source.file`,
  `kind: artist`); Fozzy's Nashville Giants Music Bingo, Wed Dec 9, 7-9 PM
  (post says free, so `cover: null`).
- **Not a show:** the cropped neighbouring post in the Fozzy's screenshot
  (a rental ad); part of the same file, nothing else to do.

## Inbox run (scheduled, 2026-12-07, afternoon)

- **Published:** Marques Morel at The Music Box, Fri Dec 11, 8 PM (venue's
  event said "Friday at 8 PM", screenshot taken Mon Dec 7, so Dec 11;
  tickets on the venue site, cover unknown); Long-Shot at Mary's Place,
  Sat Dec 12, 8 PM, free (venue post "this Saturday", posted Mon Dec 7);
  The Jimmys at Hard Rock Casino Rockford, Fri Feb 19, 2027, 9-11:45 PM
  (band's own event; weekday checked); PAINS and friends at Down Home
  Trading Post, Durand, Sat Dec 12, 7-10 PM (new venue, Census match; third
  act unreadable, see needs-review).
- **Re-checked:** The Mystery Dates at Grand Avenue Pub, Fri Dec 18 (event
  says 8:01 PM; kept 20:00); The Real Deal at Hard Rock, Dec 18 (another
  copy of the band's event, filed beside the first; already checked today).
- **Past:** Murphy's DJ Shine, Fri Dec 4; filed under the venue, nothing
  listed.
- **Skipped (out of area):** Zazzle Band NYE at The Bohemian Lounge, Ottawa.
- **Not a show:** cropped neighbouring post in the Mary's Place screenshot.

## 2026-12-08: Facebook group post (rockford-group.txt)

- `social:tonight` writes a fourth post file,
  `tonight-DATE-rockford-group.txt` (`scripts/social/group-post.mjs`), for
  the Facebook group "What's Happening in Rockford IL?", posted by the user
  from their own profile. The group declines posts unless every event's
  location is typed in the text, so each line is
  `Wed 12/9, 6 PM: Act at Venue, street address, Town` (town always, even
  Rockford; ", WI" etc. out of state). Same rows as `-fb.txt`; double slots
  read "6:30 and 9 PM". No hashtags, tags, emojis, em-dashes or notes; "at",
  never "@" outside venue names. Venues missing `address` are printed in the
  terminal, never placeholders. Archived like the other `tonight-*` files.

## Inbox run (scheduled, 2026-12-08)

31 files.
- **Published:** Legends Bar and Grill karaoke, Fri Dec 11, 8 PM–12 (host
  company left out); Luna Lane Music at Legends, Sat Dec 12, 7–10 PM (new
  artist); District: Ladies Night Winter Bash Edition, Fri Dec 11, 9 PM, DJ
  Tydal Wave (ladies free before 10:30 in notes, cover otherwise unknown);
  Juke Me Thru the Floor Vol. 3, Sat Dec 12, doors 9 PM, DJ Tydal Wave and DJ
  Nunu; Los Razos, Nivel XV and Los 3 Aces, Sun Dec 13, doors 4 PM (listed at
  doors like the Nov 8 show; the post's text says "Nivel X", the flyer "Nivel
  XV", so the existing `nivel-xv`; tickets on BoletosGo); Hang Ten at
  Rock-A-Bago Hall, Fri Dec 11, 8 PM–12 (the hall's undated "This Friday live
  music" graphic filed beside it); Date Night at Grand Avenue Pub, Sat Dec 12,
  8 PM–12 (the band's event settles the December-calendar question); The
  Shifty Boys Unplugged at Loves Park VFW Post 9759, Sat Dec 19, 6–9 PM (new
  venue: 2018 Windsor Rd from VFW directory and tax-filing listings, Census
  match); Harlan Jefferson at Sheila's Daiquiri Lounge, Sat Dec 19, 9–11 PM
  (venue flyer; live painter left out as on Nov 21); Next Stop Comedy at Pig
  Minds Brewing, Sat Dec 26, 7 PM, doors 6; Buster's Music Bingo, Tue Dec 8,
  7 PM, free (weekly question in needs-review).
- **Re-checked, `checked` bumped:** Whiskey's Toys for Tots Dec 12 (another
  copy of the earlier flyer, still Gilded Cages; the unreadable pink logo
  looks like "Lola Elk" but isn't certain, so not added); Perry Weber/Loper
  blues Dec 10 (spelling question in needs-review); Nauti-Nauti Dec 11 and
  the Thursday bingo/Sunday meat raffle left out as before; Tipsy Hog Chris
  Lewis Dec 12; Justin Jones Dec 11 (now points at the pub's own post) and DJ
  Turn 1 Dec 18 at Buchanan; Boom Boom Room NYE; District Hideaway rule
  (event says no cover, so `cover: null`); Marques Morel Dec 11; Wait, What?
  solo at Rock-A-Bago Dec 12 (end time 11 PM added; now points at the event);
  Fozzy's VJ Eddiemix Dec 11; Mystery Dates Dec 18.
- **Skipped (out of area):** Tim Logsdon solo at Fatty's Pub and Grille,
  DeKalb, Dec 11; KaBoom Acoustic Tunes at Mort's Pub, LaSalle, Dec 11.
- **Not a show:** Loves Park VFW canteen-hours graphic.
- **Waiting:** Tipsy's Tavern DJ Graves Dec 18 (no address); District Wet
  Wednesday undated flyer (weekly?); Buster's Music Bingo (weekly?); Perry
  Weber/Loper spelling; a second Buchanan lineup graphic (adds an NYE party
  with no entertainment named).

## Inbox run (scheduled, 2026-12-09)

- **Published:** Long-Shot Unplugged at Abreo, Wed Dec 23, 6–8 PM, free
  (the band's email to shows@; the Facebook share link in it is stored as
  `source.url`, not fetched; "reservations recommended" left out).
- **Re-checked, `checked` bumped:** Grand Avenue Pub Dec 10, 11, 17, 19 and
  26 listings, from a repost of the pub's December calendar (same as the
  copy in `waiting/`; Dec 31 is cropped off, so not bumped; Thursday bingo
  and Sunday specials left out as before). The listings still point at the
  `waiting/` copy.
- **Skipped (out of area):** Wait, What? at Scorched Earth Brewing Company
  (Algonquin, IL), Fri Dec 11, 7 PM; KaBoom Acoustic Tunes at Mort's Pub,
  LaSalle, Fri Dec 11, 7 PM (later run; a second post of the one skipped
  Dec 8).
- **Waiting:** "Jam Session At The Warehouse", Sat Dec 12 (no location).

## Inbox run (2026-12-10, user session)

- **Shattered Bar's revised December flyer** (posted Dec 9) replaces the one
  saved Nov 1. Changed: Fri Dec 11 is now Cal Stage (was Ashton Creek Band);
  Sat Dec 12 is now DJ Turn 1 (was Cal Stage; the flyer gives no time, 8 PM
  is from the user); NYE is now The Spins & Stereotype at 7 PM (was
  Stereotype at 8). New artist `the-spins`. Re-checked: Dec 18, 19, 26 and
  the Thursday open mic & karaoke (the flyer gives no time for Dec 26 or
  Thursdays; 9 PM and 8 PM kept from earlier posts). Dec 4 and 5 are past.
- **Published:** karaoke at Sea Pub, Fri Dec 11, 9:30 PM–1:30 AM, free (email
  to shows@ with flyer). New venue `sea-pub`, 7307 N Alpine Rd, Loves Park
  61111: address from the flyer, Census match 42.32737, -89.02831; formerly
  Casey's Pub, which closed. Host name left out.
- **Sea Pub karaoke is every 2nd and 4th Friday** (flyer). Rules are weekly
  only, so it's dated listings, added through January at the user's request:
  Dec 11, Jan 8, Jan 22. Dec 25 was listed briefly, then removed: the
  karaoke host emailed that it's off for Christmas.
- **Two more karaoke nights from the same host's email** (no end times
  given): Sips in the Park, Loves Park, Thu Dec 24, 7 PM, free; Navy Club of
  Rockford, Thu Dec 31, 8 PM, free, open to the public. New venues:
  `sips-in-the-park`, 5525 N 2nd St, Loves Park 61111 (several directories;
  Census 42.31131, -89.05765), and `navy-club-of-rockford`, 2324 Charles St,
  Rockford 61104 (a state representative's press release and the veterans
  directory; Census 42.26064, -89.05883). Host name left out.

## Inbox run (scheduled, 2026-12-10, evening)

One screenshot: Shattered Bar's own "Events This Week" graphic (posted Dec 9),
filed as `venues/shattered-saloon/2026-12_events-this-week-dec-9-12.png`.
Four items, weekdays all match 2026; nothing new to list.

- **Re-confirmed (`checked` was already today):** Thu Dec 10 at 8 PM (the
  graphic says only "Karaoke"; the Thursday rule stays `open-mic`, settled
  2026-10-28); Cal Stage Band Fri Dec 11, 8 PM; DJ Turn 1 Sat Dec 12, 8 PM.
  The bar now states the DJ Turn 1 time itself, so that listing's
  `source.file` points at this graphic.
- **Past:** Christmas Trivia, Wed Dec 9, 7 PM.

## Inbox run (scheduled, 2026-12-12, afternoon)

- **That 70's Band Chicagoland 2027 dates (band's own graphic).** 20 rows
  read, weekdays checked against 2027. Published 4: Grand Avenue Pub,
  Sat Jan 9, 8 PM–midnight (the graphic gives no town; Beloit's is the
  only Grand Ave Pub in the area, as with The Real Deal's schedule);
  Buster's Bar & Grill, Sat May 15 and Sat Aug 7, 7–11 PM (graphic says
  "Busters Bar, Rockford"; our Loves Park bar has a Rockford mailing
  area); Family Night at Life Church, Roscoe, Fri Aug 6, 6–9 PM (new
  venue, 5910 Elevator Rd from church directory listings, Census match).
- **Out of scope (private):** Forrest Hills Country Club Feb 28; a wedding
  reception May 8; Boys & Girls Club fundraiser at The Standard Jun 4
  (marked private); North Boone class reunion at Midway Village Sep 18.
- **Out of area:** Lake Geneva May 1; Middleton May 22; Milton May 30,
  Jul 17, Sep 12; Edgerton Jun 19, Sep 5; Jefferson Jul 1; Fontana Jul 9.
  Nothing to move (same file as the published dates).
- **Waiting:** Alchemy Jun 23 (which Alchemy), Beats and Eats Freeport
  Aug 27 (venue), Hope Foundation at American Center, Rockton, Apr 10
  (venue), and the cropped last row. The cropped neighbouring post at the
  top of the screenshot is not a show.

## Inbox run (scheduled, 2026-12-13, morning)

27 files (5 arrived mid-run). Facebook event times shown in GMT were
converted to Chicago time (GMT-6). Weekdays checked against 2026/2027.

- **Whiskey's Open Stage 2027 (host's flyer + Jan 8 event page).** Fri
  Jan 8, Feb 5, Mar 5, Apr 2, `open-mic` (PA, drums and bass amp provided,
  so for musicians). Jan 8 starts 7:30 PM per the event page (GMT 1:30–6 AM
  = 7:30 PM–midnight), flyer's 8 PM noted; featured act Notchey Creek Band
  in notes, as before. Feb–Apr at the flyer's 8 PM.
- **Tipsy Hog (Oregon), January and February posts:** JT Wells Jan 1,
  1–4 PM; Danny Grams Jan 9, 6–9 PM (also his own event, same facts);
  Gavin Arnold Jan 23, 6–9 PM; Issac Matthews Jan 30, 1–4 PM (spelled as
  printed); Redwood Band Duo Feb 6, 6–9 PM (`redwood-band`, titled "Redwood
  Band Duo"); Acoustic Reverie Feb 20, 6–9 PM.
- **Mary's Place (its own events):** The Sandwiches Fri Dec 18; Prairie
  Smoke with Dowse Sat Dec 19; King of the Demons with Middle Class Fashion
  Sat Jan 9; The Sensations Fri Jan 29 (existing `sensations`); all 8 PM.
- **Others:** Ginja Jesus Toy Drive at District, Sun Dec 20, music 6 PM
  (doors 5), $10, all ages, five acts (artist "HOPE!" from Madison as
  `hope-madison`); Project Nostalgia at Rock-A-Bago, Sat Jan 9, 8 PM; Jon
  Bon Stamos at Hard Rock, Sat Jan 9, 9 PM (band's flyer, no stage given;
  manual, so watch for an adapter duplicate); Sean McKee Band at Grand
  Avenue Pub, Fri Jan 15, 8 PM; Dead Yeti at Grand Avenue Pub, Fri Feb 19,
  8 PM–midnight; Danny Grams Acoustic at Finnegan's Cottage, Loves Park,
  Fri Jan 29, 6–8 PM.
- **New venue `finnegans-cottage`:** 4832 N 2nd St, Loves Park 61111
  (several directory listings and a 2026 news item on the sale of the bar),
  Census match 42.30108, -89.05781.
- **Re-checked (`checked` bumped):** Los Razos at District Dec 13 (venue's
  flyer); Harlan Jefferson at Sheila's Dec 19 (his event, 9–11 PM); Shifty
  Boys at Loves Park VFW Dec 19 (6–9 PM; the meat raffle is not listed);
  Fozzy's Holiday Remix Music Bingo Dec 16 (`endTime` 21:00 added from the
  flyer's 7–9 PM).
- **Past:** DJ NE3KO at Murphy's, Sat Dec 12 (filed under the venue).
- **Skipped:** Route 20, Sturtevant WI, Feb 20; McKenna Faith Winters at
  Mad Water Saloon, Dixon, Dec 26, and at Day Block Brewing, Minneapolis,
  Mar 20; Danny Grams at Lena Brewing, Lena IL, Fri Mar 12 (about 45 min
  west of Rockford, past Freeport: out of area). Not a show: Crazy Times
  New Year's Day hours/promo (no entertainment).
- **Waiting:** District baile Dec 18 (act unreadable, live vs DJ unclear);
  House Brotherhood at Mary's Place (event date Jan 22 vs text "Friday,
  January 27th").

## Inbox run (scheduled, 2026-12-13, afternoon)

Four images, weekdays checked against 2026/2027.

- **Published:** Kristin Toon Acoustic at Neighbors Bar & Grill, Fri Jan 8,
  8–11 PM (her own Facebook event; address matches our venue). New artist
  `kristin-toon`.
- **Splitters December poster (PNG from `poster:parklanes`, same file as
  the PDF used this morning).** 7 rows: Dec 4, 5, 12 past; Dec 18, 19, 26,
  31 already listed (still 8 PM, no time on the poster). Those four now
  carry `source.file` pointing at the PNG.
- **Shattered Bar December flyer (screenshot of the Dec 9 post, same as
  `2026-12_december-live-music-v2.jpg`).** 8 rows plus the Thursday open mic
  & karaoke: Dec 4, 5, 11, 12 past; Dec 18, 19, 26, 31 and the Thursday rule
  unchanged, `checked` bumped.
- **Loves Park VFW Holiday Celebration, Sat Dec 19 (another copy of the
  Shifty Boys flyer).** Shifty Boys 6–9 PM already listed and checked today;
  meat raffle 2–4 PM not listed (out of scope).

## Inbox run (scheduled, 2026-12-15, morning)

Six images, weekdays checked against 2026/2027 (Dec 15 2026 is a Tuesday).

- **The Music Box new shows (venue's post; card thumbnails confirm 2027):**
  Adam Levy & Brandon Sampson Sat Jan 23, 8 PM (doors 7); Hollye B with
  Lydia Cash Tue Feb 2, 7:30 PM (doors 6:30); Andrew Leahey & Katie Bates
  Wed Feb 3, 7:30 PM (doors 6:30); LowDown Brass Band Fri Feb 19, 8 PM
  (doors 7). No prices shown, so no `cover`. Seven new artists.
- **Sheila's Adult Bingo Ladies Night, Fri Dec 18, games 8:30 PM:**
  `bingo` (the DJ on the flyer is part of the bingo night; DJ not listed).
  The cropped neighbouring posts (above; Broadway Joe's below) show no event.
- **Pig Minds Opry Acoustic Jamboree, Tue Dec 15, 5–8 PM:** from a comment
  liked by the post's author; `open-mic` like the Dec 1 Opry Jamboree
  all-acoustic open mic. Kept as a one-off (no weekly pattern stated).
- **Re-checked (`checked` bumped):** Three Good Men at Tad's Dec 16 (same
  file as `2026-12_three-good-men-dec-16-2.jpeg`, filed again as `-3`);
  Nick Moss Trio at Nordlof Dec 18, 6 PM, free (Vibe Now Rockford
  roundup; the presenter source stands); Shifty Boys Unplugged at Loves
  Park VFW Dec 19, 6–9 PM (band's post; its Facebook event link stored as
  `source.url`).
- Nothing skipped or sent to waiting.

## Inbox run (scheduled, 2026-12-16)

Two screenshots (Dec 16 2026 is a Wednesday, so "Saturday" is Dec 19).

- **Sunset Strip at Grand Avenue Pub, Sat Dec 19: now 8:30–11:30 PM.** A
  Facebook event co-hosted by the band and the pub shows 8:30–11:30 PM,
  agreeing with the band's earlier event; the pub's own event outranks its
  monthly calendar's "8 PM". Resolves the needs-review item; the earlier
  event screenshot left `waiting/` for `venues/grand-avenue-pub/`.
- **That Gurl "at the Mill" Sat Dec 19: cancelled (band's post).** We had
  no listing for it (and the post doesn't say which Mill), so nothing to
  remove. Filed in `bands/that-gurl/`.
- Nothing skipped or sent to waiting.

## Inbox run (scheduled, 2026-12-17)

Fifteen files (Thu Dec 17 2026; weekdays checked against dates).

- **Grand Avenue Pub January 2027 calendar** (two screenshots of the same
  post; 26 items): 12 new listings — DJ Audiboi Fri Jan 1 9 PM–1 AM (`dj`),
  Synergy Jan 2, Jack Farina Big Band Sun Jan 3 2–5 PM, Downshift Jan 8,
  Soul Review Jan 16, Some Friends of Mine Jan 23, Switch Track Alley
  Jan 29, Eco Limes Jan 30 (all 8 PM), and Thursday blues 7–9 PM with Mike
  Wheeler (Jan 7), Rodney Brown & Anthony Space (Jan 14), Andrew Duncanson
  (Jan 21), Lee Kanehira (Jan 28). That 70's Band Jan 9, Sean McKee Band
  Jan 15 and Austin Karr Band Jan 22 already listed; `checked` bumped.
  Thursday bingo (4) and Sunday meat raffles (4) left out as before; Dec 31
  "Happy New Year" is already in the blues rule's `skip`. "Andrew
  Duncanson" got his own record rather than the existing "Andrew Duncanson
  & Take a Ride" (the calendar names him alone; same call as Synergy).
- **District:** Karaoke Thursdays flyer, still 9 PM (rule bumped, host and
  giveaways left out). The Midwest Takeover, Sat Dec 19, doors 9 PM
  (Never Normal presents 414 Big Frank, Pronto Spazzout, DJ Tydal Wave,
  DJ Dee Franko): `live-music` like the Ginja Jesus showcase.
- **Murphy's open mic now 6 PM.** The pub's flyer says "Every Wednesday at
  6 PM"; the rule was 7 PM, now 18:00. The Dec 16 headliner is past.
- **Shattered Bar week of Dec 17:** Thursday open mic & karaoke 8 PM (rule
  bumped), Pistol Pete Fri Dec 18 8 PM (also the bar's own event; bumped),
  Don't Tell Mom Sat Dec 19 8 PM, now titled "Ugly Christmas Sweater
  Party". Sunday Funday 11 AM left out (no music named).
- **Neighbors Santa Bingo, Thu Dec 17, 7 PM:** `bingo` (themed night, like
  Hot Rod Nellie's Candle Bingo); prizes left out.
- **SALT:** Paul Bronson Fri Jan 22, 6–8 PM (his Facebook event; `kind:
  artist`; the id matches the adapter's pattern so it defers to this
  hand entry). NYE celebration Thu Dec 31, 10 PM–2 AM, live DJ, $10,
  Tock ticket link; Paul Bronson's dinner set has no time (waiting).
- **Re-checked:** Rollin' Whiskey at Hot Rod Nellie's Sat Dec 19, 8 PM
  (four hours, matches 8–12); Harlan Jefferson at Sheila's Sat Dec 19,
  9–11 PM (live painter left out).
- **Waiting:** Danny Grams at Tap 251, Machesney Park, Fri Dec 18 (no
  Census match for 11700 N 2nd St); Rock & Roll Institute Singer Songwriter
  Show at The Music Box, Sat Dec 19 (no time; two files); SALT NYE flyer
  (Paul Bronson time); Grand Avenue Pub calendar comments (7:30 vs 8 PM for
  Some Friends of Mine).
- Nothing skipped.

## Rascals, Tap 251 and the held list (2026-12-18)

- **Rascals Bar and Grill** (new venue, address confirmed by the user, Census
  match): Vintage Vinyl Sat Dec 19, 8 PM–midnight (the bar's post), and The
  Real Deal Sat May 1 and Aug 7, 2027, 8 PM (the band's schedule). Past held
  nights weren't added. The band's schedule is now fully used, so it moved to
  `bands/the-real-deal/` and its 15 other listings' `source.file` follows.
- **Tap 251** (new venue, address confirmed by the user): no Census match for
  11700 N 2nd St. With the user's OK, coordinates are the N 2nd St (IL 251) /
  Hononegah Rd / Elevator Rd intersection from Census TIGER/Line 2025 roads
  (`tl_2025_17201_roads`). The matching address-range file starts the 11800
  block there, so 11700 is just south of it. Danny Grams tonight, 7–10 PM.
- **`data/held.json` + `npm run held`:** held shows with a known upcoming date
  are now structured, so the list doesn't depend on parsing needs-review
  prose. needs-review keeps the full story, and items with no date (undated
  flyers, possible weekly nights) stay only there.

## Music Box: eight shows and a 7-day full-list check (2026-12-18)

- **Published, confirmed by the user from themusicboxrockford.com:** JF.
  Gaziano & Beat Merchants Dec 18; Rock N Roll Institute Songwriter Evening
  Dec 19 (the held "Fall Two" show); Karaoke & Open Mic Night Dec 29, Jan 12
  and Jan 26; Jason Narducy Jan 16; The Shitunauts with Randy Sabien and Peter
  Mulvey Feb 11 (`lineupPartial`, "& more"); Madeleine Kelson Feb 13. "From"
  prices are recorded as the cover, as before, now with "Tickets from $X." in
  the notes. The karaoke nights keep the earlier title and `karaoke` category,
  with the host's name left out.
- **Miles & Kelly, Dec 23:** notes say the venue's site shows a waiting list.
- **`data/full-checks.json` + `npm run full-checks`:** tonight's Gaziano show
  was missing until today (logged in the miss log). `npm run check` now warns
  when the venue's whole list hasn't been compared for 7 days. It starts from
  2026-12-18, the day the user went through the site.

## Venue Facebook events, Fozzy's reader, quiet sources (2026-12-18)

- **Published 25 shows and one weekly rule** the user confirmed from the venues'
  Facebook events (`source.url` is each venue's Facebook page). Two holds
  cleared: Paul Bronson at SALT Dec 31, 7 PM, and House Brotherhood at Mary's
  Place Fri Jan 22, 8 PM. Pig Minds' Thursday trivia starts Jan 7, so its rule
  skips Dec 24 and 31.
- **Fozzy's reader was broken, not the site.** The bar kept posting, but its
  event sitemaps stopped updating on 2026-11-25, and the adapter only looked
  there, so each run read cleanly and said "no changes". Event pages also write
  the iCal link as `&#38;id=`, which the adapter didn't accept. It now reads
  the events feed (next 10 events) as well as the sitemaps, and takes either
  link form.
- **Quiet sources:** every ingest records the newest event date each source has
  listed (`data/ingest/newest.json`). `npm run quiet` (in `npm run check`, the
  ingest log and the 9 AM notification) warns when none is today or later.
  SALT., Inscape and the library get a longer grace; they're normally sparse.

## Tonight-first layout (2026-12-18, user)

- The home page shows one night only, grouped by type, then a Tomorrow banner.
  The seven-day strip, date picker, filter row, "Later this week" and "Coming
  up" left the home page; the picker and filters are on `/calendar`, and the
  type pages are linked from every footer. Layout rules: DESIGN.md, "Night layout".
- "Every week" moved to `/weekly`. Type pages keep their own weekly list.
- Counts (strip, calendar, banner) are rows, so two sets by one act count once.
- Date pages, the calendar and `/this-weekend` now follow the 4 AM rule too: a
  12:30 AM set is on the night before's page, as on `/tonight`.
- A build between midnight and 4 AM also expands last night's weekly events,
  because the home page still shows last night until 4 AM.

## Tonight's gaps and two January changes (2026-12-18, user)

- **Published for Fri Dec 18** from the venues' Facebook pages: La Noche Buena
  Suena Así (District, hold cleared), Rollin Dubs (Neighbors), one-night Karaoke
  (Maxine's, not a weekly rule), Feestet (Palace, replaces that night's weekly
  Downtown After Dark row). All four are in the miss log.
- **Jan 9, Mary's Place:** The Anys replaces King of the Demons; Middle Class
  Fashion stays. The page's address changed with the act.
- **Jan 2, Shattered Bar:** now No Dice, 7 PM. Random AF's farewell show is held.

## Four more for Fri Dec 18 (2026-12-18, user)

- **Trinadora, Stockholm Inn**, 5:30-7:30 PM: her AllEvents page, third Fridays.
- **Carson Hall, Beloit Club**, 6-9 PM: the club's own event page. New venue
  `beloit-club` (Census match). Its site lists Friday music and allows bots.
- **Mike Williamson Trio, The Butterfly Club**, 7-11 PM: Visit Beloit's standing
  listing (every Friday and Saturday; Patti Armatto Trio on last Fridays), not a
  post for this date. Billed as the Trio there, so it's a new artist next to
  `mike-williamson-and-friends`.
- **Ryan V, Coach's Corner, Belvidere**, 7 PM: his AllEvents event. Ryan V is
  our `ryan-vyborny` (Hard Rock's page for Ryan Vyborny bills him as "Ryan V").
  New venue `coachs-corner` (Census match). The bar's own calendar doesn't list
  bands, so it neither confirms nor contradicts this.
- **Held:** Jones and Owen's Trio, Ho-Chunk Gaming Beloit, Dec 18 and 19 (no
  start time). All five are in the miss log.
- **Butterfly Club, Sat Dec 19 added** (Mike Williamson Trio, 7-11 PM, same
  listing). No weekly rule until the club confirms the holidays and 2027 (user).

## New Year's Eve guide (2026-12-18, user; for review on branch `nye-guide`)

- **One page, one date.** `/new-years-eve` lists `src/lib/nye.ts`'s `NYE`, the
  night running to 4 AM like every other. Order: live music, DJs & parties,
  comedy, karaoke, other. It reuses the night layout (`NightGroups`); in guide
  mode a row also names Rockford, the age limit and a ticket link.
- **After the night** (4 AM Chicago, Jan 1) the page stays with "This night has
  passed"; the home page link goes, in the browser by the visitor's date and
  then at the next build. The page also leaves the sitemap then, as past shows
  do, because nothing links to it. "Last updated" is the newest `checked` among
  its listings, frozen at Dec 31.
- **Weekly Thursday nights aren't assumed.** Dec 31 is in the `skip` of all five
  Thursday rules, so they're off the whole site that night, and `onNye` drops
  any weekly listing as a second guard. Confirmed ones get a dated show.
- **Eight added**, from the venue's, act's or presenter's own event: Emilio
  Salinas (Beloit Club), Dirty Pop (ABC Supply Stadium), Audio Drive (SM&SF
  Club), 45GBABY (Aragona Club), Coyotes of Rock County, Black Light Disco
  (Disco Chicken), Easy Tiger, DJ MaryJane (Mulligan's). AllEvents pages count
  as the organizer named on them. Four new venues, all with Census coordinates.
- **Facts left off:** Easy Tiger states only a $20 VIP price and Coyotes an
  early-bird price ending Dec 20, so neither has a `cover`. Coyotes' 6 AM end is
  the event's listed hours, not a set time, so no `endTime`. Coyotes' title adds
  the kinds of music its event names, since no act is named.
- **Not listed:** the
  IceHogs game, dinners, bowling and kids' parties, a church service.
- **`ageLimit`** is a new optional show field ("21+" or "All ages"), only when
  the source says so. No Dec 31 source does yet.
- **`npm run social:nye`** shows every listing, over as many pages as it takes.
  Page 1 carries the headline, date, counts and page link inside the square
  Facebook crops to. The opening line follows the posting date (to Dec 28, Dec
  29-30, Dec 31). A plain karaoke night leads with its venue on the images. The
  Instagram text gives the page address plus "link in bio", since caption links
  can't be tapped. The flyer pieces moved from `tonight.mjs` to `flyer.mjs`;
  the daily images came out byte-identical for four test dates.
- **Hard Rock, from the casino's December schedule** (2026-12-19, user; 3 inbox
  images). Emily Wendy is 7-9 PM on the Hard Rock Cafe stage; the casino's
  schedule wins over the act's own post (6-8 PM). 7th Heaven ends at 1 AM. The
  other Dec 19, 26 and 31 sets on it match ours; earlier dates are past, and
  Derek Hough (Dec 19) is touring.
- **Exception to the touring-act rule, New Year's Eve guide only:** The
  Righteous Brothers at Hard Rock Live are listed (user, 2026-12-19). Other
  touring Hard Rock Live concerts stay out.
- **`startIsDoors`**, a new show field: the casino gives only "Doors 7PM" for
  them, Ticketmaster refuses bots, and a reseller's "7:00pm" looks like the
  doors time again. Pages, images, posts, RSS and calendar say "doors 7 PM"; the
  Event markup gives the day plus `doorTime`, not a wrong start time.
- **Ingestion keeps a hand-added `endTime`** on a feed's listing when the feed
  gives none and the start time hasn't changed. Otherwise the Hard Rock reader
  would drop 7th Heaven's 1 AM the next time that page changes.
- **Two more times settled** (user, 2026-12-19). Paul Bronson at SALT. is 7-9 PM,
  per SALT.'s own Facebook post (over Bronson's event, 6-8 PM). Shattered Bar
  stays at 7 PM per its December flyer; the 7:30 PM to 1 AM in Stereotype's event
  is in the notes. SALT.'s DJ night also notes the photo booth and champagne toast.
- **Page 1 of the graphics leads with "Big ones"** (user, 2026-12-19): The
  Righteous Brothers, 7th Heaven and Dirty Pop, set by hand in `BIG_ONES`
  (`scripts/social/nye.mjs`). The whole list, those three included, runs in time
  order from page 2. The web page and post texts don't have the section.

## One image for the daily feed post (2026-12-19, user)

- **Replaces "music is never dropped" (2026-10-28) for the feed image only.**
  Facebook crops a multi-page post into a collage that cuts the text off on
  both sides, so the feed post is now exactly one 1080x1350 JPG,
  `social/tonight-DATE.jpg`: "Going out tonight?", 5 acts, and a yellow bar
  pointing to the site. The site still lists everything, and so do the Stories,
  the Reel, the group post and the post text. The numbered feed pages
  (`-1.png`, `-2.png`) are gone. (A 3-act version was drafted and replaced the
  same day, before anything went live.)
- **Pick order** (`scripts/social/picks.mjs`): 1 Hard Rock Casino, 2 any VFW
  event, 3 The Music Box, 4 Mary's Place, 5 big, topical or holiday events
  (named events like "Final Acoustic Fest" too), 6 other music acts by how long
  ago the venue was last picked, 7 other event types, then upcoming live music
  with its day. The first four are always listed when they have an act that
  night; their karaoke and open mics don't count (a VFW's do). One spot per
  venue, even on a short night. With several acts at one venue, the one with two
  sets is picked and the others are alternates.
- **Centred, with 130 px sides** (user, same day). Facebook trims about 98 px off
  each side of a 1080x1350 image shared to a group. Everything is centred and
  text and lines stay between x=130 and 950, on the Stories too; a test fails on
  any ink outside. The Reel's pages and the New Year's Eve images keep 64 px.
- **An act with several sets shows its hours** when every end time is listed
  ("6-8 + 9-11 PM"; "6 to 8 PM and 9 to 11 PM" in the posts), as in the user's
  sample. One set shows just its start.
- **Saved picks** live in `social/picks/DATE.json`. Later runs keep them, and
  `npm run social:swap 2 6` changes one. Untouched suggestions are saved too,
  from the day's first run, so the 5 PM run doesn't change a posted image. A pick
  that's cancelled, postponed, moved or delisted is replaced in its spot and
  reported ("PICK REPLACED"). An always-listed venue added after the picks were
  saved isn't forced in; the run prints "NOT ON THE IMAGE" and how to add it.
- **Post text** (replaced 2026-12-21 by "The daily post text is the user's
  format", below; kept for history) (`scripts/social/post-text.mjs`) follows the user's own Dec 19
  posts. The night's first pick with an event name opens it, then the other four,
  then "ALSO TONIGHT" with everything else (shows starting before noon left out).
  Instagram stops at 20 handles and 2,200 characters ("+ N more on our site").
  Facts come only from the listing and the venue's record ("downtown"). The
  user's sign-off, jokes and lines like "Good music, good cause" stay out of the
  automatic text; they're added by hand. The last line is one of 14 short
  questions in turn (none repeats within 10 days), never asking for a like,
  share, comment or tag.
- **The yellow bar** says "See tonight's full lineup" only when there are more
  shows tonight than the poster lists (morning shows don't count), else "See the
  full week". Its second line names only kinds listed from tonight through the
  next 7 days.
- **No web address in the Facebook post:** "the address is on the
  poster". Instagram says the link is in the bio. (Replaced 2026-12-21: Facebook
  now ends "Full week: 815live.com", see below.)
- **The Reel is unchanged.** It was built from the numbered feed pages, so those
  pages are still drawn, as working files in `social/reel-frames/`.
- `sharp` (already installed through Astro) is now a listed dev dependency: it
  writes the JPG.
- **Event names stay when an act's name is inside them** (user, 2026-12-20): "The
  Ginja Jesus Toy Drive" was dropped because it names Ginja Jesus. The daily image,
  Stories, Reel and post texts now show the whole title whenever it adds something
  the act names don't (`eventName` in `src/lib/names.ts`). "An Evening with A & B"
  beside A and B still adds nothing. When such an event leads the post, it opens
  it: "The Ginja Jesus Toy Drive is tonight at District, 6 PM, with ...".

## Quiet nights, the Story and the Reel (2026-12-20, user)

Built to the user's own Dec 20 poster, Story and Reel. Where this differs from "One
image for the daily feed post" above, this stands.

- **Quiet nights:** other event types fill the 5 spots, then upcoming shows: The Music
  Box and Mary's Place first, then the soonest, printed in date order. The headline
  is then "Tonight + coming up", and the bar's second line "Karaoke, bingo, trivia +
  open mics too". An upcoming show gives its day with the time, in pink.
- **The poster shortens an event named after an act** whose name is right above it:
  "Toy Drive". The posts give the full name. "Long-Shot Unplugged" is the act's name
  in both.
- **The Story and the Reel show the same 5 acts as the poster,** one of each, even on
  busy nights. The Stories with the whole lineup and the old multi-page Reel are gone;
  the whole lineup is in the post texts and on the site.
- **Reel:** 15 s, same music; the acts come in one at a time, all by 3 s, then it holds.
  Its last frame is the Story image.
- **Margins on the Story and the Reel:** x=162-918, y=220-1536 (this replaces 130-950
  on Stories). A test fails on anything outside.
- The group post's upcoming shows are the poster's.
- **Facebook text closes with "Full week: 815live.com"** (2026-12-21, user); Instagram
  keeps "Times, towns, and the rest of the week: link in bio." (Replaced the same
  day by "The daily post text is the user's format", below.)

## The daily post text is the user's format (2026-12-21, user)

The one-image-post merge changed the wording of the daily Facebook and Instagram
texts without being asked. The user posted Dec 20 and Dec 21 by hand in their own
format, and that format is the user's. It replaces the Dec 19 "Post text" section
and the Dec 21 "Full week: 815live.com" line above. Never change its wording or
layout unless the user asks for that specific change in the current session
(CLAUDE.md).

- **Header:** the Reel's caption line from `tonight.mjs`: "Tonight + Coming Up in
  the 815 🎶" with upcoming shows in the post, else "Tonight in the 815 🎶" (a
  long date in place of "Tonight" for another date; "Coming Up in the 815 🎶"
  when nothing is on tonight).
- **TONIGHT:** one bullet per listing that night, the picks and everything else, in
  start-time order (12:30 AM sets last). Start times only. Shows before noon stay
  out, as before. "• Act at Venue, 7 PM"; a named event gives its name first and
  the acts after the time: "• The Ginja Jesus Toy Drive at District, 6 PM: Ginja
  Jesus + RSN Hendo + ...". The town goes in parentheses after the venue when it
  isn't Rockford. A library branch goes in parentheses too: "Rockford Public
  Library (Main Library)".
- **COMING UP:** the poster's upcoming shows: "• Wed, Dec 23: A Holiday Evening
  with Miles & Kelly (Miles Nielsen + Kelly Steward) at The Music Box, 7:30 PM".
  An event name that is just the act's name, or that holds every act's full
  name, is given once.
- **Closing:** "Full week: https://815live.com" (Instagram: "Full week: link in
  bio"), "Got a show? shows@815live.com", a blank line, then "#Rockford
  #RockfordIL #LiveMusic #815" (Instagram adds the picks' town tags after
  #RockfordIL). Instagram keeps its limits: 20 handles, 2,200 characters, "+ N
  more on our site" when the list is cut.
- **Gone:** the opening sentence about the top pick, "More good reasons to go out
  tonight", "Downtown needs us too", "ALSO TONIGHT" and the rotating closing
  question.
- **Tests:** `tests/social-post-text.test.ts` runs the daily script on a snapshot
  of the Dec 20 and Dec 21 listings (`tests/fixtures/post-text/`) and must give
  the posted text line for line, without the hand-added "Doors at 5, $10, all
  ages".
- The group post (`group-post.mjs`) and the Reel caption (`reel.mjs`) have their
  own formats and weren't changed.

## Inbox run (scheduled, 2026-12-21)

Fourteen files (Mon Dec 21 2026; weekdays checked against dates).

- **New:** at District, Hip-Hop & R&B Bingo: Christmas Edition, Wed Dec 23,
  7-9:30 PM (`bingo`; the DJ and host are left out), Wednesday After Next
  Christmas Party, Wed Dec 23, doors 9 PM ("Vibes by Tydal Wave": `dj`,
  existing `dj-tydal-wave`; the food vendor is left out), and Naughty vs Nice
  Pajama Jam with DJ Nunu, Thu Dec 24, doors 9 PM (`dj`). Doors listed as the
  start with a "Doors 9 PM" note, as for The Midwest Takeover. Emilio Salinas
  at Poison Ivy Pub (Roscoe), Wed Dec 23, 5:30-8:30 PM. Pistol Pete at the
  Grand Slam (Beloit), Sat Mar 20, 2027, 7-10 PM (the bar's own event).
  Mustang's New Year's Eve with DJ JOZ (new artist `dj-joz`), Thu Dec 31,
  9 PM, no cover (`cover: null`).
- **Re-checked** (checked bumped, `source.file` added): Mulligan's Winter
  Solstice Bingo (today; end 9 PM added), Shattered Gift Bingo Dec 23, Justin
  Jones at Tipsy Hog Dec 26 (end 9 PM added), Whiskey's Roadhouse Sunday
  karaoke (9 PM-1 AM; end added, host left out).
- **Held:** CJ's Public House holiday parties (Dec 25, Dec 31) and Buchanan
  St Pub's "Bad Santa" (Dec 25): no entertainment named. See needs-review.
- **Skipped, not a show:** The Music Box holiday hours; an artist's album
  cover-photo announcement.

## Inbox run (scheduled, 2026-12-21, midday)

One text file of venue-checked listings (Mon Dec 21 2026; weekdays checked).

- **New venues** (Census matches): Culinary Underground, 416 S Main St,
  Rockford, and Rockford Public Library's Main Library, 215 N Wyman St
  (`rockford-public-library-main`, separate from the Nordlof Center).
- **New:** Monday Trivia Night at Culinary Underground, weekly Mondays
  7-9 PM, free (`trivia`; the venue's event page). Cocoa & Carols: A Winter
  Solstice Sing-Along at the Main Library, today 3-4 PM, free: `other`. No
  performer is named; a public carol sing-along is closer to karaoke than to
  a music act (the Magtones sing-along on Dec 5 was `live-music` because a
  band played it).
- **Held:** Xtreme Bar Bingo at The Rock Bar & Grill (Beloit WI) today. The
  7 PM is inferred from the bar's other nights, not stated. No venue record
  yet. Its weekly nights are in needs-review, not added.
- **Not listed** (the file itself says they're unconfirmed): a Janey's Lounge
  Monday open mic, Trop Club Monday karaoke, and Murphy's Christmas Movie
  Trivia on Dec 22.
- The file covers three venues and has an open question, so it's in
  `waiting/` as `2026-12_checked-listings-dec-21.txt`.

## 2026-12-22 (interactive): inbox, 17 files

- **Added:** District "Drinksmas After Dark", Fri Dec 25, 9 PM-1 AM, DJ Tydal
  Wave and DJ Famous Shon (`dj`). Benny's @ Nest, DJ Slick, Sat Dec 26,
  9 PM-1 AM, no cover, 21+. The Top Rooftop Bar & Lounge (new venue, 416 S Main
  St, 12th floor of the Embassy Suites; Census match): New Year's Eve, 6 PM-1 AM,
  DJ (unnamed, like Grand Avenue Pub's DJ Night), $85, from its own site.
- **Hot Rod Nellie's NYE karaoke moves from 8:30 to 8 PM.** The bar's own
  Facebook event (Dec 22) says 8 PM; its November events board said 8:30. The
  newer venue post wins (as with Mary's Place, Oct 30).
- **Re-confirmed, `checked` bumped:** Chris Lewis at The Hunt Club Dec 26;
  The Mystery Dates at Rock-A-Bago Dec 26 (the event says 7:59 PM, kept as 8 PM,
  as with "8:01 PM" before); Austin Karr and the Rock River Revival Band at Grand
  Avenue Pub Jan 22; Fozzy's VJ Eddiemix Fri Dec 25 (the flyer says only "this
  Friday"; the listing already had the date).
- **Tipsy's Tavern venue created** (6450 E Riverside Blvd, Loves Park; Census
  match) from the address on its Dec 26 flyer. The Dec 18 held item is past and
  dropped.
- **Skipped:** Broken Oar's Arctic Winter Bar (The Allstars Dec 23, Blackberry
  Jam and Hairbanger's Ball Dec 26, LP Vinyl Dec 27): it's in Port Barrington,
  not the 815 area. Lisa's Brick House, Sterling: out of area. The GOAT's
  Christmas Eve day party: no music or listed kind of night. Nauti Nauti at the
  Rockford American Legion, Jan 9: cancelled, and we had no listing.
  Mustang's Ugly Sweater Party Dec 19: past (filed under the venue).

## 2026-12-22: daily social files trimmed (user)

- `social:tonight` no longer writes `tonight-DATE-tags.txt`,
  `-fb-tag-by-hand.txt` or `-rockford-group.txt`. It still writes `-fb.txt`,
  `-instagram.txt`, `-notes.txt`, the `.jpg` and the Story `.png`; `social:reel`
  still writes the `.mp4` and `-reel.txt`. `groupPost` is gone from
  `group-post.mjs`; its time and town helpers stay (post texts, feed image, NYE
  posts). Old files of those names in `social/archive/` are left as they are.
- `-story.png` is kept for now: the Reel reads it as its last frame, and the
  9:30 watchdog and the daily notification count it. The user decides.

## 2026-12-22: single-act feature posts (`npm run social:feature`)

- The Rollin' Whiskey feature (Dec 19) wasn't made by a script in the repo, so
  `scripts/social/feature.mjs` now draws that layout from a listing: wordmark
  and date label, the act in Anton, a photo or (no `--photo`) a text panel of
  `--fact` lines, an optional "Also" strip (NYE ones link the guide), and the
  black time/venue/town band. Post texts stay hand-written.
- First use: Emilio Salinas at Poison Ivy Pub, Wed Dec 23. No photo with
  permission to reuse was found on his own pages (Wix site, YouTube), so it's
  the text panel. Facts from his Wix site: acoustic singer-songwriter, born and
  raised in Rockford, plays pop. The tape helper with `boxShadow: 'none'` draws
  a stray black box in satori, so the date label is a plain yellow block.

## 2026-12-22: held items settled (user)

- **CJ's Public House "Karaoke Bingo", Tuesdays at 8 PM from Dec 22:** listed
  as `karaoke` (user's call on the mixed night), weekly rule
  `cjs-public-house-karaoke-tuesday`. No host name.
- **Dropped:** "One More Song for Paulie" at CJ's, Sun Dec 27 (a private
  person's celebration of life; user chose not to list it). Town Hall Lounge
  Christmas bingo, Dec 22 (still no address for the bar, and the night is
  today). Tipsy's Tavern DJ Graves "Friday, December 26th" (Dec 26 is a
  Saturday; likely last year's flyer). Their files moved to `skipped/`.
- The Dec 18 Tipsy's flyer moved from `waiting/` to `venues/tipsys-tavern/`.

## 2026-12-22: no daily Story PNG (user)

- `social:tonight` no longer writes `tonight-DATE-story.png`; the user posts
  the Reel to Stories through Meta. `reel-frames.mjs` draws the Reel's last
  frame from the poster itself (the same 1080x1920 image the PNG was).
- Outside the repo, same day (backups `*.bak-2026-12-22`):
  `~/.local/share/zwatch/zwatch-815live-check.sh` now looks for
  `social/tonight-DATE.jpg` at 9:30, and `~/.local/bin/815live-inbox.sh`
  counts and lists only the `.jpg` in the notification.


## 2026-12-23: daily job no longer dies silently

- The 9:31 run made every social file, then exited 1 with no message:
  `fingerprint()` in `~/.local/bin/815live-inbox.sh` ran `cat` on a `.png`
  glob that matches nothing since the Story PNG was dropped, and `set -e`
  stopped the script. It now hashes only the files that exist.
- Any unexpected exit now writes the line and command to the run log and
  `runs.log` and sends one critical desktop notification ("CRASHED").
  Skips and failures the script already handles are unchanged.
- Outside the repo; backup `815live-inbox.sh.bak-2026-12-23_errtrap`.

## 2026-12-23: social/ top level is only today's posts (user)

- `social:nye` now writes to `social/nye/` and `social:feature` to
  `social/features/` (`--out` still overrides). Existing files were moved.
- `social:archive` (9 AM job) also moves `nye-YYYY-*` to `archive/YYYY-12/`
  from January 2, and a feature's image and texts to `archive/YYYY-MM/` the day
  after its show.
- **How it knows a feature's date:** `social:feature` writes
  `815live-feature-<act>.json` (show id and date) next to the image. No usable
  date there: the feature is left alone. If a show's date changes, rerun
  `social:feature`. The Emilio Salinas one was written by hand (Dec 23).

## 2026-12-23: Inbox run (scheduled)

1 file. Fozzy's DJ Visio flyer, "This Saturday Night, starting at 9PM", no
date; it arrived Wed Dec 23, so Sat Dec 26 (weekday checked). It matches our
existing listing, and Visio's earlier Fozzy's dates were Fridays, so this is a
new flyer, not an old one re-saved.
- **Re-confirmed, `checked` bumped:** DJ Visio at Fozzy's, Sat Dec 26, 9 PM
  (`data/shows/2026-12-26-fozzys-dj-visio.json`), `source.file` set to
  `venues/fozzys-bar-and-grill/2026-12_dj-visio-this-saturday.jpg`.
- Nothing skipped or waiting.

## 2026-12-24 (interactive): inbox, 13 files

Filed in one session, then checked image by image, tested and pushed in a second.

- **New:** Jingle Jingle Twerk, DJ Dez and DJ Tydal Wave, Spider on Quinta,
  tonight, 9 PM, 21+ (`dj`). DJ B-Side, CJ's Public House, Fri Dec 25, 8 PM
  (`dj`; its held entry is removed). New Year's Eve Open Jam, The Music Box, Thu
  Dec 31, 9 PM, free. Mike Owens, Tad's on the Rock, Fri Jan 1, 2-5 PM. BB & The
  Billies, The Music Box, Fri Feb 5, 8 PM, free. Dan Tedesco + Dave Tamkin, The
  Music Box, Thu Feb 18, 7:30 PM, from $15.08. Shifty Boys Unplugged, Stumpy's
  Pub, Sat May 8, 8-11 PM.
- **New venues:** Spider on Quinta and Stumpy's Pub (5801 Columbia Pkwy,
  Rockford).
- **Spider on Quinta's address is 1111 5th Ave, not the flyer's "1111 5th
  Street".** Rock River Current gives 1111 Fifth Ave, and the Census geocoder
  matches it.
- **The Music Box open jam is `live-music`, not `open-mic`:** a named band, Miles
  Nielsen & The Rusted Hearts, hosts it as the house band. The notes say to
  bring an instrument.
- **BB & The Billies is listed at 8 PM,** the venue's own post, over DICE's 7:30
  (needs-review).
- **Facebook event times shown in GMT** were converted: Stumpy's "May 9, 1-4 AM
  GMT" is Sat May 8, 8-11 PM, which its own text also says.
- **Re-confirmed, `checked` bumped:** Decades at Best Dam Bar Dec 26, Justin Jones
  at Tipsy Hog Dec 26, The Real Deal at Kings Dec 31, Benny's @ Nest Thursday
  karaoke (its post says it's on tonight, 8 PM to midnight).
- **Skipped:** The GOAT's Christmas Eve day party (no music or listed kind of
  night), Nauti-Nauti in Fort Atkinson WI on Jan 9 (out of area), a radio
  track-of-the-day post (not a show).
- **Waiting:** A Night for Paulie at Rue Marché, Dec 26 (needs-review).

## 2026-12-24: open questions settled (user: "use your best judgement")

- **A Night for Paulie, Rue Marché, Dec 26: not listed.** A private person's
  celebration of life with no entertainment named, handled like "One More Song
  for Paulie" (2026-12-22). Held entry removed; file moved to `skipped/`.
- **The three new Music Box shows are 18+** (Dec 31, Feb 5, Feb 18). Each one's
  DICE page says "This is an 18+ event". `ageLimit` was briefly removed because
  only the venue's post had been checked, then restored the same day.
- **BB & The Billies stays at 8 PM,** the venue's own post. The conflict with
  DICE stays in needs-review.
- **Tonight's picks:** DJ Dez + DJ Tydal Wave at Spider on Quinta takes spot 5,
  replacing Benny's @ Nest karaoke.
- **BB & The Billies changed to 7:30 PM, doors 6:30** (later the same day,
  replacing the 8 PM call above): the user found 7:30 PM on the live website, and
  DICE's event data says the same.

## 2026-12-24: Inbox run (scheduled)

1 file: Murphy's "December Headliners" open mic flyer (Wednesdays Dec 2, 9, 16
and 23, past; Dec 30, upcoming; weekdays checked).

- **No listing change.** The weekly open mic rule already covers Dec 30, and
  headliners given by first name only aren't stored, as before. The flyer says
  7 PM, but it's the graphic already filed on Dec 1, and the pub's later Dec 16
  flyer says 6 PM. The rule stays at 6 PM and `checked` isn't bumped.
- **Waiting:** the flyer, for the 6 or 7 PM question (needs-review).

## 2026-12-26: Instagram removed (user)

815live no longer has an Instagram account, so nothing here makes Instagram
posts or stores Instagram handles any more. Entries above that mention
Instagram are history.

- **Site:** the footer links to Facebook only.
- **Posts:** `social:tonight` writes `-fb.txt` and `-notes.txt`; `social:nye`
  writes `-fb.txt` and `-groups.txt`; a feature post has one text, `-fb.txt`. The
  handles, the 20-mention and 2,200-character limits and "link in bio" are gone.
  The Facebook text, the daily image, the picks and the Reel are unchanged.
- **Venues:** `social` holds `fb`, `fb_verified` and `large`. `social:handles`
  reports Facebook Pages only.
- **Kept:** a venue's or band's own Instagram post can still be a listing's
  source ("Instagram post" in `src/lib/data.ts`), and an artist's own Instagram
  link is still accepted in `data/artists`.

## 2026-12-26: Free page removed (user)

Most listings have an unknown cover, so a Free page wrongly suggested that
everything else costs money.

- **Gone:** `/free`, its sitemap entry, and every link and button to it (filter
  row, type buttons, /tonight, /tomorrow, footer). A night with nothing on has
  no type buttons, so its button row isn't printed. The "Also happening" block
  went too: only /free still used it.
- **Redirect:** `/free` goes to the home page with a 301 (`public/_redirects`).
- **Kept:** the Free badge on listings and weekly nights, `cover` (`null` is
  free, left out is unknown) and `isAccessibleForFree` in the JSON-LD.

## 2026-12-26: Inbox run (scheduled)

4 files.

- **New:** New Year's Eve Party at Murphy's Pub & Grill, Thu Dec 31, 9 PM to
  close (`dj`; "close" gives no end time), and New Year's Eve Glow Party with DJ
  Slick at Benny's @ Nest, Thu Dec 31, 8:30 PM-12:30 AM (`dj`). Benny's Facebook
  event starts at 7 PM; the flyer's DJ hours are the listed time and the notes
  say "Party from 7 PM". Neither gives a cover, so `cover` is left out.
- **Murphy's DJ is one act, new artist `dj-jbhvnfun`:** the flyer prints "DJ JB
  HVN FUN" on two lines; the pub's November posts typed it "DJ Jbhvnfun".
- **Murphy's flyer has no date beyond "New Year's Eve".** It arrived Dec 26, so
  it's taken as this year's.
- **Karaoke at both bars that night:** each party overlaps the weekly Thursday
  karaoke, so it's treated as replaced. The rules already skip Dec 31; both held
  entries are removed.
- **Buchanan St Pub, Dec 31: not listed.** The pub replied by email that there's
  no DJ or band. Held entry removed; the reply is filed under the venue.
- **Waiting:** a second, identical copy of CJ's Public House holiday hours (Dec 31
  party still has no entertainment or start time).

## 2026-12-27: Miles Nielsen first in the daily picks (user)

- **Always on the image:** a Miles Nielsen show, solo or with the Rusted Hearts,
  tonight or in the next 7 days, ranks ahead of every venue, Hard Rock included,
  and is first in its section (Tonight or Coming Up). Picks already saved stay
  put; the notes point him out if they leave him out. The post text keeps its
  start-time order.
- **Jams:** a title with "jam" still keeps a show out of Coming Up, except his
  shows, and shows at The Music Box and Mary's Place with a named act.

## 2026-12-27: Nordlof Center moves to the library's RSS feed (user)

- **The library asked for it:** `rpl-nordlof` now reads the RSS link they gave us
  and nothing requests their calendar feed. Same User-Agent, at most one read a
  day (`run.ts` skips it if it was already read that day).
- **Reach:** the link says `"days":1`, but on Dec 27 it listed 50 events, Jan 6 to
  Dec 28, 2027. 50 may be the feed's limit.
- **Concerts only, linked to their event pages.** The four coming up (Jan 30,
  Feb 6, Mar 13, Apr 24) were already entered from Crossroads. Those entries stay
  (6 PM show, 5 PM doors; the library gives 5 PM), with the library's event page
  as the source link and Crossroads' page in `source.also`.
- The library spells the Feb 6 act "Steven Hull Band"; Crossroads' flyer has
  Stephen Hull Band, which stands.

## 2026-12-28: Inbox run (scheduled)

21 files (weekdays checked against dates).

- **New:** at District, Hip-Hop & R&B Bingo: End of the Year, Wed Dec 30,
  7-9:30 PM (`bingo`, free entry; DJ and host left out); New Year's Eve Party,
  Thu Dec 31, doors 9 PM, DJ Hype Em Up and DJ Jay Jefe (new artist) (`dj`; free
  before 10 PM, later cover unknown, so `cover` is left out); La Primera Fiesta
  del Año, Sat Jan 2, doors 7 PM, with Banda Empresa Sinaloense, Los de Oro and
  Los del 608 (new artists) and Los 3 Aces. That post's Eventbrite link is cut
  off, so there's no ticket link. DJ Cachorro (new artist) at Broadway Joe's, Dec
  31, 9 PM. New Year's Eve karaoke at Wild Cherries, 8:30 PM. Paul Bronson at
  Neighbors, Sat Feb 27, 8-11 PM.
- **District's Thursday karaoke and Hideaway on Dec 31:** treated as replaced by
  the party, as at Murphy's and Benny's. Both held entries are removed.
- **Changed:** Shattered Bar's New Year's Eve starts at 7:30 PM, not 7 (its new
  flyer agrees with Stereotype's event), and is titled NYE Masquerade Party. The
  Real Deal at Kings moves from 9 PM-1 AM to 8 PM-midnight (the band's event was
  "at 9pm" and is now "at 8pm"); the allevents.in link still says 9 PM, so it's
  dropped. Neighbors' New Year's Eve gains Bailey Evert (new artist) and is no
  longer marked `lineupPartial`.
- **Re-confirmed, `checked` bumped:** on Dec 31, Emily Wendy at Hard Rock, Dirty
  Pop at ABC Supply Stadium, DJ Dez at Fozzy's, and karaoke at Hot Rod Nellie's
  and Rock-A-Bago (midnight end added); JT Wells at Tipsy Hog Jan 1; Pat Pojas at
  Rock-A-Bago Jan 2 (11 PM end added).
- **Waiting:** District's Taco Tuesday (no time or date), Wild Cherries' Dec 30
  bingo (no time), Paul Bronson in Genoa Feb 13 (area call).
- **Skipped:** Wait, What? at Jimmy D's District, Arlington Heights, Jan 14 (out
  of area); the celebration of life at CJ's, Dec 27 (past); a basketball event
  (not a show).

### Same day, by hand: New Year's Eve check

- Every Dec 31 listing from this run was compared again with its source image.
  All match. Kings, Broadway Joe's, Wild Cherries, Neighbors and Shattered have
  no website, and District's own site doesn't mention the night, so the Facebook
  posts and events stand as the sources.
- District's Dec 31 and Jan 2 posts give only a door time, so both now use
  `startIsDoors` ("doors 9 PM", "doors 7 PM") instead of a note.
- **The Real Deal at Kings, Dec 31, stays 8 PM-midnight** (user's call, after a
  brief switch to 9 PM): go by the band's Facebook event, not its earlier post.

## 2026-12-30: Inbox run (scheduled)

- **Published:** Chris Lewis at Loves Park VFW Post 9759, Thu Dec 31, 9 PM-1 AM,
  free (the post's own flyer; raffle left out).
- **Sea Pub karaoke is weekly, every Friday from Jan 8, 2027** (email forwarded
  by the user), replacing the 2nd and 4th Friday schedule. New rule
  `sea-pub-karaoke-friday`, 9:30 PM-1:30 AM, free as before; it skips Jan 1. The
  dated Jan 8 and Jan 22 listings remain because the run couldn't delete them;
  `checked` bumped (see needs-review).
- **Past, already listed:** Emilio Salinas at Poison Ivy Pub, Dec 23; filed only.
- **Waiting:** Best Dam Bar's Dec 29 post names Acoustic Axis for New Year's Eve
  where we list Rollin' Whiskey; an unnamed act at Pig Minds Jan 30 (cropped).
