# Needs review

Listings and facts that were found but not published because something is
uncertain. Each entry says what was found, where, and what's unclear.
Publish by adding the JSON under `data/` once resolved.

Every held show with a known, upcoming date also has an entry in
`data/held.json`, which `npm run held` reads. Delete the entry when the show is
published or dropped.

## Music Box: "Tuesday Night Music Club" (Oct 27)

Listed as live music from the venue listing the user pasted ("Hosted by Mossy
Vaughn", free). Unclear whether it's a weekly night, and whether it's a jam or
open session (which would make it `open-mic` and keep it out of the quiet-night
graphic's highlights) or a booked show. The venue site renders its listings in
JavaScript and a web search found nothing. If it's weekly, make it a
recurring rule.

## Best Dam Bar: Halloween Music Bingo, Mon Oct 26

The bar's Facebook post (about 1:27 PM on Oct 26) says "Tonight's Halloween
Music Bingo". No time, and no regular music bingo night is on file, so it
isn't listed.

## Screw City Tavern: Acoustic Fridays and Saturday live music

The venue's events page says acoustic performers play Fridays (October–May)
and bands play Saturdays, with details posted on Facebook only. No times or
performers on the venue site, so not published. Karaoke (every other Thursday, 7–11)
and Name That Tune (Mon 7–9) are published.

## Whiskey's Roadhouse: monthly open stage after December

The host band's Facebook event (2026-10-29 inbox) gives the dates Sept 4,
Oct 2, Nov 6 and Dec 4, sign-up 7:30 PM, so Nov 6 and Dec 4 are published as
one-off `open-mic` shows. Recurring rules are weekly only (a first-Friday rule
would need an `nth` field), so 2027 dates need adding when they're posted.
Weekly karaoke (Wed & Sun, 9 PM) is published.

Update 2026-12-13: the host's 2027 flyer gives Jan 8, Feb 5, Mar 5 and
Apr 2 at 8 PM; all four are published. The Jan 8 event page says 7:30 PM
(as in past months, probably sign-up), so that listing starts 7:30 and
notes both times; Feb–Apr follow the flyer's 8 PM. Dates after April
still need adding when posted.


## Town Hall Lounge: Halloween party, Sat Oct 31

A flyer (inbox, 2026-10-24) says Town Hall Lounge has a Halloween party on
Saturday, October 31, 8 PM to 1 AM, with live music by Sturm & Ricotta (Mark
Sturm and David Ricotta), and that it's part of a pub crawl. Not published:
the flyer gives no town or address, and searches found no "Town Hall Lounge"
in the Rockford area. Needs the venue's location (and a website, if any).
The flyer is in `waiting/`.



## Rue Marché: karaoke Thursday–Saturday

The River District's bars & nightlife page (riverdistrict.com/bars-nightlife/)
says Rue Marché "dominates karaoke on Thursdays, Fridays, and Saturdays". The
bar has no website of its own. Its "Rue-Loween" flyer (2026-10-26 inbox) gives
karaoke Fri Oct 30 and Sat Oct 31, 9 PM–2 AM; those two nights are published as
one-off shows. Whether 9 PM holds every week (and for Thursdays) is unconfirmed,
so the weekly rules still wait for a regular start time.

## District: Tuesday jam night

District's own home page lists a Tuesday "District jams night" and a
Wednesday DJ battle, both with no time. Thursday karaoke is
published (9 PM, from a District flyer the user sent). The events page and
its TicketWeb page had no upcoming shows (2026-10-24).

## Karaoke tips not confirmed (Facebook thread, 2026-10-24)

A "What's Happening in Rockford IL?" group thread the user pasted named these.
None could be confirmed from a source we're allowed to use, so nothing is published:
- **The Filling Station** (New Milford): Fri/Sat 9–2 per commenters; no venue site found.
- **Windsor Pizza Parlor**, **Attitudes Bar & Grill** (Machesney Park),
  **The Office Niteclub** (513 E State St, Sundays), **Rockton Inn**
  (Tue–Fri after 8), the Loves Park food park: no venue source found.

## J&A Karaoke: November schedule

The DJ's flyer is an "October Schedule" (Rock-A-Bago Sun, Benny's Roscoe
Tue/Sat, Benny's @ Nest Thu, Broadway Joe's Fri), so the Rock-A-Bago, Benny's
Roscoe and Broadway Joe's rules carry `"months": [10]` and stop after Oct 31.
Benny's @ Nest's Thursday is weekly per the bar's own "Every Thursday" flyer.
Extend or replace the rules when the November schedule is out.


## Rock and Roll Institute: winter camp show, Sat Jan 2, 2027

The user pasted the group's July post about its summer show (Sun Jul 26, at
Hard Rock; $20 at the door, doors 2 PM). That show is past. The group's site
(rocknrollinstitute.com, robots allows) lists a 2026 Winter Camp, Dec 29 –
Jan 2, ending in a show on Sat Jan 2, 2027 at Hard Rock Live Rockford, with no
showtime or ticket price yet. Publish under hard-rock-casino-rockford once a
time is posted (the Hard Rock adapter may also pick it up from the casino's
event pages). Student bands, so list it as one show with the group as the act.

## From the Facebook "concert" search (2026-10-25)

- **Benefit for Knott Us Band**, Fri Jan 8, 2027, 6 PM, Lyran Society
  (Rockford). Knott Us looks like a Chicago youth blues band, and no address
  for the Lyran Society was found. Needs the hall's address.
- **A Tribute to Elvis by Logan Ramey**, Sun Nov 8, 3 PM, "575 Beloit Rd":
  the paste gives no venue name or town, and the address didn't turn up in
  searches.

## Splitter's Bar & Grill: Oct 30 fourth band

Splitter's is the bar inside Park Lanes, 5318 N 2nd St, Loves Park (venue now
published). Fri Oct 30 "Metal Night" is published from C&L Sound's flyer
(2026-10-26 inbox: music 8 PM, free, 21+): Our Dying Whisper, Sworn to None,
Thorgrim, plus a fourth band whose logo is unreadable (looks like "Ixdaunh"),
so it's marked `lineupPartial`. (Sat Oct 31 On The Rocks is now published,
8 PM–midnight, from the band's Facebook event, 2026-10-29 inbox.) The
October flyer stays in `waiting/`.

## Hot Rod Nellie's: "Halloween Pre-Game with Holly", Fri Oct 30, 8:30 PM

From the bar's events list (user paste; pasted again 2026-10-26, now in
`waiting/2026-10_hot-rod-nellies-events.txt`). It isn't clear whether Holly
is a musician, a DJ or a bartender. Publish as live music if Holly performs.
~~The same list's Nov 25 "candle bingo & karaoke following" has no karaoke
start time~~: resolved 2026-11-21 (evening). The bar's own Facebook event
says "karaoke w/Pablo @9PM"; published as a 9 PM `karaoke` one-off.

## Broadway Joe's: Halloween party with DJ Karlo, Sat Oct 31 (no start time)

From the user's paste of the Facebook event "Nightmare on Broadway": DJ Karlo
(EJ DJ's), costume contest at 11 PM, 7 hours long. No start time is given, so
it isn't published. Add as a `dj` show once the start time is known.

## District: "Baddies Halloween Bash", Fri Oct 30, 9 PM

From the user's paste of District's Facebook events. The listing doesn't say
whether it's a DJ night, a band or a party, so it isn't published. Add it
(likely as `dj`) once the format is known.

## DJ nights mentioned but not publishable (2026-10-25 sweep)

- **The Office Niteclub** (513 E State St): directory and guide listings
  mention DJs on Friday and Saturday nights; no times and no venue source.
- **Sheila's Daiquiri Lounge**: "DJs on the weekends" appears only in a Rock
  River Current article (blocks Claude).

## Grand Avenue Pub, November: names read from a cropped calendar

Published as read; confirm when there's a second source (the pub's site or
the bands' pages). The calendar image's right edge is cut off through the
Saturday column, so these names may be incomplete:
- **Nov 7 "Shuffle This"**, **Nov 21 "Soul 2 Soul"**: published under those
  names.
- **Nov 13 "Synergy"**: resolved 2026-10-30. The Synergy Band's own flyer
  shows that date and time, so the show now points to `the-synergy-band`. The old
  `data/artists/synergy.json` has no shows left but is still in the repo; the
  scheduled run wasn't allowed to delete it. Delete it.

## Boxcars Pub & Grub (Clinton, WI): Addison Johnson, Wed Oct 28

A screenshot of a post in the "Support The Live Music Experience in Freeport,
IL, Rockford, IL and Beyond!" group (2026-10-26 inbox) says Addison Johnson
plays "The Room" at Boxcars Pub & Grub on Wed Oct 28 at 7:30 PM, with $25
tickets at the bar, online, or at the door. The weekday matches 2026. Not
published: Clinton is about 10 miles east of Beloit, so it's probably a bit
more than 30 minutes from downtown Rockford, a borderline call under the area
rule. Also, the venue's address and ticket link are unverified. The screenshot
is in `waiting/`.

## Mort's Pub: The Regal Beagle, Sat Oct 31, 8–11 PM

A Halloween flyer (2026-10-27 inbox) says "Regal Beagle" plays "Morts Pub" on
Saturday, October 31 (weekday matches 2026), 8–11 PM. The flyer gives no town.
The only nearby match found is Mort's Bar & Grill, 114 S Chicago Ave, Freeport
(Enjoy Illinois listing), a different name. Confirm it's the same place (and
that the band is local) before publishing. The flyer is in `waiting/`. A
second copy came in the 2026-10-28 evening inbox, still with no town; a web
search found no link between the band and Mort's in Freeport. Also in
`waiting/`. A third copy (2026-10-30 inbox), same flyer, still no town; in
`waiting/` as `2026-10_morts-pub-regal-beagle-3.jpg`.

## ~~Rascals Bar and Grill: venue address~~

Resolved 2026-12-18: the user confirmed 5223 Torque Rd, Loves Park 61111
(Census match), so the venue is `rascals-bar-and-grill`. Published: Vintage
Vinyl Dec 19, The Real Deal May 1 and Aug 7, 2027. The October and November
nights held here (Halloween, Bingo for a Cause, the November band line-up)
had passed and were not added. All the files are in
`venues/rascals-bar-and-grill/`, except The Real Deal's schedule, which is in
`bands/the-real-deal/`.

## RPL Nordlof Center: library times vs. Crossroads times

The library calendar lists every Music Off the Rock show at 5 PM (Oct 28 at
5:30 PM), while our entries, from Crossroads Blues Society, say 6 PM with
doors at 5. The `rpl-nordlof` adapter keeps the hand-entered shows and logs
the mismatch each run. Oct 28 (5:30 vs 6:00) is the only one that isn't
simply the door time. The band's own Facebook event (2026-10-27 inbox) says
"Doors at 5pm, Show at 6pm", matching our entry.

## Mary's Market Roscoe: Dec 24 and Dec 31

The venue's list says "Christmas Eve: Holiday Hours" and "New Year's Eve:
Holiday Hours" for those Thursdays, with no performer. Both are in the weekly
rule's `skip` list until the venue says there's music. (Its Dec 5 "Fireside
Jazz Lunch" is at the Rockford cafe, 2636 McFarland Rd, a venue we don't have.)

## Stereotype: Nov 7 HydeOut Bar, Dec 12 Whiskey's, Dec 31 Shattered

The band's Facebook post (2026-10-27 inbox, now in `waiting/`) lists its
dates through New Year's Eve; Oct 31, Nov 14, Nov 21 and Nov 25 are published.
Not published:
- **Sat Nov 7, HydeOut Bar, 8 PM**: no town or address given, and a search
  found no HydeOut Bar in the Rockford area. Update 2026-11-05: the band's
  own flyer names "Hyde Out Bar 'n' Grill", live music, 21+, no cover,
  Sat Nov 7, 8 PM, still with no address. A search now finds Hydeout Bar &
  Grill, 13502 Julie Dr, Poplar Grove IL 61065 (OpenTable, MapQuest, Yellow
  Pages listings), in the area, but nothing ties the flyer to it. Publish
  (new venue, Census geocode) once the band or bar confirms it's the Poplar
  Grove bar. Flyer in `waiting/` as `2026-11_stereotype-hyde-out.jpg`.
  Update 2026-11-06: another band post ("Tomorrow we start the show at 8pm
  at HydeOut Bar ... rock til midnight", posted Nov 6) adds an 8 PM–midnight
  end time but still no town. In `waiting/` as
  `2026-11_stereotype-hydeout-post.png`.
- ~~Sat Dec 12, Whiskey's Roadhouse "Toys for Tots" show~~: resolved
  2026-11-21. Whiskey's own flyer gives music 2–10 PM; published as one
  listing with every readable act (`lineupPartial`, one logo unreadable).
- ~~Thu Dec 31, Shattered Saloon, NYE masquerade party~~: resolved 2026-11-01.
  Shattered's own December flyer gives "NYE with Stereotype 8 PM"; published.

## Grand Avenue Pub: Sensations, Tue Oct 27 (no time)

A screenshot of a "Stuff to do in Rockford, IL" group share (2026-10-27
inbox) shows a Facebook event "Sensations at Grand Avenue Pub", Beloit, Tue
Oct 27, with no time. A Tuesday is unusual for the pub, and the event page
wasn't opened. Not published; past once today is over. In `waiting/`.

## Rockton Inn: "Hard Dance Halloween 1.0", "This Saturday", 9 PM–1 AM

The bar's flyer (2026-10-27 inbox) gives 102 E Main St, Rockton; hardstyle,
techno and EDM DJ night; 9 PM–1 AM; no cover. It says "This Saturday" with no
date and the file has no post date, so it could be Oct 31 or the Saturday
before (Oct 24, past). The DJ isn't named. Publish as a `dj` show on Oct 31
(and create the venue, Census geocoded) if the date is confirmed. In
`waiting/`. Now past. The venue was created 2026-11-04 (`rockton-inn`,
address from this flyer) for Naughty Kat Bingo on Nov 4.

## Buchanan St Pub (Belvidere): Halloween Party, Sat Oct 31, 8:30 PM

The pub's flyer (2026-10-27 inbox) gives 111 Buchanan St, Belvidere,
10-31-2026, 8:30 PM, "Halloween Party", and nothing about music, a DJ or
karaoke. Publish if there's entertainment we list (and create the venue). In
`waiting/`. Now past. The venue was created 2026-11-02 (`buchanan-st-pub`,
address from this flyer) for Grunge Unplugged on Nov 7; the flyer can move
to `venues/buchanan-st-pub/` once this entry is closed.

## Genoa Veterans Home: Polly Says, Sat Oct 31, 7:30–10:30 PM (area call)

A Facebook event screenshot (2026-10-27 inbox): Halloween costume party with
live music by Polly Says - A 90s Experience (event also by Tim Logsdon), at
Genoa Veterans Home, 311 S Washington St, Genoa IL. Genoa is past Belvidere
in DeKalb County, roughly 35–40 minutes from downtown Rockford: borderline
under the 30-minute rule, like Clinton WI above. In `waiting/`.

## Outreach: The Music Box (DICE)

The Music Box's listings come only from its DICE event widget (promoter "Music
Box of Rockford LLC"). Automating them needs the venue's (or DICE's)
permission to use the DICE partner feed with the venue's widget key; DICE's
sites block Anthropic agents, so we don't fetch them. Until then, Music Box
shows are entered by hand from pastes. Ask the venue; see venue-sources.md.

## Crossroads Blues Society: Friday evening, Oct 30 (cropped)

A screenshot (2026-10-28 inbox) cuts off a Crossroads Blues Society post
(by Peter Chase) at its top: "Friday evening 10/30/26", hosts Paul Prue and
Peter Chase, special guests Parker Wheeler and Ken Brierley. The venue, time
and cover are cut off, and it isn't one of the Music Off the Rock dates.
Per the user (2026-10-28), Crossroads events are listed only when they're
in the 815 area. The venue is what decides it, and it's cut off. Crossroads'
own site loads its events with JavaScript (nothing readable without a
browser), and a web search found nothing. Publish if the full post shows a
local venue; skip it if not. In `waiting/` (the same screenshot also
re-confirmed Cahoots' Decades of Rock).

## Mullarkey's Bar & Grill: Pistol Whip, Sat Oct 31, 7 PM (venue town unconfirmed)

The bar's "Winnerween" flyer (2026-10-29 inbox): live music by Pistol Whip
starting 7 PM on Saturday, October 31 (weekday matches 2026), plus hourly
prize drawings. The flyer gives no town. The only match found is Mullarkey's
Bar & Grill, 12 W Main St, Mount Morris (Enjoy Illinois listing). Mount
Morris is just north of Oregon, about 35 minutes from downtown Rockford,
so it's a borderline area call even if it's the same bar. Publish (new venue
and artist) if both check out. In `waiting/`.

**Update 2026-12-01:** the bar's own "December Lineup" post confirms the
address: 12 W Main St, Mount Morris, IL. So only the area call is left. If
Mount Morris is in, add the venue (Census coordinates) and these
music nights (weekdays all match): Burn N Bush, Sat Dec 5, 2 PM ("Flannel
Party"); Runaway Classic, Sat Dec 12, 7 PM; The Killer B's, Sat Dec 19, 2 PM
("Ugly Sweater Party"); Chris Lewis, Fri Jan 1 2027, 1 PM (New Year's Day).
Left off either way: Fri Dec 11 Stella chalice engraving and fish fry (not a
show). If Mount Morris is out, move both Mullarkey's files to `skipped/`.
**Update 2026-12-02:** Chris Lewis's own December schedule
(`bands/chris-lewis/2026-12_december-schedule.jpg`) also lists Mullarkey's
(Mt. Morris), 1/1/27, 1-4 PM, so that one would run 1 to 4 PM. Chris Lewis
is now an artist (`chris-lewis`).
In `waiting/` as `2026-12_mullarkeys-december-lineup.jpg`.
**Also waiting on the Mount Morris call (2026-12-03):** The Idle Hour (Mount
Morris) posted Sheez-It "this Saturday @ 6PM" (posted Dec 2, so Sat Dec 5);
a share of it says 6–9 PM. If Mount Morris is in, add the venue (address
needed, Census geocode) and list it as `live-music` with `sheez-it`. In
`waiting/` as `2026-12_idle-hour-mount-morris-sheez-it.png`.

## Mustang's Bar & Grill: Halloween Bash with a DJ, Sat Oct 31 (no time)

The bar's flyer (2026-10-29 inbox) gives October 31, "Sounds by" a DJ,
482 Gardner St, South Beloit. No start time, so it isn't published. Add as a
`dj` show once a time is known. In `waiting/`.

## On A Roll Spirits and Slots (Machesney Park): Open Mic Night, Thu Oct 29

The bar's flyer (2026-10-29 inbox) gives 7007 N 2nd St, Machesney Park;
Thursday, October 29 (weekday matches); sign-up 6:30 PM, show 7 PM;
"10 spots / 3 winners". It doesn't say whether it's for musicians, comics or
anyone, so the category is unclear and it isn't published (no venue record
yet). Past after tonight; if it turns out to be a regular music open mic,
add a rule. In `waiting/`.

## Trifecta Trio at "Hidden Creek Estates", Thu Oct 29, 5:30–8:30 PM

The band's Facebook post (2026-10-29 inbox) says they play Hidden Creek
Estates tonight. The name sounds like a residential or senior community,
not a public venue, and no address or town is given. Not published (no
artist or venue record). Past after tonight. In `waiting/`.

## Lyran Society Fish Fry: Blind Eye Willis and the Blue Notes, Fri Oct 30, 7–10 PM

A Crossroads Blues Society / Lyran Society flyer (2026-10-30 inbox): Blind
Eye Willis and the Blue Notes at the Lyran Club, Friday Oct 30 (weekday
matches 2026), 7–10 PM, with a fish fry before. Not published: the flyer
says it's "open to all Lyran and Crossroads members, their families and
friends", so it may not be a public show, and the Lyran Society's address
is still unconfirmed (see the Knott Us benefit item above). It may also be
the event in the cropped Crossroads "Friday evening 10/30/26" post. Past
after tonight. In `waiting/`.

## New Mill Tap (Rockford): Halloween karaoke, date not shown

The bar's Facebook post (screenshot, 2026-10-30 inbox) shows a Halloween
Party flyer: costume contest 6–8 PM, karaoke 7–11 PM, 6935 11th St,
Rockford. The visible flyer and post text give no date (the post is cut off
at "See more"), so it could be Fri Oct 30 or Sat Oct 31. No venue record
yet (address from the flyer; Census geocode it when adding). Add as a
`karaoke` show once the date is known. In `waiting/`.

## The Synergy Band: Music on Chicago, Freeport, Fri Jul 9, 2027, 8 PM

The band's 2026 schedule graphic (2026-10-30 inbox) lists "Music on Chicago,
Freeport IL, showtime 8:00 PM" for Jul 9, 2027 (a Friday). Freeport is in
area, but "Music on Chicago" looks like a downtown series, not a venue with
a known address. Publish once the location is confirmed. The graphic's other
upcoming dates are published (Nov 13, 21, 28, Dec 5, 12, 19). Left out:
private events (Nov 12 at Ho-Chunk, Apr 24, 2027 wedding) and Jun 19, 2027
"Rising Queens Juneteenth" (no place or time). In `waiting/`.

## Hard Rock Casino Rockford: November flyer vs. the adapter

Two screenshots of the casino's November lounge-stage graphic (2026-11-01
inbox, in `waiting/` as `2026-11_hard-rock-november-1.jpg` and `-2.jpg`).
Hard Rock shows belong to the `hard-rock-rockford` adapter, so nothing was
hand-entered: a hand-made file only merges with the adapter's if its id
matches the casino's event slug exactly (ids like `the-boom-boom-room`,
`the-synergy-band`, `stevee-nix` can't be guessed from the flyer), and a
wrong guess leaves a permanent duplicate. Open points:
- **Times disagree** (adapter, from the casino's event pages, vs. flyer):
  Abram Collier Quintet, Sat Nov 7, and Feestet, Sat Nov 14, are 6 PM in
  our files but listed on the flyer under Council Oak, 7–10 PM.
- **Name**: the flyer says "Boom Boom Boom" (Fri Nov 20, 9 PM–midnight,
  Cafe stage); our record, from the casino's page, is The Boom Boom Room.
  Probably a flyer typo.
- **On the flyer, not in our data yet** (the casino hasn't posted pages
  for them, or the bot hasn't picked them up). Cafe stage: Nov 13 Eric Algae
  6–8 and Jolly Ringwalds 9–12; Nov 21 Nauti Nauti 9–12; Nov 25 Emilio
  Salinas 6–8 and The Compass Band 9–12; Nov 27 Acoustic Reverie 6–8 and
  My Weekend Crush 9–12; Nov 28 Justine Ewald 6–8. Council Oak: Nov 6 Joel
  Baer Quartet 7–10; Nov 13 Vince Chiarelli Band 7–10; Nov 20 Caitlin Simone
  & The Lounge Cats 7–10; Nov 21 Charlie Painter Quartet ("Quarter" on the
  flyer) 7–10; Nov 25 Nick @ Knight 7–10; Nov 27 Acoustic Reverie 9–11 and
  Groove Hotel 7–10; Nov 28 Justine Ewald 9–11 and Trifecta Trio 7–10.
  If they're still missing a few days before each date, hand-enter them
  (accepting a possible duplicate later) or check the adapter's logs.
Everything else on the flyer matches our data (Nov 6, 7, 14, 20, 21, 28
Cafe and Council Oak sets already listed).

## New Mill Tap (Rockford): "Open Mic Open Jam" Friday with Monarch Blues Band

A screenshot (2026-10-31 inbox) of an Oct 23 post shared to Rockford Area
Music Scene shows a New Mill Tap flyer: "Open Mic Open Jam, Friday, music
starts at 8:30 PM, featuring opening act Monarch Blues Band". No date, and
it doesn't say whether it's weekly or a one-off (likely Fri Oct 23 or 30,
both past). The jam is for musicians, so `open-mic` once dated; if it's a
weekly Friday night, add a recurring rule. Still no venue record (see the
Halloween karaoke item above; 6935 11th St per that flyer). In `waiting/`.

## Rural On Tap: November calendar, events with no times

The bar's November 2026 calendar (Facebook post screenshot, 2026-11-02
inbox; marked "AI content" by Facebook) shows, with no start times:
- **Tue Nov 3, "90's Music Trivia"** (`trivia`).
- **Tue Nov 17, "Pie Bingo"** (`bingo`).
- **Fri Nov 6 and Fri Nov 20, "DJ"** (`dj`; no DJ named).
- ~~Wed Nov 25, "Black Out Wednesday"~~: resolved 2026-11-04. The bar's
  Facebook event gives 10 PM with DJ Giovanny; published as `dj`.
Publish each once there's a time. Saturday karaoke is already a weekly rule
(9 PM); the calendar themes Nov 14 ("Boy Band Karaoke") and Nov 28 ("80's
Hairband Karaoke") and shows plain karaoke Nov 21, but Nov 7 shows only a
3–6 PM meat raffle, no karaoke. Left on the rule unless the bar says it's
off. Left out: free pizza, joker jackpot, darts, ticket and chili events,
Friendsgiving, Thanksgiving hours. In `waiting/` as
`2026-11_rural-on-tap-november-calendar.png`.

## Inbox 2026-11-04 (scheduled): held items

- **District: "Juke Me Through The Floor Vol. 2", Sat Nov 7.** Tsunami Ent.
  flyer: DJ Tydal Wave, twerk contest, "everyone free till 10:30 PM", 205 W
  State St. No start time (the same promoter's Scorpio SZN on Nov 6 says
  doors 9:30 PM, published, but this flyer doesn't). Add as `dj` once a time
  is posted. In `waiting/` as `2026-11_district-juke-me-vol-2.jpeg`.
- **Music Box: Jon Hayes, Wed Nov 18.** Our House Music's post and its ticket
  card ("Jon Hayes: The Music Box, Wed 11/18, Rockford, IL", tickets on
  jonhayesofficial.ticketspice.com, full link not shown). No start time or
  price. Add once the venue lists it. In `waiting/` as
  `2026-11_music-box-jon-hayes.jpg`.
- ~~Pig Minds Brewing: 15th annual Black Wednesday, Wed Nov 25~~: resolved
  2026-11-23. The brewery's later post gives set times: Mana Kintorso 1–4 PM,
  Jon Bon Stamos 5–8 PM, no cover. Published as two listings; both
  screenshots moved to `venues/pig-minds-brewing/`.
- **Louie's Tap House (Roscoe): Rollin' Whiskey, date conflict.** The band's
  Facebook event says Monday, December 7, 2026, 6–10 PM; its own graphic says
  Saturday, November 7, 7–11 PM. Address on the event: 5689 Elevator Rd,
  Roscoe 61073 (no venue record yet). Publish (new venue, Census geocode)
  once the date is clear. In `waiting/` as
  `2026-11_louies-tap-house-rollin-whiskey.jpg`. A second screenshot
  (2026-11-05 inbox) shows the same conflict, unchanged: event Mon Dec 7,
  6–10 PM CST; graphic Sat Nov 7, 7–11 PM. In `waiting/` as
  `2026-11_louies-tap-house-rollin-whiskey-2.jpg`.
- **Shattered Bar: Wait, What?, Sat Nov 7, 7 PM or 8 PM.** Published at 7 PM
  from the bar's November flyer (2026-11-01 run). The bar's newer November
  flyer (2026-11-04) says 8 PM; it also keeps Hang 10 on Nov 20 at 7 PM, so
  the 8 PM may be a correction. Left at 7 PM (`checked` not bumped) until
  confirmed. The rest of the newer flyer matched and was re-confirmed. In
  `waiting/` as `2026-11_shattered-november-live-music-v2.jpg`.

## Sheila's Daiquiri Lounge, Sat Nov 21: The Synergy Band (8:30 PM) still listed beside Harlan Jefferson

Harlan Jefferson's own post (Nov 3) said he plays Sheila's "every 3rd
Saturday of the month (Next up: November 21st)", 9–11 PM. Update
2026-11-17: Sheila's Daiquiri Lounge itself shared it with its own flyer
("Nov 21 | 9–11 PM", jazz/soul/R&B/blues), so Harlan Jefferson is now
published (`data/shows/2026-11-21-sheilas-daiquiri-lounge-harlan-jefferson.json`)
and both of his files are under `venues/sheilas-daiquiri-lounge/`.
Still open: The Synergy Band's Nov 21, 8:30 PM listing
(`data/shows/2026-11-21-sheilas-daiquiri-lounge.json`, from the band's 2026
schedule graphic, no `source.file`) overlaps it. Nothing says it's a double
bill. Check whether Synergy still plays Nov 21 and remove that listing if
not. If Harlan's 3rd Saturdays are a standing date, they could be listed
monthly (Dec 19 would be next).

## Broadway Joe's: "Blackout on Broadway", Wed Nov 25 (no time)

The bar's own post (2026-11-05 inbox): Thanksgiving Eve, Wednesday,
November 25 (weekday matches 2026), DJ Slick, all-black attire encouraged.
No start time or cover shown (post text cut off at "more"). Add as a `dj`
show once a time is posted. In `waiting/` as
`2026-11_broadway-joes-blackout-on-broadway.jpg`. A second copy (2026-11-11
inbox, titled "Blackout Wednesday") still shows no time; the bottom line is
hidden behind the reaction bar. In `waiting/` as
`2026-11_broadway-joes-blackout-on-broadway-2.jpg`. A third copy (2026-11-16
inbox, full "Blackout Wednesday" flyer: UV lighting, all-black attire) has
no time or cover either. In `waiting/` as
`2026-11_broadway-joes-blackout-on-broadway-3.jpg`.

## Lisa's Pub, Rochelle: The Couch Coins, Sat Nov 7, 5–8 PM (area call)

Facebook event screenshot (2026-11-05 inbox, taken Thu Nov 5, "Saturday at
5 PM – 8 PM", so Nov 7): The Couch Coins (event also by Tim Logsdon) at
Lisa's Pub, 215 Lincoln Hwy, Rochelle IL 61068. Rochelle is about 25 miles
south of Rockford on I-39, roughly 30–35 minutes from downtown: closer than
Dixon, but borderline under the 30-minute rule, like Genoa. Not published
(no venue or artist record). Decide whether Rochelle is in; past after Nov 7.
In `waiting/` as `2026-11_lisas-pub-rochelle-couch-coins.jpg`.

## Kevin's Fri Nov 6 post: open question

- **Wild Cherries (Belvidere): street number.** Published at 413 Southtowne
  Dr (MapQuest listing); a directory says 437 Southtowne Dr. Both are in the
  same strip, about 50 m apart, so the map pin is right either way. Confirm
  the number.

## Music Box: The Lone Canary (full band), "Friday, December 5th"

The Music Box's Facebook post (2026-11-06 inbox, posted with The Lone Canary)
announces The Lone Canary full band, "Friday, December 5th", doors 7 PM,
show 8 PM; tickets Table/Bar $25.14, GA $18.85, https://link.dice.fm/x38c25f16b07.
Dec 5, 2026 is a **Saturday**; Friday is Dec 4, when we already list The
Steepwater Band's album release at the Music Box at 8 PM
(`data/shows/2026-12-04-the-music-box.json`), so Saturday Dec 5 looks
likelier, but it isn't stated. Not published (no artist record yet).
Confirm the date. The same post's Wed Dec 23 "Holiday Evening with Miles &
Kelly" (weekday matches) is published (`2026-12-23-the-music-box.json`,
new artists `miles-nielsen` and `kelly-steward`). Screenshot in `waiting/`
as `2026-12_music-box-lone-canary-miles-kelly.png`; when this is settled,
move it to `venues/the-music-box/` and update the Dec 23 `source.file`.

## District: "HUNKS The Show" and Sex Toy Bingo, Wed Nov 11 (scope)

District Bar and Grill's post (2026-11-06 inbox): "Ladies Night Bash",
Wed Nov 11 (a Wednesday in 2026), doors 6 PM, Sex Toy Bingo 7 PM, HUNKS
(male revue dancers) 8 PM, 21+, $20 advance (avenueticket.com link in the
post), $25 day of. Bingo is in scope as `bingo`, but this is one ticketed
night built around a male revue, which isn't a listed kind of night. Not
published. Decide: list it (as `bingo`, `other`, or both parts) or skip it.
In `waiting/` as `2026-11_district-hunks-bingo.png`.

## Inbox 2026-11-08 (scheduled, morning): held items

- **Best Dam Bar: DJ Stylez Karaoke, Fridays Dec 4, 11 and 18.** The bar's
  "December 2026 Events" graphic lists karaoke on those three Fridays
  (weekdays match 2026) with no start time. The Nov 6 karaoke listing's
  8:30 PM came from Kevin's post, not the bar, so it isn't reused here. Add
  as `karaoke` (title "Karaoke", DJ name left out) once the bar gives a time.
  The same graphic's bands (BCT Dec 5, Rat Baxter Dec 12, Hanks Neighbors
  Dec 19, Decades Dec 26, Rollin' Whiskey NYE Dec 31) match our listings and
  were re-confirmed; its Sunday football and Christmas Day game parties are
  out of scope. In `waiting/` as `2026-12_best-dam-bar-december-events.jpg`;
  move it to `venues/best-dam-bar/` once the karaoke time is settled.
  Update 2026-11-21: the karaoke host's flyer for Fri Nov 20 (past) says
  8 PM at Best Dam Bar. That's one night's flyer, so it isn't applied to the
  December Fridays yet; if the host confirms 8 PM is regular, publish them
  at 8 PM. Flyer in `venues/best-dam-bar/2026-11_stix-karaoke-nov-20.jpg`.
  Update 2026-12-03: another copy of the December graphic (same items, still
  no karaoke time) is in `waiting/` as
  `2026-12_best-dam-bar-december-events-2.png`; the band nights were
  re-checked. The bar's own BCT post gives Sat Dec 5 at 8 PM (matches).
- **Broadway Joe's: DJ Marshun, "Tonight", date unknown.** The bar's graphic
  ("Tonight at Broadway Joe's! Featuring DJ Marshun") has no date or time.
  It was saved Sun Nov 8 at 9:12 AM, so "tonight" was probably Sat Nov 7
  (past) or Sun Nov 8. Not published. Add as `dj` if the bar posts a date and
  time. In `waiting/` as `2026-11_broadway-joes-dj-marshun-tonight.jpg`.
- **Backyard Grill and Bar (Loves Park): The Shifty Boys Unplugged, Sat
  Nov 14, 7–10 PM.** The band's own post: the bar's 30th anniversary,
  acoustic favorites, 6473 N 2nd St, Loves Park. Event link as read from the
  screenshot: https://www.facebook.com/events/28577194611979232/ (check the
  digits). The US Census geocoder has no match for 6473 N 2nd St (tried
  "N 2nd St" and "N Second St"), so there's no venue record yet. Per the
  Ho-Chunk precedent, using a nearby TIGER/Line road intersection needs your
  OK. Publish once the venue is settled (`shifty-boys-unplugged` exists). In
  `waiting/` as `2026-11_backyard-grill-shifty-boys-unplugged.png`.
  A second screenshot of the same post came in on Nov 9 (same details;
  re-tried Census with ZIP 61111 and Machesney Park, still no match). In
  `waiting/` as `2026-11_backyard-grill-shifty-boys-unplugged-2.png`; move
  both to the venue folder when it's published.
  A third screenshot of the same post (2026-11-10 inbox, unchanged) is in
  `waiting/` as `2026-11_backyard-grill-shifty-boys-unplugged-3.png`.
  A fourth copy (2026-11-12 inbox, unchanged) is in `waiting/` as
  `2026-11_backyard-grill-shifty-boys-unplugged-4.png`.
- ~~Mustang's Bar & Grill: "Comedy Night", date cut off~~: resolved
  2026-11-10. The full flyer gives Wed Nov 11, 8 PM, free; published.

## Inbox 2026-11-10 (scheduled, evening): held items

- **Mustang's Bar & Grill: street number.** Our venue record says 482
  Gardner St (from the bar's Halloween flyer); the bar's comedy flyer
  (2026-11-10) says 472 Gardner St, South Beloit. The comedy night is
  published under the existing venue. Confirm the number.
- **Lino's (State St location): "Jazz Thursday".** Lino's Facebook post
  mentions a weekly Jazz Thursday at its State St location, with no time or
  performer. No venue record. Add a Thursday `live-music` rule once there's a
  start time (and the address). In `waiting/` as
  `2026-11_linos-jazz-thursday.png`.
- **Mortimer's Roadhouse (Poplar Grove): Extreme Music Bingo, every Tuesday,
  7 PM, 21+.** From a post by one of the hosts in the "What's Happening in
  Rockford IL?" group (hosts' and DJ service names left out). It would be a
  weekly `bingo` rule. No venue record: the BBB lists "Mortimer's Road House
  & Grill" at 105 W Grove St, Poplar Grove 61065, but the Census geocoder
  only matched 105 **E** Grove St (42.37145, -88.81786), so the address
  isn't confirmed. Publish once the address is settled. In `waiting/` as
  `2026-11_mortimers-extreme-music-bingo.png`.
  Also waiting on this venue (2026-11-21): a DJ service's "Blackout
  Wednesday Neon Glow Party" flyer at Mortimer's Roadhouse, party starts
  8 PM, "karaoke & dancing under the black lights". No date is printed
  (Blackout Wednesday is Thanksgiving Eve, so probably Wed Nov 25), and
  karaoke plus dancing makes it a mixed `karaoke`/`dj` night. Two identical
  copies in `waiting/` as `2026-11_mortimers-blackout-wednesday.jpg` and
  `-2.jpg`.

## 2026-11-11 inbox run

- **Inscape Collective: Open Mic Night, Fri Dec 11, 6–8 PM.** Inscape's own
  Facebook event (201 7th St, Midtown Rockford; Dec 11, 2026 is a Friday).
  The screenshot doesn't say what kind of open mic it is (music, poetry or
  mixed), so not published. The `inscape-collective` adapter should pick it
  up from inscapecollective.org with the site's description; if it doesn't,
  decide the category. In `waiting/` as `2026-12_inscape-open-mic-night.jpg`.
- **Shattered Bar, Thu Nov 12: Country Music Singo at 8 PM vs. the Thursday
  "Open Mic & Karaoke Night" rule (also 8 PM).** The bar's "This Week" post
  lists only Singo for Thursday (and a Sunday meat raffle). Singo is
  published as a one-off `bingo` show
  (`data/shows/2026-11-12-shattered-saloon-singo.json`). Because it's at
  the same venue and time, it replaces that night's open mic slot on the
  site, which matches the post. The rule itself was left alone. If the bar
  says both are on, the open mic needs its own one-off for Nov 12
  (`data/recurring/shattered-saloon-open-mic-karaoke-thursday.json`).
  Update 2026-11-12: the bar's "Events This Week" graphic says "Country
  Singo, Karaoke to follow, 8PM" (no open mic). "Karaoke to follow" was
  added to the Singo listing's notes.
- **District: "Girls Just Wanna Have Fun", Sat Nov 14.** District Bar and
  Grill's own post: DJ Nunu Ent presents, music by DJ Nunu, "ladies free til
  10" (Nov 14, 2026 is a Saturday). No start time, so not published (same
  as Juke Me, Nov 7). Add as `dj` at District once a time is posted. In
  `waiting/` as `2026-11_district-girls-just-wanna-have-fun.jpg`.

## 2026-11-12 inbox run

- **Murphy's Pub & Grill: November events, no times.** The pub's own
  "Murphy's November Events!" post (posted Nov 6). Weekdays match 2026. With
  no start times, none is published:
  - Fri Nov 13, "Friday the 13th Party", DJ Jbhvnfun (`dj`).
  - Thu Nov 19, "Friends" trivia (`trivia`).
  - Sat Nov 21, "EDM Dance Party", DJ Wyld Rice (`dj`).
  - Wed Nov 25, "Black Wednesday Party", DJ Eddie (`dj`).
  Thu Nov 26 karaoke is covered by the Thursday karaoke rule (9 PM). Left
  out (giveaway nights, no music named): Friendsgiving Nov 14, Black Friday
  ladies' night Nov 27, Spin the Wheel Nov 28. Publish each once the pub
  gives a time. In `waiting/` as `2026-11_murphys-november-events.jpg`.
  Update 2026-11-20: a revised copy of the same graphic (screenshot Nov 20,
  posted "4d") changes three nights and still gives no times: "Friends"
  trivia is now **Tue Nov 24** (not Thu Nov 19); Thu Nov 26 is
  "Thanksgiving Day, Bears game & karaoke" (karaoke time not given; the
  Thursday rule says 9 PM); Sat Nov 28 is now "Saturday Night Party", DJ
  Jbhvnfun (`dj`, replaces Spin the Wheel). Unchanged: EDM Dance Party with
  DJ Wyld Rice Sat Nov 21, Black Wednesday Party with DJ Eddie Wed Nov 25
  (that's also the Wednesday open mic night, 7 PM rule; unclear if both
  run), Black Friday ladies' night Nov 27 (giveaways, no music named).
  Nov 13 and 14 are past. In `waiting/` as
  `2026-11_murphys-november-events-2.jpg`.
- ~~**Poison Ivy: Ryan V Music, Thu Nov 12, 5:30–8:30 PM.**~~ Resolved
  2026-12-03: Poison Ivy Pub, Roscoe posted its own Thursday music graphic
  (same 5:30–8:30 slot), so venue `poison-ivy-pub` (5765 Elevator Rd,
  Roscoe; Census coordinates) now exists. Nov 12 is past; the flyer is in
  `venues/poison-ivy-pub/2026-11_ryan-v-music-nov-12.jpg`.
- **Top Dollar Slots Windsor: karaoke, Wednesdays 7–11 PM (schedule
  unclear).** Facebook event by the host (name left out), "Top Dollar
  Karaoke!! Every other Wednesday!" The description lists Oct 14, Oct 28,
  Nov 11 and (cut off) more, i.e. every other week; but the event's date
  list shows Wed Nov 4, Nov 11 and Nov 18 (+3), i.e. weekly, and the page
  is headed Nov 18. The graphic still says "October". No venue record or
  address ("Windsor location"; town not shown). Publish as `karaoke` once
  the address and the schedule (weekly or biweekly, and which weeks) are
  confirmed. In `waiting/` as `2026-11_top-dollar-windsor-karaoke.png`.
- **Whiskey's Roadhouse, Nov 28: fourth band.** "The Thanks Killing Show"
  is published with three acts; the flyer's fourth logo (lower right, looks
  like "Hallowed ... Ground") can't be read. Add the artist once it's known
  (`data/shows/2026-11-28-whiskeys-roadhouse.json`). A second copy of the
  flyer (2026-11-21) is no clearer.

## After the Vine: Trifecta Trio, Fri Nov 20, 6–9 PM (venue address)

Facebook event screenshot (2026-11-16 inbox) by Trifecta Trio and After The
Vine: "After the vine", live jazz, blues and R&B. The screenshot shows times
in GMT (Nov 21, 12–3 AM GMT), so Fri Nov 20, 6–9 PM Chicago (3 hr). The
event's location says only "Rockford, IL". No venue record. After the Vine
is a wine bar at 163 Hawick St, Rockton IL 61072 (GoRockford listing, Rock
River Current 2021, Roscoe News 2022; an older article says 181 Hawick St).
The Census geocoder has no match for 163 Hawick St or 163 E Hawick St, so
no venue was created. Confirm the address and that this is the Rockton
shop (the event says Rockford). With your OK, place it at a nearby
TIGER/Line road intersection, then publish as `live-music` with a new
`trifecta-trio` artist. In `waiting/` as
`2026-11_after-the-vine-trifecta-trio.png`.

## Mulligan's: Back Yard Karaoke, Thu Nov 19 (no time)

Mulligan's Pub & Grill post (screenshot Mon 2026-11-16) in Back Yard
Karaoke: "Karaoke this Thursday night!" = Thu Nov 19, 2026. No time or
cover given. The Nov 12 listing (9 PM–midnight) came from a flyer for that
night only, so the time isn't assumed. Confirm the start time (and whether
it's now weekly, which would make it a recurring rule), then publish as
`karaoke`. In `waiting/` as
`2026-11_mulligans-back-yard-karaoke-thursday-post.png`.

## ~~Grand Avenue Pub, Sat Nov 21: Blood Brothers or Soul 2 Soul?~~

Resolved 2026-11-21 (evening): a Facebook event by BloodBrothers and Grand
Avenue Pub gives "The BLOODBROTHERS @ The Grand Ave Pub", Nov 21, 7–11 PM.
The listing now points to new artist `blood-brothers` at 7–11 PM; both
screenshots are in `venues/grand-avenue-pub/`. `data/artists/soul-2-soul.json`
has no shows left; delete it if Soul 2 Soul isn't coming back.

The pub's own weekend post (screenshot 2026-11-17, posted that day) lists
Thursday "Bingo & Blues featuring Ivy Ford", Friday Blue Olives, Saturday
Blood Brothers and a Sunday meat raffle. Thursday and Friday match our
listings (`checked` bumped). For Saturday Nov 21 our listing is Soul 2 Soul,
8 PM–midnight (`data/shows/2026-11-21-grand-avenue-pub.json`, from the pub's
November calendar). The new post is the newer venue source, but it gives no
time and doesn't say Soul 2 Soul is off, so nothing changed. If Blood
Brothers replaces Soul 2 Soul, swap the artist (new `blood-brothers`
record) and point `source.file` at this screenshot. In `waiting/` as
`2026-11_grand-avenue-pub-weekend-lineup.png`.

## RPL Nordlof Center: J.R. Sullivan's Hometown Holiday, Fri Dec 11 and Sat Dec 12 (no times)

The Nordlof Center's own post (screenshot 2026-11-17) shares the show's
post: "Hometown Holiday", Dec 11 and 12, 2026, at the Nordlof Center
(J.R. Sullivan Theater), a holiday music show with pianist and vocalist
Shawn Wallace and J.R. Sullivan's cast. "Get your tickets now", but no
show times, price or ticket link are shown, and a web search found no event
page. Publish as `live-music` (two listings) once the times are known. In
`waiting/` as `2026-12_nordlof-hometown-holiday.png`.
**Update 2026-12-03:** the show's own page posted again: Dec 11 and 12 at the
Sullivan Theater, $35 general admission, tickets on Eventbrite (link cut off
in the screenshot) and in cash at the J. R. Kortman Center for Design. Still
no show times. A web search found 2025's times (Fri 7:30 PM) but nothing for
2026, so nothing published. In `waiting/` as
`2026-12_nordlof-hometown-holiday-2.png`.

## District, Sun Nov 22: Tony Loya's special guest

District's flyer: Tony Loya with Los Elevados de Chicago and Destrampados
de Chicago, Sunday November 22, doors 4 PM (published as one listing,
`data/shows/2026-11-22-district-tony-loya.json`, `lineupPartial: true`).
The "invitado especial" group's name is stylised and can't be read
reliably (it ends "...Hacendado"). Add the artist once the name is
confirmed, then drop `lineupPartial` and move the flyer to
`venues/district/` (update `source.file`). In `waiting/` as
`2026-11_district-tony-loya.jpeg`.

## Anderson Japanese Gardens: Illuminated holiday caroling, Fri Dec 4 (in scope?)

A RAWLE roundup post (Nov 14, screenshot 2026-11-17) lists holiday caroling
outdoors in the Guest House Circle during Illuminated at Anderson Japanese
Gardens on Fri Dec 4: Guilford High School at 6 PM and Voices of Harlem at
7 PM; Illuminated admission is bought in person at the gardens. School choir
concerts have been left out before (Harlem High School's Kaleidoscope,
decisions.md), but this is part of a public ticketed event, so it's your
call: list as `live-music` (new venue `anderson-japanese-gardens`, Census
geocode; roundup source unless the gardens post it) or skip. The post's other
item, Clark Kelly at Hard Rock Sat Nov 14, is past and already listed. In
`waiting/` as `2026-12_anderson-gardens-illuminated-caroling.png`.

## Shattered Bar, Thu Nov 26: Thanksgiving Karaoke Night (7 PM) vs. the Thursday open mic rule (8 PM)

The karaoke host's Facebook event (screenshot 2026-11-20): "Thanksgiving
Karaoke Night at Shattered", Thu Nov 26, 7 PM, 5440 N 2nd St, Loves Park.
Published as a one-off `karaoke` show
(`data/shows/2026-11-26-shattered-saloon-karaoke.json`). Being within two
hours of the Thursday "Open Mic & Karaoke Night" rule (8 PM), it replaces
that slot on the site for Nov 26. The event says karaoke only and starts an
hour early; if the bar also runs the open mic that night, give it its own
one-off. File in `venues/shattered-saloon/` as
`2026-11_thanksgiving-karaoke-nov-26.jpg`.
Update 2026-11-20 (evening): the bar's own "Events, Thanksgiving Week"
graphic also says Thu 26 "Karaoke 7PM" (no open mic), so the one-off
matches the bar. Filed as
`venues/shattered-saloon/2026-11_thanksgiving-week-events.jpg`.

## Club Tavern, Sat Nov 21: is Sheez-It on the bill with Rebel Hearts?

A Rebel Hearts flyer shared in Rockford's Local Music Scene (screenshot
2026-11-20) says "with special guests from Sheez-It", Nov 21, 6–10 PM,
The Club Tavern, 1975 Porter Ave, Beloit. Date, time and venue match our
listing (`data/shows/2026-11-21-club-tavern-rebel-hearts.json`, from the
band's own event; `checked` bumped). Kevin's post title reads "Rebel Hearts
wsg. Sheetz It", but "guests from Sheez-It" could mean members sitting in
rather than a Sheez-It set. If Sheez-It plays, add the existing `sheez-it`
artist to the listing. In `waiting/` as
`2026-11_club-tavern-rebel-hearts-sheez-it.jpg`.

## 2026-11-21 inbox run (evening)

- **Music Box, Sat Nov 28 (Stroll on State): time and act name.** Our
  listing (`data/shows/2026-11-28-the-music-box.json`, from the venue's
  site, checked 2026-10-24) says Redwood Band at 6:30 PM. A newer flyer
  ("Stroll on State, Redwood Duo, live at The Music Box of Rockford",
  Saturday Nov 28, 7–10 PM, 218 E State St) says Redwood Duo, 7–10 PM. It
  doesn't show who posted it. Nothing changed. If the flyer is right, set
  7–10 PM and decide whether the duo is the same act as `redwood-band`. In
  `waiting/` as `2026-11_music-box-redwood-duo-stroll-on-state.jpeg`.
- **Pig Minds Brewing, Christmas Music Bingo: "Friday" vs. Saturday.**
  The brewery's post text says "Friday, December 5th", but its graphic says
  "Saturday Dec. 5", 7–9 PM, and Dec 5, 2026 is a Saturday. Published on
  Sat Dec 5 (`data/shows/2026-12-05-pig-minds-brewing-music-bingo.json`);
  fix if the brewery means Fri Dec 4.
- **Apollo Night Club (Belvidere), Wed Nov 25: third band's name.** The
  flyer says "La Ultima Banda"; the post tags "La Ultimona". Published as
  La Ultima Banda (`data/artists/la-ultima-banda.json`); rename if the band
  goes by La Ultimona. The flyer and post are from the promoter's side, not
  the club's own page, and the bit.ly ticket link in the post wasn't stored.

## Bootie's Main Tap (Pecatonica): Chad Foster, Wed Nov 25, 8 PM–midnight (venue address)

Chad Foster's own Facebook event (screenshot 2026-11-23, event also by
Bootie's Main Tap): "Chad Foster acoustic Blackout Wednesday", Wednesday
8 PM–12 AM (Nov 25), acoustic covers, "out at Bootie's in Pecatonica". No
venue or artist record yet. The post gives the town but no street address.
A web search's directory results point to 411 Main St, Pecatonica 61063
(Census matches it at 42.31376, -89.35949), but the directory pages
themselves returned 403 and weren't read, so the number is unconfirmed (a
LoopNet result also mentions 431 Main St). Confirm the address, then
publish as `live-music` with new venue `booties-main-tap` and artist
`chad-foster`. In `waiting/` as `2026-11_booties-main-tap-chad-foster.png`.

## Best Dam Bar, Sat Nov 28, 8 PM: The Mystery Dates or GR3?

Our listing (`data/shows/2026-11-28-best-dam-bar.json`, checked 2026-10-26,
from the bar's Facebook events list pasted in October) has The Mystery Dates
at 8 PM. A new flyer (2026-11-26 inbox, poster not shown) carries the Best
Dam Bar logo and says "GR3, Guitar Ronnie Trio, Live at Best Dam Bar,
Saturday Nov 28, 8PM" (Nov 28, 2026 is a Saturday). Nothing changed. If
GR3 replaced The Mystery Dates, swap the act (new artist `gr3`, "GR3 (Guitar
Ronnie Trio)"); if both play, add it. In `waiting/` as
`2026-11_best-dam-bar-gr3-guitar-ronnie-trio.jpg`.

## Buchanan St Pub (Belvidere): December lineup, three unclear nights

The pub's own Facebook post (screenshot 2026-11-29) lists five December
dates. Published: Justin Jones acoustic, Fri Dec 11, 6–9 PM; "Feral &
Festive Ugly Sweater Party" with DJ Turn 1, Fri Dec 18, 8:30 PM (`dj`,
existing artist `dj-turn-1`; the flyer spells it "DJTURN1"). Not published:

- **Fri Dec 4, "Hometown Christmas"**: no time and no entertainment named
  (it may just refer to Belvidere's town event). Publish if there's music or
  another night we list, with a time.
- **Sat Dec 5, "Brandy & Danny's 20th Anniversary Party", 7 PM**: no
  entertainment named, and it may be a private party. Same call as the pub's
  Halloween party.
  Update 2026-12-03: the Facebook event (by the pub and one of the couple;
  public; "Date Changed"; shown as Dec 6, 1 AM GMT = Sat Dec 5, 7 PM
  Chicago) now names a DJ (DJ Scuba). It's still a couple's anniversary
  party, so it isn't published. If you want it listed, add it as `dj` at
  `buchanan-st-pub`, 7 PM. In `waiting/` as
  `2026-12_buchanan-anniversary-party-dec-5-event.png`.
- **Fri Dec 25, "Bad Santa: Unclaimed Freight Christmas Party", 7 PM**: if
  Unclaimed Freight is a band, publish as `live-music` (new artist
  `unclaimed-freight`). A web search found an AllMusic artist entry by that
  name but nothing tying it to the area.

In `waiting/` as `2026-12_buchanan-st-pub-december-lineup.png`. The two
published listings point there; update their `source.file` when it moves to
`venues/buchanan-st-pub/`.

Update 2026-12-08: a newer "Upcoming Events" graphic from the pub (in
`waiting/` as `2026-12_buchanan-st-pub-december-lineup-2.png`) repeats
Justin Jones Dec 11 and DJ Turn 1 Dec 18 (re-checked; Justin Jones now
points at the pub's own Dec 11 post in `venues/buchanan-st-pub/`) and
"Bad Santa: Unclaimed Freight Christmas Party" Dec 25, 7 PM (still open, as
above). New on it: **Thu Dec 31, "New Year's Eve Party", 8 PM**, no
entertainment named. Not published; publish if music or another listed
kind of night is named. (Resolved 2026-12-26: the pub replied by email that
there's no DJ or band on New Year's Eve. Not listed; held entry removed.)

## The Rat Pack Review, New Year's Eve at "The Lombardi Club": weekday and venue

A flyer shared in Rockford's Local Music Scene (marked "AI content" by
Facebook; screenshot 2026-11-30) says "The Rat Pack Review, New Year's Eve,
live at The Lombardi Club, Wednesday, December 31, 3:00–6:00 PM, with special
guest Jenny Winterland". Dec 31, 2026 is a Thursday; Dec 31 was a Wednesday
in 2025, so this may be last year's flyer. We also have no venue record for
a Lombardi Club and the flyer gives no town or address. Not published.
If it's this year (Thu Dec 31, 2026) and the club is in the 815 area,
publish as `live-music` with a new venue (confirmed address, Census
coordinates) and new artist `the-rat-pack-review` (Jenny Winterland as a
second act). In `waiting/` as `2026-12_rat-pack-review-lombardi-club-nye.jpg`.
(2026-12-02: another copy of the same flyer arrived, still "Wednesday,
December 31" with no address; in `waiting/` as
`2026-12_rat-pack-review-lombardi-club-nye-2.jpg`.)

## Grand Avenue Pub, December calendar: two unclear nights

The pub's December 2026 calendar (its own post, screenshot 2026-11-30;
Dec 1 sits under Tuesday, so the year checks out) is published except:

- **Sat Dec 12, "DATE NIGHT 8pm"**: could be a band called Date Night or a
  couples' night. If it's a band, publish as `live-music` at 8 PM (new
  artist `date-night`). (Resolved 2026-12-08: the Facebook event is by the
  band Date Night, Sat Dec 12, 8 PM–12 AM, and the pub's weekend post shows
  the band's photo. Published as `live-music` with new artist `date-night`.)
- **Wed Dec 16, "BMHS Highschool & Middle School Jazz Band"**: no time.
  Publish as `live-music` once there's a start time (new artist, e.g.
  `bmhs-jazz-band`; BMHS is presumably Beloit Memorial High School).

Published from it: Blues Night Dec 3 (Giles Corey), Dec 10 (Perry Webber &
"Looper" Lucas), Dec 17 (Paolo Apuli), 7–9 PM; "Chucked featuring Krank
Daddis" Fri Dec 4, 8 PM (title only, no artist record, since it's not clear
which name is the act); DJ Proper Sat Dec 5, 9 PM–1 AM; Jack Farina Band Sun
Dec 6, 2–5 PM; Nauti-Nauti Fri Dec 11, 8 PM; Sunset Strip Sat Dec 19, 8 PM;
unnamed DJ Sat Dec 26, 9 PM–1 AM; New Year's Celebration Thu Dec 31 with The
Boom Boom Room 2–6 PM and DJ Audiboi 9 PM–1 AM. The Mystery Dates Dec 18 was
already listed (re-checked). The weekly Blues Night rule now skips Dec 24
(closed) and Dec 31 (New Year's events instead). Thursday bingo and Sunday
specials/meat raffles are left out as before. In `waiting/` as
`2026-12_grand-avenue-pub-december-calendar.jpg`; the published listings
point there, so update their `source.file` when it moves to
`venues/grand-avenue-pub/`. (2026-12-01: the Dec 4, Dec 6 and Dec 31 Boom
Boom Room listings now point at their own Facebook-event screenshots in
`venues/grand-avenue-pub/`. The Dec 4 event is titled "Chucked with the
Krank Daddies", so the listing's title now says that.)

## Whiskey's Roadhouse Toys for Tots, Dec 12: lineup changed on a newer flyer?

Our listing (`data/shows/2026-12-12-whiskeys-roadhouse-toys-for-tots.json`)
comes from the earlier flyer, which shows Gilded Cages. A newer copy of the
flyer (shared by STEREOtype Band from Zach Jacoby Music's post, screenshot
2026-11-30) has the same date, 2–10 PM and admission, but Gilded Cages' logo
is replaced by a "Rock & Roll Institute" logo; the other acts (McKenna Faith
Winters, Jackson Strong, EJ Kane, Stereotype, Austin Karr & the Rock River
Revival Band, and the pink logo that still isn't readable) are unchanged.
Nothing changed in `data/`. If Gilded Cages is off the bill, remove
`gilded-cages`; if Rock & Roll Institute (likely a music school's student
showcase) is an act, add it. In `waiting/` as
`2026-12_whiskeys-toys-for-tots-flyer-v2.png`.

## Hard Rock Casino Rockford: December lounge lineup (adapter duplicates)

A Facebook repost (2026-12-01) of the casino's December graphics: Hard Rock
Cafe stage, Council Oak, and the Hard Rock Live lineup. The `hard-rock-rockford`
adapter has added nothing for December, and the first sets are Fri Dec 4, so
the 26 lounge sets not already listed were hand-entered as `manual` (as the
November item above suggested), with ids in the adapter's pattern
(`YYYY-MM-DD-hard-rock-<act>`, `-cafe`/`-council-oak` for the three acts
playing both stages the same night: Michael Paterson Dec 11, Jon Allegretto
Dec 18, Carson Hall Dec 19). If the adapter later picks these up under a
different casino slug, a duplicate will appear; delete the manual one.
Open points:
- **New artist records, names as printed:** "The Real Deal Band" was kept
  separate from our `the-real-deal` (Best Dam Bar, Kings Bar & Grill)
  (resolved 2026-12-03: The Real Deal's own schedule lists Hard Rock Dec 18,
  9 PM, so the Dec 18 listing now uses `the-real-deal`. The scheduled run
  couldn't delete `data/artists/the-real-deal-band.json`; it has no shows
  left, so please delete it) and
  "Abram Collier" separate from `abram-collier-quintet`/`-nonet`; merge if
  they're the same act. "Alika Arylnn Band" is spelled as on the graphic
  (possibly "Arlynn").

The Cafe-stage screenshot is in `venues/hard-rock-casino-rockford/` since
2026-12-19, like the others.

## ~~Sunset Strip at Grand Avenue Pub, Sat Dec 19: 8 PM or 8:30 PM?~~

Resolved 2026-12-16: a Facebook event by Sunset Strip and Grand Avenue Pub
together (2026-12-16 inbox) shows Saturday Dec 19, 8:30–11:30 PM. Listing
set to 20:30–23:30; both event screenshots now in `venues/grand-avenue-pub/`
(`2026-12_sunset-strip-dec-19-event.png`, `2026-12_sunset-strip-dec-19-band-event.png`).


Our listing (`data/shows/2026-12-19-grand-avenue-pub-sunset-strip.json`,
from the pub's December calendar) says 8 PM. The band's own Facebook event
(screenshot 2026-12-01, shown in GMT: Dec 20, 2:30–5:30 AM) works out to
Sat Dec 19, 8:30–11:30 PM Chicago time. Not changed. If 8:30 stands, set
`startTime` "20:30" and `endTime` "23:30". In `waiting/` as
`2026-12_sunset-strip-grand-avenue-pub-dec-19-event.png`.

## Disco Chicken "Jungle Fowl" drum & bass night, Sat Dec 12: cropped lineup

The event screenshot (2026-12-01; GMT Dec 13, 3–8 AM = Sat Dec 12,
9 PM–2 AM Chicago) shows the flyer with its top cut off: the visible names
are "+ Waveform, + Fugue State, + Wolfman", so at least one more act is
above them. Published as `dj` with those three in `notes` and
`lineupPartial: true` (`data/shows/2026-12-12-disco-chicken-jungle-fowl.json`).
Fill in the full lineup (and artist records) from an uncropped copy. In
`waiting/` as `2026-12_disco-chicken-jungle-fowl-dec-12.png`; the listing
points there, so update `source.file` when it moves to `venues/disco-chicken/`.

## Intimate Affairs (Beloit), "Soul, Sip & Sing Sundays", Sun Dec 6: what kind of night?

Upper Echelon Entertainment flyer: "Soul, Sip & Sing" Sundays at Intimate
Affairs, 2723 Prairie Ave, Beloit; Sunday December 6 (a Sunday in 2026),
4–8 PM, music by a DJ, no cover. "Sing" may mean karaoke or an open mic
for singers, so `dj` vs `karaoke`/`open-mic` isn't clear, and "Sundays"
suggests a weekly night but only Dec 6 is given. Not published. If it's a
DJ night, publish Dec 6 as `dj` (cover `null`) with a new venue
`intimate-affairs` (geocode 2723 Prairie Ave, Beloit WI with Census); if
it repeats, a Sunday rule. In `waiting/` as
`2026-12_intimate-affairs-beloit-soul-sip-sing-dec-6.jpg`.

## Inbox 2026-12-03 (scheduled): held items

- **Fozzy's: VJ Eddiemix "This Saturday Night", 9 PM.** A Fozzy's graphic
  with no date, only "this Saturday". Saved Dec 3, so it would mean Sat
  Dec 5, but the Fozzy's adapter (fozzys.net, run today) has nothing on
  Dec 5 and lists VJ Eddiemix on Fri Dec 11; the same graphic style was used
  for Sat Nov 21, so this may be an old post. Not published. If Fozzy's
  confirms Sat Dec 5, add as `dj`, 9 PM, `vj-eddiemix`. In `waiting/` as
  `2026-12_fozzys-vj-eddiemix-this-saturday.jpg`.
- **Tad's on the Rock, Wed Dec 9: Robert Dean and karaoke.** Tad's own
  Facebook event for a staff member's birthday party (4–10 PM on the
  graphic; the event shows 11 PM GMT = 5 PM Chicago) says "live music from
  Robert Dean and karaoke until we close". No set times, so it isn't clear
  when Robert Dean plays or when karaoke starts. Not published. Once
  times are known: Robert Dean as `live-music` (new artist `robert-dean`)
  and karaoke as a separate `karaoke` listing. In `waiting/` as
  `2026-12_tads-robert-dean-dec-9.png`.
- **Austin Karr & The Rock River Revival Band, "Grand Avenue Pub", Fri
  Jan 22, 2027, 8–11 PM.** The band's own Facebook event (shown as Jan 23,
  2–5 AM GMT, 3 hr, which is Fri Jan 22, 8–11 PM Chicago) is titled "Grand
  Avenue Pub", but its location says only "Rockford, IL". Our only Grand
  Avenue Pub is in Beloit (132 W Grand Ave). Not published. If it's the
  Beloit pub, publish as `live-music` at `grand-avenue-pub` with
  `austin-karr-and-the-rock-river-revival-band`. In `waiting/` as
  `2027-01_grand-avenue-pub-austin-karr-jan-22.png`.
  (Resolved 2026-12-07: the band's own post, 2026-12-06 inbox, says
  "Beloit, Wisconsin ... Grand Avenue Pub, 132 W Grand Ave", 8 PM. Published;
  both files now in `bands/austin-karr-and-the-rock-river-revival-band/`.)

## PAINS and friends at Down Home Trading Post (Durand), Sat Dec 12: third act

- The venue's own Facebook event (7-10 PM, 406 N Center St, Durand) has a
  flyer naming PAINS and Shouldered, plus a third act in handwritten script
  that reads something like "Love Blaster" / "Loveblaster"; I can't read it
  for sure. Published as "PAINS and friends" with `pains` and `shouldered`,
  `lineupPartial: true`. Once the third name is confirmed, add the artist,
  drop `lineupPartial` if the bill is complete, and move the file to
  `venues/down-home-trading-post/` (update `source.file`). Also new: venue
  `down-home-trading-post` (Census address match; no website or socials
  added). In `waiting/` as
  `2026-12_pains-and-friends-down-home-trading-post-dec-12.jpg`.

## Inbox 2026-12-08 (scheduled): held items

- **Grand Avenue Pub blues, Thu Dec 10: name spellings.** Our listing
  (`data/shows/2026-12-10-grand-avenue-pub-blues-perry-webber.json`, from
  the pub's December calendar) uses artists `perry-webber` ("Perry Webber")
  and `looper-lucas` ("Looper" Lucas). The pub's own "Live Blues Show" flyer
  spells them "Perry Weber and Loper"; the pub's weekend post says "Perry
  Weber & Looper". Date and 7 PM match (re-checked). Nothing renamed. If
  "Perry Weber" is right, change the artist's `name` (keep the slug, or
  rename and update the listing); same for "Loper"/"Looper". In `waiting/`
  as `2026-12_grand-avenue-pub-perry-weber-loper-dec-10.jpg`.
- **Tipsy's Tavern: Ugly Christmas Sweater Party with DJ Graves, Fri
  Dec 18, 9 PM.** Flyer: party 9 PM, DJ Graves from 9 PM (a seltzer tasting
  left out); Dec 18, 2026 is a Friday. No town or address on it, and we have
  no venue record (same gap as its Halloween and Nov 28 parties; not the
  Tipsy Hog in Oregon). A web search found no Tipsy's Tavern in the area
  (only "Tipsy" in Dixon, out of area). If it's in the 815 area, publish as
  `dj` with a new venue (confirmed address, Census coordinates) and new
  artist `dj-graves`. In `waiting/` as `2026-12_tipsys-tavern-dj-graves-dec-18.jpg`.
- **District "Wet Wednesday": weekly?** An undated flyer ("Make your
  Wednesdays a little wetter", doors 9 PM, DJ Tydal Wave, "Finish the
  Lyrics") like the one behind the Wed Dec 2 one-off. No date, so nothing
  published. If it's every Wednesday, add a `dj` Wednesday rule at 21:00
  with `dj-tydal-wave` noted (district, kind `venue`). In `waiting/` as
  `2026-12_district-wet-wednesday-undated.jpeg`.
- **Buster's Bar & Grill Music Bingo: weekly?** The bar's post ("Tuesday
  nights just got a whole lot more fun", "12/8, starting at 7 PM", no
  purchase necessary) is published for Tue Dec 8 only
  (`data/shows/2026-12-08-busters-music-bingo.json`, `bingo`, free; host
  name left out). If it's every Tuesday, replace it with a Tuesday `bingo`
  rule at 19:00. In `waiting/` as `2026-12_busters-music-bingo-dec-8.png`;
  update the listing's `source.file` when it moves to
  `venues/busters-bar-and-grill/`.

## Inbox 2026-12-09 (scheduled): held items

- **"Jam Session At The Warehouse", Sat Dec 12, 8–11 PM.** A public
  Facebook event (shown in GMT as Dec 13, 2–5 AM, which is Sat Dec 12,
  8–11 PM Chicago) with a band-on-stage photo. The screenshot shows no
  address or town, and we have no venue called "The Warehouse". Not
  published. If it's in the 815 area, publish as a jam night (`open-mic`
  if it's an open jam for musicians, else `live-music`) with a new venue
  (confirmed address, Census coordinates). In `waiting/` as
  `2026-12_jam-session-at-the-warehouse-dec-12.jpg`.
- **Grand Avenue Pub, Wed Dec 16, BMHS jazz band: still no time.** A
  repost of the pub's December calendar (filed as
  `venues/grand-avenue-pub/2026-12_december-calendar-repost.jpg`) matches
  the copy in `waiting/` and still gives no time for Dec 16; see the
  December-calendar item above.

## Inbox 2026-12-12 (scheduled): That 70's Band Chicagoland 2027 dates

The band's "2027 Show Dates" graphic (Facebook screenshot; weekdays all
match 2027) is in `waiting/` as `2027-01_that-70s-band-2027-show-dates.jpg`.
Published: Grand Avenue Pub Jan 9, Buster's May 15 and Aug 7, Life Church
(Roscoe) Aug 6. When the items below are settled, move the file to
`bands/that-70s-band/` and update `source.file` on those four listings.

- **Alchemy, Rockford, Wed Jun 23, 2027, 6–9 PM.** No venue record. Two
  candidates turned up: Alchemy at Aldeen (1902 Reid Farm Rd, at Aldeen
  Golf Course) and Alchemy at Giovanni's (610 N Bell School Rd, may be
  closed). Not published until we know which.
- **"Beats and Eats", Freeport, Fri Aug 27, 2027, 7–10 PM.** Probably the
  downtown "Eats & Beats" festival at the Freeport Art Museum's Arts Plaza
  (late August), but the graphic gives no venue and the 2027 festival
  isn't announced. Not published.
- **Hope Foundation at American Center, Rockton, Sat Apr 10, 2027,
  7:30–10 PM.** No "American Center" found in Rockton, and no public
  details on the fundraiser. Not published; needs the venue's address.
- **Cropped last row.** The graphic is cut off after Sat Sep 18 (a "SAT"
  row with nothing readable). A full copy of the graphic would show any
  later dates.

## Inbox 2026-12-13 (scheduled): held items

- ~~District: "La Noche Buena Suena Así", Fri Dec 18~~: resolved 2026-12-18.
  The user confirmed the four acts and the $25 cover; published.
- ~~Mary's Place: House Brotherhood, Fri Jan 22 or "Jan 27"?~~: resolved
  2026-12-18. The user confirmed Fri Jan 22, 8 PM; published.


## 2026-12-13 Facebook venue sweep
- Splitters: Dec times aren't on the Park Lanes flyer; listed at 8 PM like past Splitters shows. Monthly flyer PDF is linked from parklanesbowl.com ("Band Listings").
- Whiskey's Roadhouse: no upcoming Facebook events and no flyers in recent photos; nothing new found.

## Inbox 2026-12-17 (scheduled): held items

- ~~Tap 251, Machesney Park: Danny Grams, Fri Dec 18, 7–10 PM~~: resolved
  2026-12-18. The user confirmed 11700 N 2nd St and OK'd a TIGER/Line
  intersection; published with new venue `tap-251`.
- ~~Rock & Roll Institute "Fall Two" Singer Songwriter Show, Sat Dec 19, The
  Music Box~~: resolved 2026-12-18. The user confirmed 7 PM and $12.57 from
  the venue's site; published as "Rock N Roll Institute Songwriter Evening".
- ~~SALT New Year's Eve, Thu Dec 31: Paul Bronson's time~~: resolved
  2026-12-18. The user confirmed 7 PM; published.
- **Grand Avenue Pub, Sat Jan 23: Some Friends of Mine at 8 or 7:30?** The
  pub's January calendar says 8 PM (published). Under the post, a "Top fan"
  commenter replied "Well we are starting at 7:30" next to a comment from
  the Some Friends of Mine account; it isn't clear the commenter speaks for
  the band. Left at 8 PM. In `waiting/` as
  `2027-01_grand-avenue-pub-january-calendar-comments.png`.

## 2026-12-18: Shattered Bar, Sat Jan 2, 2027: Random AF Farewell Show

Published since November at 8 PM from the band's event. The venue now lists No
Dice that night (7 PM, confirmed by the user and published), so the farewell
show is held: confirm whether it moved or was cancelled. Files in `waiting/`:
`2027-01_random-af-farewell-event.png`, `-2` and `-3`.

## 2026-12-18: Beloit and Belvidere follow-ups

- **Ho-Chunk Gaming Beloit: Jones and Owen's Trio, Fri Dec 18 and Sat Dec 19.**
  No start time; the user is getting it. Both dates are in `data/held.json`.
- **The Butterfly Club: Dec 25, Dec 26 and 2027.** Visit Beloit's listing
  (every Friday and Saturday, 7-11 PM, Mike Williamson Trio; Patti Armatto Trio
  on the last Friday of the month) ends Dec 26, and the next two Fridays are
  Christmas Day and New Year's Day. Dec 18 and 19 are published; no weekly rule
  yet (user, 2026-12-18). Needs the club to confirm: is there music Fri Dec 25
  (a last Friday, so Patti Armatto Trio?) and Sat Dec 26, and does it go on in
  2027, starting when?
- **Coach's Corner: Game Night**, Thursdays 6:30 PM (music bingo, trivia and
  games; the venue's calendar). Not listed: mixed, so is it bingo or trivia?
- **Trinadora at the Stockholm Inn:** AllEvents also has her there on first
  Saturdays, 5-7 PM (next Jan 2), and at a Christmas Eve brunch, Dec 24, 10 AM.
  Not added.

## New Year's Eve 2026 (Thu Dec 31): to confirm by hand (2026-12-18)

Check each venue's Facebook events tab first. The guide (`/new-years-eve`) and
its posts pick up a fix as soon as the listing changes.

**Weekly Thursday nights: is it on, cancelled or changed?**
(Re-checked 2026-12-22: none of these venues' own sites says anything about
Dec 31; District's site says only "Thursday Karaoke" in general. Facebook
can't be fetched, so these need your eyes on each events tab.) All five are off the
site for Dec 31 (the date is in each rule's `skip`) and in `data/held.json`. If
one is on, add a dated Dec 31 show in `data/shows` and delete its held entry;
leave the `skip`.

- **Sheila's Daiquiri Lounge**: karaoke, 7-11 PM.
  https://www.facebook.com/p/Sheilas-Daiquiri-Lounge-61558605670373/
- ~~**Benny's @ Nest**: karaoke, 8 PM-midnight.~~ Resolved 2026-12-26: its own
  event is a Glow Party with DJ Slick, 8:30 PM-12:30 AM; published.
- ~~**District**: karaoke, 9 PM, and The Hideaway with DJ Nunu, 9:30 PM.~~
  Resolved 2026-12-28: its own post is a New Year's Eve Party with two DJs, doors
  9 PM; published.
- ~~**Murphy's Pub & Grill**: karaoke, 9 PM.~~ Resolved 2026-12-26: its own flyer
  is a New Year's Eve Party with a DJ, 9 PM to close; published.

**Show time not found.** The Righteous Brothers, Hard Rock Live: the casino's
graphic and event page give only "Doors 7PM", so it's listed as doors
(`startIsDoors`). With the show time known, set `startTime` and remove the flag.
https://www.facebook.com/HardRockRockford

**Parties that don't say what the entertainment is.** Not listed.

- **Rural On Tap**: NYE Balloon Drop & Champagne Toast. No start time either.
  https://www.facebook.com/RuralOnTapRockford/
- **The Glen**, 722 7th St, Rockford: "815 New Years Eve Players Ball", 8 PM-2 AM,
  "grown folk music". DJ, live or neither? No venue record.
  https://www.eventbrite.com/e/2005937601364
- ~~**The Top, Embassy Suites Riverfront**~~: resolved 2026-12-22. Its own
  site (thetoprockford.com) names DJ entertainment, 6 PM-1 AM, $85; published.
- ~~**Buchanan St Pub**, Belvidere: New Year's Eve Party, 8 PM.~~ Resolved
  2026-12-26: no DJ or band (the pub's email reply). Not listed.
- **Mary's Market, Roscoe**: its site says only "Holiday Hours".
  https://www.facebook.com/marysmarketcafe
- **The Lombardi Club**: The Rat Pack Review, 3-6 PM. The flyer says Wednesday
  (Dec 31, 2026 is a Thursday), and the town is unknown.

## Inbox 2026-12-21 (scheduled): held items and questions

- **CJ's Public House: holiday parties, ~~Fri Dec 25~~ and Thu Dec 31.**
  **Dec 25 resolved 2026-12-24:** the bar's own post names DJ B-Side at 8 PM, so
  it's published and its held entry is gone. **Dec 31 is still open.** The
  bar's "Holiday Hours" graphic names an "Under the Lights Party" on Dec 25
  (open 12 PM-2 AM) and an "NYE Party" on Dec 31 (open 10 AM-2 AM), with no
  entertainment or start time. Dec 31 isn't listed; it's in
  `data/held.json`. Publish if music or another listed kind of night is
  named, with a time. In `waiting/` as
  `2026-12_cjs-public-house-holiday-hours.jpg`. (2026-12-26: the identical
  graphic came in again, nothing new; in `waiting/` as
  `2026-12_cjs-public-house-holiday-hours-2.jpg`.)
- **Buchanan St Pub: "Bad Santa", Fri Dec 25, 7 PM** (follows the December
  lineup item above). The pub's Facebook event ("Bad Santa Christmas Party")
  says "We have secured a ton of unmarked, unclaimed freight all for YOU", so
  Unclaimed Freight is a gift giveaway, not a band. No entertainment is
  named, so it stays unlisted unless you want it as `other`. Your call;
  otherwise drop the held entry. New screenshot in `waiting/` as
  `2026-12_buchanan-st-pub-bad-santa-event.png`.
- **District, Thu Dec 24: does the Pajama Jam replace The Hideaway (and
  karaoke)?** District's "Naughty vs Nice Pajama Jam" with DJ Nunu, doors 9 PM,
  is published. The weekly Thursday rules (karaoke 9 PM, The Hideaway with DJ
  Nunu 9:30 PM) still show on Dec 24. If the Pajama Jam is that week's
  Hideaway, or karaoke is off on Christmas Eve, add `2026-12-24` to the
  rule's `skip`. Not changed.
- **Mustang's Bar & Grill street number** (item from 2026-11-10): the bar's
  New Year's Eve flyer (2026-12-21) also says 482 Gardner St, which matches
  our record.

## Inbox 2026-12-21 (scheduled, midday): The Rock Bar & Grill, Beloit

- **Xtreme Bar Bingo, Mon Dec 21** (moved from its usual Thursday for
  Christmas week). The Rock Bar & Grill, 101 Maple Ave, Beloit WI 53511 (no
  venue record yet). Today's post gives no time; 7 PM is only inferred from
  the bar's other nights, so it's not listed. In `data/held.json`.
  https://www.facebook.com/TheRockBarAndGrill
- **Weekly nights there** (from a schedule post of unknown date): Singo
  (`bingo`) Tuesdays, trivia Wednesdays, Xtreme Bar Bingo Thursdays, all
  7 PM. Not added as rules because the post's date is unknown. If they're
  current, create the venue (Census geocode) and the three rules.
- File: `waiting/2026-12_checked-listings-dec-21.txt`. It's also the source
  of the published Culinary Underground trivia and library sing-along; when
  this is settled, move it and update their `source.file`.

## Inbox 2026-12-22 (interactive): held items and questions

All four settled by the user the same day (docs/decisions.md, 2026-12-22):
CJ's Karaoke Bingo is published as weekly karaoke; One More Song for Paulie,
Town Hall Lounge's Christmas bingo and Tipsy's Tavern's "Friday, December
26th" DJ Graves flyer are dropped (files in `skipped/`).

## Inbox 2026-12-24 (interactive): held items and questions

- ~~**The Music Box: BB & The Billies, Fri Feb 5, 2027: time conflict.**~~
  **Resolved 2026-12-24:** 7:30 PM, doors 6:30 (user's website check, and DICE).
  The venue's Facebook post said doors 4 PM, show 8 PM.

Settled the same day (docs/decisions.md, 2026-12-24): A Night for Paulie isn't
listed. The three new Music Box shows are 18+, confirmed on their DICE pages.

## Inbox 2026-12-24 (scheduled): Murphy's open mic, 6 or 7 PM?

- **Murphy's Pub & Grill, Wednesday open mic: time conflict.** The "December
  Headliners" flyer (12/2 to 12/30) came in again today and says "Every
  Wednesday at 7 PM". It's the same graphic we filed on Dec 1
  (`venues/murphys-pub-and-grill/2026-12_open-mic-december-headliners.png`).
  The pub's later flyer for Dec 16 says 6 PM and names a different Dec 16
  headliner, so it looks like the newer word: **the listing stays at 6 PM**
  (`data/recurring/murphys-pub-and-grill-open-mic-wednesday.json`, `checked`
  not bumped). To settle before the next one, Wed Dec 30: ask the pub, or
  check whether today's image was a new post. If it's 7 PM, set `startTime`
  to `19:00`. In `waiting/` as
  `2026-12_murphys-open-mic-december-headliners-7pm.jpg`.

## Inbox 2026-12-28 (scheduled): held items and questions

- **District, "R&B Turnt Taco Tuesday" with DJ Nunu: no start time or date.**
  District's post (Dec 27) says only Tuesday, no cover. Dec 29 is the next
  Tuesday; it could also be weekly. Add as `dj` (`cover: null`) once a time is
  known, or as a rule if it's every week. In `data/held.json`. In `waiting/` as
  `2026-12_district-rnb-turnt-taco-tuesday.png`.
- **Wild Cherries (Belvidere), Free Progressive Bingo, Wed Dec 30: no start
  time.** Add as `bingo` once it's known. In `data/held.json`. The same post is
  the source of the published New Year's Eve karaoke (8:30 PM), so when this is
  settled, move the file and update that listing's `source.file`. In `waiting/`
  as `2026-12_wild-cherries-week-of-dec-30.png`.
- **Prairie State Winery, Genoa: Paul Bronson, Sat Feb 13, 2027, 1:30-4 PM
  (area call).** Genoa is borderline, the same open question as Genoa Veterans
  Home above. If it's in, add the venue (Census coordinates) and the show. In
  `data/held.json`. In `waiting/` as
  `2027-02_paul-bronson-prairie-state-winery-genoa.png`.
- ~~**The Real Deal at Kings Bar & Grill, Thu Dec 31: 8 or 9 PM.**~~ Resolved
  2026-12-28 by the user: 8 PM-midnight, as in the band's Facebook event. (Its
  earlier post and schedule say 9 PM; not confirmed with Kings.)

## Inbox 2026-12-30 (scheduled): held items and questions

- **Best Dam Bar, Thu Dec 31: Rollin' Whiskey or Acoustic Axis?** We list
  Rollin' Whiskey, 8 PM-midnight (`data/shows/2026-12-31-best-dam-bar.json`,
  last checked Dec 18). The bar's own post from the evening of Dec 29 names only
  Acoustic Axis, live music at 9 PM. It's the newer word, so it may well be a
  replacement, but it doesn't mention Rollin' Whiskey. **Listing not changed.**
  If it's a swap: new artist `acoustic-axis`, `startTime` 21:00, drop the
  `endTime` and the allevents link, and move the file to
  `venues/best-dam-bar/`. In `data/held.json`. In `waiting/` as
  `2026-12_best-dam-bar-acoustic-axis-nye.jpg`.
- **Pig Minds Brewing, Sat Jan 30, 6-9 PM: who is playing?** A cropped reel in
  the same screenshot shows an act's date list with the name cut off (a guitar
  in the picture). It also has a January date at Mary's Market Roscoe,
  5:30-7:30 PM, that looks like "Jan. 28", a Thursday, so the weekly live music
  rule already covers that slot; only the act's name is missing. In
  `data/held.json`. Same file as above.
- **Sea Pub karaoke: two leftover dated listings.** Karaoke is weekly from Jan 8
  (new rule), so `data/shows/2027-01-08-sea-pub-karaoke.json` and
  `data/shows/2027-01-22-sea-pub-karaoke.json` can be deleted. The scheduled run
  isn't allowed to delete files. They're harmless: same details, and a dated
  listing hides the rule's entry that night.
