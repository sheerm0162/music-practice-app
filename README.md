# Play Your List 🎸

**A guitar-practice web app that turns your own playlist into a learning path.**

Most guitar apps teach you *their* songs. Play Your List starts from the songs you already love: it finds their chords, shows which ones you can play today, and tells you the one chord that unlocks the most new songs.

I started it as a tool for myself; now my friends use it too, each with their own playlist.

**Try the demo (no sign-up):** https://guitar-kjdlmuuxl4jg.vercel.app/demo · **Case study:** [/case-study](https://guitar-kjdlmuuxl4jg.vercel.app/case-study) (no login)

<p>
  <img src="app/public/case-study/home.png" width="160" alt="Home – my week, streak, today's practice, next chord" />
  <img src="app/public/case-study/playlist.png" width="160" alt="My playlist – easiest first" />
  <img src="app/public/case-study/bychord.png" width="160" alt="Learn a chord – diagram, sound, easier versions" />
  <img src="app/public/case-study/practice.png" width="160" alt="Today's practice – 5 short steps" />
  <img src="app/public/case-study/rhythm.png" width="160" alt="Rhythm – chord changes, strumming, picking" />
  <img src="app/public/case-study/song.png" width="160" alt="Song page – chords, Play along and the chord sheet" />
</p>

## Why this repo is interesting

This is a learning project in **product building**: I built it step by step with an AI pair-programmer (Claude) to practice the PM side of the job – scoping, deciding, testing with real users and writing down the *why*. The code is the result; the docs are the process.

### Start here

| Document | What you'll find |
|---|---|
| **[Decisions log](docs/01-decisions.md)** | 175+ product & technical decisions, each with the date and *why* – the best single view of how the product evolved |
| [Project brief](docs/00-project-brief.md) | The original idea, differentiator and 3-phase roadmap |
| [Problem & user](docs/02-problem-and-user.md) · [MVP scope](docs/03-mvp-scope.md) | Who it's for and what v0.1 had to prove |
| [Progress](docs/00-progress.md) | The running "where we stopped" log, phase by phase |

### Decisions worth reading

A few entries from the [decisions log](docs/01-decisions.md) that show the trade-offs:

- **#1, #6 – Start small.** A web app instead of an iPhone app, and a real playlist through an exported file instead of a paid Apple Music integration: test the core value first.
- **#135 – "Next chord to learn" weighs difficulty.** Ranked by songs unlocked × how easy the chord is, so beginners get A or E before F.
- **#133 – Easiest first.** The playlist is sorted by how far each song is from playable.
- **#137, #144 – A 24/7 chord search on a free server**, and the bug found in production logs (song names with brackets made it search the same 6 songs in a loop).
- **#141 – Checking the rules before building.** Every candidate chord site was checked for frame blocking, terms and robots.txt; none allowed showing its pages inside the app, so the feature wasn't built.
- **#168, #169, #174 – Measure the gap, then pick the source.** The main chord site had only 36% of top English songs. The biggest alternative answered with a bot check, so it was dropped; two sites that allow programs were added. English songs with chords: 563 → 1,098.
- **#171, #172 – Make the habit achievable.** A song stays in the daily practice until it's done on 3 different days, and users choose how many steps count the day.
- **#146 – Solving cold start.** Pre-loading chords for Israel's ~6,000 most-streamed songs, so new users get value on day one.
- **#178 – Look past your own data source.** The library came from streaming charts; comparing it with a chord site's most-viewed songs found ~1,000 Hebrew guitar classics that were missing.
- **#155 – Hebrew songs in English letters.** A "sound key" (consonants only) makes "Malkat Hador – Omer Adam" find מלכת הדור; keys that fit two different songs are dropped.
- **#217 – Test as a brand-new user.** A fresh account with 2 chords showed "you can play 0" and a quiz with chords never learned; fixed with easy-song suggestions, known-chords-only quizzes (challenge from 5 chords) and smaller pop-ups.
- **#147, #149 – Official APIs only.** YouTube playlists through the official API; Spotify and Apple through a guided export, not scraping.

### Feature scopes

Each version was scoped before building, with a success goal:
[v0.2 login & cloud](docs/06-v0.2-scope.md) · [v0.3 chord diagrams](docs/07-chord-diagrams-scope.md) · [v0.4 capo](docs/08-capo-scope.md) · [v0.5 guitar type](docs/09-guitar-type-scope.md) · [v0.6 not-a-guitar-song (parked)](docs/10-not-guitar-scope.md) · [Welcome setup](docs/13-welcome-setup-scope.md) · [Screens](docs/04-screens.md)

## Versions

Small versions, each with one success goal tested on my own phone:

| Version | What | Goal |
|---|---|---|
| v0.1 | My playlist + chords I know → songs I can play, next chord, streak | Find 5 songs I can play from my own playlist ✅ |
| v0.2 | Email-code login + sync between phone and computer | Mark a chord on the iPhone, see it on the computer ✅ |
| v0.3 | Chord diagrams with easier versions | Learn a new chord without leaving the app ✅ |
| v0.4 | "Easier with a capo" | More playable songs without new chords ✅ |
| v0.5 | Recommended guitar per song | A mark only – never hide a song ✅ |
| v0.6 | New design – a colorful card on every page, own drawings | Feels like an app ✅ |
| v0.7 | Daily 5-step practice, quizzes, chord changes, strumming & picking with real sound | A full practice day in the app ✅ |
| v0.8 | Music map (hidden for now, #201), easiest-first playlist, difficulty-weighted next chord | Beginners get A or E before F ✅ |
| v0.9 | Welcome setup, 24/7 chord search server, ~6,000-song library | Songs with chords on day one ✅ |
| v0.10 | 3-day songs, day-count setting, 2 more chord sources, most-played guitar songs (~9,600-song library) | English songs with chords 563 → 1,196 ✅ |
| v0.11 | Ready for 25 friends: each user searches only their own songs, stricter artist matching, YouTube "Song - Artist" titles, Hebrew songs in English letters found through Tab4u artist pages, vibrations (Android), "Hi {name}!" on Home, song suggestions from the shared library ("Songs you can play" + Add), a "Next step" bar through today's practice, phone fixes from the first real test, points for every practice step + a level-up screen, daily strumming / picking step, "the stage is ready" card when nothing is playable yet, a cleaner settings-list profile, a chord search that keeps going when you switch apps, a server search every minute with the app closed (Supabase pg_cron; 2 tries a song, sites in parallel at a polite pace, missed songs searched again when the search improves, #238; a 6-hour pause after a site's bot check, #241), a Listen-quiz speaker that hears taps near its edge (#239), short Hebrew titles in English letters matched (#240), Hebrew artists' English names (Wikidata + MusicBrainz, hand-checked: "Itay Levi" finds איתי לוי, #242), remixes get the original song's chords or an honest "no guitar version" (#246), a slow chord site is skipped instead of stopping the search (#245), a 3rd English chord site (AZChords, #247), all-Hebrew songs find the library's English-artist copy ("אם תרצי | Hanan Ben Ari", #249), musicals matched by their show (album) name, accented names matched, a "Wrong chords? Tell us" button, a 4-step daily practice with a hidden bonus, weekly challenges and one song over N days (Profile) | 25 friends can import at once ✅ |
| v1.0 | Open sign-up (the phone's Back gesture goes to the previous screen, #282; covers found when the lyrics match, artists with two names, capo written in words – old misses searched again, #281; missing songs from old playlists now reach the daily search, #279; today's strumming challenge opens on its chord, #278; Play along on every song page – the app plays the song's chords with a strum or picking pattern and you play with it, #276; chords first on the song page, #277; "Update my playlist" adds only the new songs, and Replace / Add use the same pick-your-app steps as the setup, #270–#273; missing songs searched again every day, #275; the pick as the app icon and the WhatsApp link preview, #267; "Your playlist is ready" pop-up when the song search ends, #266; a fun "add more songs I can play now" card when you can play fewer than 10 songs, #265; Apple Music: paste the playlist link – no outside site, #263; one tidy "Add your playlist" screen for every music app, #264; no playlist? start with 31 well-known songs, #251; the demo leads to "Create my account", #252; more playlist files are read – Apple Music's Mac export, "Title / Song" columns, ";" files, #253; the sign-up remembers your email while you read the code email, #254; a playlist with no chords yet still offers easy songs, #255; first-day polish: honest "today" text, a quiz never has one answer, "Practiced today" asks before removing, #256; a beginner's first song step on practice day 3–4, not 7–10, #258; one "How was it?" star rating after the first full practice day, #259; Hebrew song names in lists read in their own direction, #260; Add to Home Screen offered after the first practice step, #187; the setup ends on the "stage is ready" card when nothing is playable yet, #218; pop-ups are phone-size bottom cards, #223) · pick your music app (YouTube link / guided Spotify & Apple export), intro slides | Friends can join from their phone – in progress |

## How it works

| Part | Tech |
|---|---|
| App | React 19 + Vite, installable on the phone's home screen |
| Login & data | Supabase (email code login, Postgres with row-level security – users only see their own data) |
| Server | Vercel functions (free plan): chord search for missing songs (Tab4u, then Chordie / Chords-and-tabs for English) (on demand + every minute through a Supabase timer; a site that blocks us is paused by itself and the other sites go on, #257), YouTube playlist import |
| Sound | Web Audio API – metronome and strumming/picking patterns with a lookahead scheduler |
| Playlist import | YouTube Data API (official) · Apple Music: paste the playlist's share link (its public page, up to 300 songs, #263) or a guided TuneMyMusic file · "Update my playlist" reads the saved link again and adds only new songs (#271) · Spotify: a guided Exportify file |

Folders: `app/` the web app and server functions · `supabase/` database setup (SQL) · `tools/` data scripts · `docs/` product documents.

**Not in this repo:** the chord data (`data/`) collected from chord sites stays private, out of respect for those sites' terms. So the app won't build from a fresh clone without it.

---

Built by Sheer as a product-building learning project, with [Claude Code](https://claude.com/claude-code).
