# Progress – Where We Stopped

**Last update:** 2026-11-22

## "Before we start" checklist
| # | Step | Status |
|---|------|--------|
| 1 | Problem & user | ✅ Done → `02-problem-and-user.md` |
| 2 | MVP scope | ✅ Done → `03-mvp-scope.md` |
| 3 | Screen sketches | ✅ Done → `04-screens.md` |
| 4 | Success goal | ✅ Done → in `03-mvp-scope.md` |
| 5 | Tools (Node, Git, editor) | ✅ Installed |
| 6 | GitHub account | ✅ Done (new personal account) |
| 7 | Project setup (empty React project) | ✅ Done – React (Vite) in `app/`, Git on, private repo: https://github.com/sheerm0162/music-practice-app |
| 8 | Sample data (playlist + chords) | ✅ Done – `data/playlist.txt` (1,228 songs, "הכל כולל הכל") + `data/song-chords.json` (40 songs: 30 English – chords from Claude, need checking; 10 Hebrew – chords from Tab4u) |
| 9 | Build the screens | 🚧 In progress – ✅ logic (`app/src/logic/songs.js`), ✅ Home, ✅ My Chords, ✅ My Playlist (filters, search, chord tags with missing in red, 🎸/⭐ marks, ▶ opens exact Tab4u page), ✅ Song page (chords, paste-your-own sheet), ✅ Practice (unlock card, New songs / Songs I know tabs), ✅ Play by Chord, ✅ My Progress (month calendar – tap days practiced; goal = days/week; 🔥 streak = weeks in a row goal reached) · ALL 7 v0.1 SCREENS BUILT · ✅ success goal PASSED |
| 10 | Support the whole playlist | ✅ Done (2026-11-16) – links: **1,114/1,217** (Tab4u 823, Ultimate Guitar 291) · chords: **1,072 auto + 40 manual** · 103 not found. Exact chords (#15), two-name tags A# / Bb (#16), strict artist match (#17), loose/deep + bracket-words search (#19), covers 🎤 + Fix link (#20) |

## Next steps
1. ✅ v0.1 success goal passed (2026-11-15).
2. ✅ Whole playlist supported (see #10).
3. ✅ QA: `data/review-links.md`; 40 hand songs use Tab4u page chords (#18).
4. ✅ Deep search (artist song list, loose names, Hebrew↔English by sound): +46 links. Sheer to check 5 suspicious: Merov Ahava (→ בועז בנאי, probably wrong), לא יוצא למסיבות (→ ג'יין בורדו), עניין של זמן 2, כשזה עמוק, Hakol Beseder Remix.
5. ✅ Bracket-words search (`--variants`, "I Want You (She's So Heavy)"): +6 links.
6. ✅ Covers pass (`--covers`): +62 links, marked 🎤 in the app. 🔧 Fix link button built.
8. ✅ Loose pass (`search_loose`: almost-same song name, number words → digits) + `BLOCKED` list of wrong matches.
9. ✅ Check list done (2026-11-22): Sheer checked all 12 in `05-to-check.md`. 3 wrong (Run the World, Don't Rush, לא יוצא למסיבות) → link removed + BLOCKED; 9 correct.
**Now:** links **1,148/1,217** · **1,145 songs with chords** · **69 not found** (2026-11-22 deep search: Sheer marked 34 songs as "pretty sure playable" → 18 found + approved; list in `data/guitar-check.json`).
10. ✅ **Online + installable (2026-11-22):** https://guitar-kjdlmuuxl4jg.vercel.app (Vercel, free, hard-to-guess name, `noindex`). Manifest + 🎸 icon → iPhone Safari → Share → Add to Home Screen. Fixed address = chords stay saved (mark them inside the home-screen app – it has its own memory, separate from Safari). 🔧 Fix link hidden online (works only with `npm run dev`). Update the online app: `cd app && npm run deploy`.
11. 🚧 **v0.2 – Login & data in the cloud** (scope: `06-v0.2-scope.md`, decisions #21–24). Roadmap phases: 1 Login (A, only Sheer) → 2 better app (diagrams, capo, 87 not found) → 3 CV-ready (demo account, case study) → 4 other users (B).
    - ✅ Step 1: scope approved · ✅ Step 2: Supabase project set up (table `user_data` + RLS, sign-up closed, visitors blocked – checked from outside)
    - ✅ Step 3: login page (`src/pages/Login.jsx`, gate in `App.jsx`, `src/supabase.js`). Email code works. Needed **custom SMTP = Sheer's Gmail + app password** (templates are locked without it); "Magic link or OTP" template = `{{ .Token }}` only. Tested on localhost – NOT online yet (deploy after steps 4–6).
    - ✅ Steps 4–6: `src/sync.js` – every change saved on the device + to the account 1s later; offline → retried when back online; app open / back to the app → pull cloud (cloud wins, except pending). First login per device = MERGE its data into the account. Log out on Home. Published online.
    - ✅ **v0.2 DONE (2026-11-22) – success goal passed** (iPhone ↔ computer). Stays logged in per device.
12. ✅ **v0.3 Chord diagrams DONE (2026-11-22)** – scope `07-chord-diagrams-scope.md`, decisions #25–31. chords-db (MIT) + own SVG (`src/components/ChordDiagram.jsx`, `src/logic/diagrams.js`), power chords + easy versions added by us, shape titles. Shows in Play by Chord (top), My Chords (👀 See how to play), Song page (tap a chord). 93% coverage.
13. ✅ **v0.4 Easier with capo + 👤 My Profile – DONE (2026-11-22)** – scope `08-capo-scope.md`, decisions #32–36. `src/logic/capo.js` (best capo 0–7, fewest missing, lowest capo), "Capo N" in lists, Home "+ Y with capo", song page box + chord translation. Capo switch OFF by default (My Chords, synced). Tested by Sheer.
**Roadmap note:** Phase 4 gets a **welcome setup** for new users (which chords you know, capo yes/no).
**▶ WHERE WE STOPPED (2026-11-22):** Phase 3 started (Sheer: Phase 3 before the Phase 2 leftovers). ✅ Bottom tab bar (#40) + Home dashboard (#41) – both tested by Sheer on iPhone. New design: Sheer chose 🎨 **Playful** (#44) – Pixel removed, no design switch. Step 1 (Home + tab bar) online. Then (Sheer: design at the end) built #45 data behind login, #46 demo, #47 case study – all ONLINE. Since then: more guitar marks ✅ (#49–50), offline bug ✅ (#51), 'songs with no chords' parked. **Phase 4 started (planning only, 2026-11-22):** Sheer chose **anyone can sign up**, **automatic chord search on a server**, imports **Apple Music + Spotify**. I proposed 5 steps (launch last): 1 shared song library (one row per song in Supabase, shared by all) → 2 server search in the background (each song searched once, names + link only, credit, slow) → 3 import Apple .txt + Spotify (Exportify file) → 4 welcome setup (songs appear as found) → 5 open sign-up + proper email sender (needs a domain ~$10/yr – Gmail would show Sheer's address) + terms/contact page. Risks told: chord sites' rules forbid automatic reading → could block the server; Spotify login >25 users needs approval. **2026-11-25: approved (#52–#55)** – import is now one TuneMyMusic CSV (replaces step 3 above), ISRC matching, then the 20-song chord search test. **Test result: 2 of 20 (Tab4u only, #56) → rethink the chord source / target user before building. Waiting for Sheer's choice.** **Then:** open dataset test = 39% coverage but non-commercial license (#57); CSV import built, not published (#58). **▶ Resume from `12-open-questions.md`.** **Order now (#59–#60): friends-only Phase 4 → design → intro page (last); no case study / video.** **Friends step 1 LIVE 2026-11-25 (#61):** SQL run, 6 files + 1148 shared songs uploaded, published. **Step 2 (song matching, #64) LIVE 2026-11-25.** Step 3: Chordonomicon rejected (#65), Tab4u search for the friend's songs (`tools/find_missing.py` → `data/shared-chords.json`) running. Step 4 (sign-up page `/join`) built, not live: Sheer turns on sign-ups + sets the "Confirm signup" email to show the code. Next: 2 ISRC matching, 3 find missing chords, 4 sign-up page (#62), 5 welcome setup. Open items for Sheer: case study text + 60s video. Design (other screens) at the end. Design step 2 at the end. Full to-do = Roadmap section below.
7. Ideas: "easy version with capo" (transpose), Chordify for songs still without chords, chord diagrams (Tab4u finger positions).

## 🗺️ Roadmap / to-do (updated 2026-11-22)
**Phase 1 – Login (only Sheer)** ✅ done (v0.2)

**Phase 2 – Better app for me**
- ✅ Chord diagrams (v0.3)
- ✅ Easier with capo (v0.4) + 👤 My Profile (capo, level, guitar)
- ✅ Deep search for the songs not found (87 → 69) + smarter search tool (`--smart`, #38)
- ✅ Ran `--smart` on the 66 left: only 1 found (Sheer ✘). 30 of them are rap/dance/electronic. Automatic search has reached its limit → add by hand / AI title translation later
- ⬜ Nagnu: read chord names (now link only – chords load with JavaScript)
- ⬜ English → Hebrew song names automatically (needs AI; done by hand today) – Phase 4 for other users
- ⏸️ Songs with no chords (72: ~40 rap/dance, 17 Sheer marked playable, 2 have a Tab4u link but chords not read – Crazy, מה נעשה). Idea: quick re-read of the 2 + "✍️ Add chords" (type names / paste a sheet → chord names read). **Sheer 2026-11-22: skip for now**
- ✅ **Recommended guitar per song** (v0.5, `09-guitar-type-scope.md`, #39): ⚡/🪕 mark only, never hides; 37 songs marked; user can change it
- ✅ **More guitar marks** (#49, #50, 2026-11-22): AI check per song (`data/guitar-ai-check.json`) + MusicBrainz artist styles (`tools/artist_styles.py` → `data/artist-styles.json`, only the 69 artists needed – MusicBrainz is slow/busy) → `tools/guitar_marks.py` → `data/guitar-marks.json` (6th file in `app_data`). 37 → 133 marks; 6 wrong marks removed. Sheer agreed 10/10 ✅. Online ✅ (data uploaded). Two levels (#50): strong = "Best on electric" (tag in lists) / soft = "Electric on the original – any guitar works" (song page only). 11 "likely" without support (e.g. David Broza, nylon) – no mark for now

**Phase 3 – CV-ready** (Sheer: do Phase 3 before the Phase 2 leftovers)
- 🚧 Clean up the look – ✅ bottom tab bar (Home · Playlist · Practice · Chords · Profile) instead of ← Back on main pages (#40); more look work next
- ✅ Home = **my dashboard** (#41): this week + I practiced today, 3 big numbers, next chord to learn, almost there (1 chord away), wishlist
- 🚧 **New design = 🎨 Playful** (#42–#44: compared with Retro, then Pixel; Sheer chose Playful, others removed). Step 1 = base + Home + tab-bar icons ✅ · ⬜ step 2 = all other screens (Playlist, Practice, Chords, Profile, Song, Progress, Login)
- ✅ **Chord data behind the login** (#45, online 2026-11-22) – private table `app_data` (SQL run, only Sheer is admin, 5 files uploaded; visitors get "permission denied"). Device copy for offline, cleared on log out. **After fixing links / running tools: localhost → Profile → ⬆️ Upload data, then deploy**
- ✅ **Demo** (#46) – "Try the demo" on the login page, 31 sample songs (`tools/make_demo.py` → `app/src/demo/demo-data.json`), saved as `demo:…` on the device only, never synced. Online ✅
- 🚧 **Case study page** (#47) – `/case-study`, public, screenshots from the demo (`app/public/case-study/`). ⬜ Sheer records the 60s video (`11-video-script.md`) → `demo.mp4` + `HAS_VIDEO = true`. Online ✅ https://guitar-kjdlmuuxl4jg.vercel.app/case-study
- ✅ **App opens offline** (#48): service worker `public/sw.js` (pages: internet first / saved copy offline; app files + fonts: saved copy first; Supabase never cached). Offline = saved login used at once, no cloud calls (they'd wait ~30s). Found by Sheer's airplane-mode test. Tested offline in headless Chrome (demo + simulated login)
- ✅ **Offline after fully closing the app** (#51, fixed 2026-11-22, Sheer tested on iPhone ✅): the service worker saved the page but NOT the app's code (JS/CSS) – on a fresh start offline nothing could load. Now `sw.js` v2 saves the code files at install (read from index.html) + `ignoreVary` when looking them up. Tested with the server switched OFF (true offline): opens + demo works
- ⬜ (end of Phase 3) finish the design: other screens in Playful (Sheer: design at the end)

**Phase 4 – Other users**
- **▶ NEWEST (2026-11-25, end of night):** **LIVE = everything up to #105**, app name **Play Your List** (Sheer ran the deploy). `main` = `design-2`; keep working on `design-2`.
- **On localhost, not live (2026-11-26, `design-2`):** #106 welcome setup screens 1–2 (DON'T publish before the other screens), #107 quiz rounds, #108 chord theory, #109. #110 bug report built (Sheer must run supabase/04-bug-reports.sql, then send one test). Waiting for Sheer: check GuitarTabs.cc (Claude: later; Ultimate Guitar / Songsterr / Chordify / E-Chords / Chordie block frames), fix 3 wrong diagrams (#108).
- **#111 welcome setup screens 3–7 + first chord: built on localhost, not live.** Next: Sheer tests, bug report SQL, intro page, then publish (#106–#111 together).
- **PUBLISHED 2026-11-27: #106–#123 are LIVE** (merge 781d093). Bug report table created + tested end to end (report #1, 2026-11-27) ✓. Sheer checked the new version on iPhone (Practice, Profile, sound, map): looks good ✓. Own checks (Hi Sheer!, Until I Found You, wishlist song) ✓ (2026-11-27). /join verified in a clean browser: shows the sign-up form ✓.
- **Latest (2026-11-26, end):** #117–#122 on localhost too: daily chord-change challenge, week goal (pick 1–3 songs, easiest first; song name shows only after choosing; goal after chord changes), Practice tiles (Learn / Quizzes / Rhythm), gold level card, honest syncing screen. Note: the chord check is a quick lookup in our shared list (seconds); "can take a minute" is only fully true once a server search exists. Sheer's own songs are almost all in the list (1067), a friend's only ~17%. Test on iPhone: Wi-Fi link http://192.168.1.117:5173 (Mac on, same Wi-Fi) or publish.
- **Also on localhost (2026-11-26):** #112 diagrams + easy chords, #113 quiz score screen, #114 metronome + chord changes, #115 levels/points + song progress, #116 music map. Still not built from the first ideas: microphone feedback (Claude's next pick), strum patterns, tap-the-rhythm, song learning paths, friends/challenges, piano.
- **❓ Open for Sheer (updated 2026-11-26):**
  1. Test the whole setup (localhost:5173/welcome?new, logged in)
  2. Bug report: run `supabase/04-bug-reports.sql` (2 rows), send a test, "Get bug reports", write "check bugs"
  3. Sign-up page: localhost:5173/join shows the app while logged in → open it in a private window
  4. Own checks: "Hi Sheer!", iPhone swipes + sound, "Until I Found You" version, lost wishlist song
  - **Playlist link – findings (2026-11-27):** Spotify (new apps since Feb 2026): songs only for playlists the logged-in user owns/collaborates on, owner needs Premium, max 5 users → "paste any public link" NOT possible. Options for friends: YouTube Data API (free key, any public playlist, no login) · Spotify login (own playlists) · Apple Music API ($99/yr) · Deezer (check terms). Needs a Vercel server function for keys. Claude's pick: YouTube Music first. **Personal helper DONE:** `tools/tmm_export.py "<link>"` → TuneMyMusic → CSV in data/imports/ (Vietnam Loop 449 songs, ~5 min; 500 free tracks; personal only, not for friends).
  - **▶ WHERE WE STOPPED (2026-11-28, late):** #124–#133 PUBLISHED to the live app / iPhone on 2026-11-28 (Sheer ran the deploy). Built: pattern Listen button + say-it line + faint miss arrows (#129), patterns sound the same every time + waltz accent (#130), link import reuses today's file + restart message (#131), level names New / Beginner / Not a beginner (#132), **playlist easiest first + "Easy chords" switch (#133)**. Sheer's link-only sign-up test WORKED (446 songs, Vietnam Loop). **NEXT – IN PROGRESS: "build the server with everything" (Sheer, 2026-11-28)** = a free Vercel function `app/api/playlist.js` (+ `api/_youtube.js`) that turns a **YouTube / YouTube Music playlist link** into the song list with the official YouTube Data API (free key; Sheer creates it in Google Cloud and adds `YOUTUBE_API_KEY` in Vercel + `app/.env.local` – never me), only for logged-in users (checks the Supabase token), same link box online; Spotify/Apple links online → "coming later, use YouTube Music link or a file"; on localhost Spotify/Apple keep the TuneMyMusic script. NOT a free server running the TuneMyMusic script (their terms, shared 500 free tracks, breaks). Sheer's PC must be on for the script today.
  - CV line (Sheer, 2026-11-28): Built "Play Your List", a guitar-practice web app that turns your playlist into a learning path (React, Supabase, AI-assisted).
  - **▶ WHERE WE STOPPED (2026-11-28, ~22:30):** LIVE = up to #149 (setup "Where is your playlist?" + TuneMyMusic steps, intro slides at /join, loop fix #144, open-outside button + shapes #142). On design-2, NOT live yet: case study + README update (#152) → Sheer runs the deploy. Repo is PUBLIC (#150, data/ + TMM bot removed from history, local backup `Desktop/Sheer P/music-practice-app-BACKUP-2026-11-28.git`); docs moved to `docs/` + README (#151). Rule: every change → update case study + README (#152).
    - **Popular-songs search (#146) running on the Mac:** at 1,262/1,754, 867 found (Hebrew part done, English now). ~30 songs failed on Tab4u timeouts/522 → re-run `python3 tools/find_missing.py data/imports/popular-all.csv` after it ends (tried songs are skipped). Then localhost Profile → **Upload data to cloud**.
    - **Sheer's to-dos:** YouTube key (#147 steps) → Vercel + app/.env.local. Optional: iPhone Shortcut test for Apple Music (Sheer doubts people have Shortcuts – parked).
    - **Next build options:** smarter, more realistic daily practice (Sheer asked, next); "Pick your songs" from the library; Spotify login (max 5 users); open sign-up (`JOIN_OPEN = true` in App.jsx); demo song page shows "Open on Tab4u" button instead of the frame – check why.
  - **YouTube server built (#147), waiting for Sheer:** create the free YouTube key → add YOUTUBE_API_KEY to Vercel (Production) + app/.env.local → publish → test with a public YouTube Music playlist.
  - **TO DO after the YouTube server (Sheer, 2026-11-28):** make the daily practice (Today's practice) **smarter and more realistic**.
  - **RUNNING (started 2026-11-28 ~21:15):** popular-songs search (#146) on Sheer's Mac – check `tail data/imports/popular-search.log`; when it says "Done" → localhost Profile → **Upload data to cloud**. If the Mac slept, run it again (songs tried are skipped).
  - **▶ WHERE WE STOPPED (2026-11-28, ~21:00):** LIVE = up to #140 (online chord search for missing songs works on Vercel 24/7 + pop-up + centered pill). NEXT options: (1) YouTube playlist-link server (official API, free key by Sheer) so friends can paste a link online, (2) remove the `/join` lock when Sheer is ready to send to friends, (3) Sheer's verdict per picking/strumming pattern, (4) intro page. Watch: Vercel logs (`npx vercel logs --since 1h`) to see the search runs; if Tab4u blocks → pill says "Couldn't search".
  - ✅ **#137–#139 online search LIVE + WORKS (2026-11-28 20:52):** first run on Vercel: 6 tried, 3 found (Tab4u answers Vercel). Needed `supabase/06-server-access.sql` (service_role grants). (pill position fixed in #140)
  - **#137 online search setup steps (done):** to turn on → Sheer: (1) run `supabase/05-song-requests.sql`, (2) Vercel → Settings → Environment Variables: `SUPABASE_SERVICE_ROLE_KEY` (Supabase secret key) + `CRON_SECRET`, (3) deploy, (4) test: log in to a test account on the live app → add a playlist again → pill "Finding chords…".
  - **#135–#136 (2026-11-28 evening, localhost, not live):** next chord weighs difficulty; missing songs → `song_requests` → Profile "Find chords for new songs" (Sheer must run `supabase/05-song-requests.sql` first); how-it-works cards + honest Ready line. Tested: search endpoint found Yellow (Coldplay), skipped a fake song. Idea later: run the search every night automatically (Mac must be on).
  - ✅ 2026-11-28: login emails now sent from a **separate sender Gmail** (Sheer made it + an app password, Supabase SMTP updated; old setup gave "Error sending magic link email"). Tip: Google app passwords need 2-Step Verification, and with 2 Google accounts use `/u/1/apppasswords`.
  - Still open: Sheer's verdict per picking/strumming pattern · "Confirm signup" email with `{{ .Token }}` · publish #124–#133 when Sheer says.
  - **BUILT #127 (test version, localhost): Picking + Strumming trainers – Sheer to say which patterns are good.** Was: **NEXT (Sheer, 2026-11-27): picking practice (תרגולי פריטה / fingerpicking).** Sheer: "this is also something important on guitar – remember it as the next thing". Ideas in the 2026-11-27 chat: picking patterns on the chords you know (p-i-m-a), a moving pattern view synced to our metronome (slow → faster), a few patterns from easy (bass + 3 strings) to Travis, sound demo of each pattern, a daily picking step in Today's practice, songs that use the pattern.
  - **LATER – option D (Sheer said yes, then "save it for later", 2026-11-27):** on localhost only, the setup's "Add your playlist" screen gets a "Paste your playlist link" box → a Vite dev plugin (like bug-reports-plugin.js, localhost + own-origin only) runs `tools/tmm_export.py <link> --auto` (new flag: no input(), no Finder; fail = exit code) → returns the CSV → same path as "Choose the playlist file" (Welcome.jsx SongsScreen, parsePlaylist). Show progress lines while it runs (~5 min). Wizard-of-Oz test of link-only onboarding; then option A (YouTube Music API) for everyone.
  - **REMEMBER – playlist link (Sheer, 2026-11-26, "solve later"):** Sheer wants: paste a playlist link → the app gets the songs. NOT allowed: a script that drives TuneMyMusic or reads Spotify / Apple pages (their rules; our earlier rule). Allowed: Spotify official Web API (Feb 2026: new dev apps need the owner's Premium, max 5 users, fewer features – check if reading playlist items still works, with / without user login, and if users need Premium) · Apple Music API ($99/year). Small step meanwhile: setup screen with 2 choices – "Apple Music on a Mac: Export Playlist" (has Genre) / "Spotify or phone: TuneMyMusic" (has ISRC).
  - **REMEMBER (Sheer said):** when all is done and Sheer wants to send the link → open sign-ups in Supabase + code in the "Confirm signup" email. Intro page: NOT YET – remind later.
  - Answered: fix diagrams ✅ (#112), easy chords until 5 ✅ (#112), Tab4u message – no need, upload 28 songs – no need, Heartwood – checked, not worth it (#112)

- **Next:** (1) Sheer checks: localhost:5173 logged in → Profile says "Hi Sheer!"; reload the app on all devices; iPhone: re-add the icon (new name), swipes, Listen quiz sound (2) welcome setup – plan written in `13-welcome-setup-scope.md`, approved (answers: name once, real percent, A); screens 1–2 built (#106), next: screens 3–5, then 6–7; 0 chords needs a "first chord" suggestion. Asked 2026-11-26: bug report option (Supabase table + download on localhost – proposed) (3) intro page, last, replaces `/case-study`. Checked live in the demo only; not checked: logged-in account, real iPhone, learning chords syncing between devices.
- **EARLIER (2026-11-25, end of day):** ✅ Tab4u chords inside the app + crop (#67) – LIVE. Waiting for Sheer's check on iPhone (one Hebrew + one English song). Known limits: crop only in computer windows ≥860px (smaller = crowded), iPad not tested, needs internet, fixed crop sizes break if Tab4u changes its design.
- **Open for Sheer:** (1) ask Tab4u for permission (frame + chord names)? (2) sign-up page text OK? (`localhost:5173/join`; to go live remove `import.meta.env.DEV &&` before `window.location` in App.jsx) (3) ⬆️ Upload data for the 28 new shared songs – I suggested holding it until Tab4u answers (number should be above 3,432) (4) start step 5, welcome setup? (5) check the "Until I Found You" match (Em Beihold version). Don't import Sheer's new CSV yet (no genre → some guitar marks lost).
- **After step 5 (Sheer, in Supabase):** allow new users to sign up; "Confirm signup" email must include `{{ .Token }}`.
- ⬜ Open sign-up
- ⬜ **Smart welcome setup** – Sheer's idea: think through the setup questions (chords I know, capo, level, guitar…), and let the user **start using the app while the playlist scan runs** – show songs as soon as their chords are found
- ⬜ Import your own playlist · find chords for any song
- ⬜ Copyright check · proper email sender (not Gmail)

**Last – maybe later (Sheer 2026-11-22: not now, keep "no chords found" for now)**
- ⬜ **"Not a guitar song"** – app suggests (genre + no chord page = 32 songs), user decides. Scope ready: `10-not-guitar-scope.md`

## Tech notes
- Git identity for this repo only: sheerm0162 / GitHub noreply email (global Git stays the work email).
- `gh` CLI logged in as sheerm0162.
- Run the app: `cd app && npm run dev`
- Supabase project `guitar-practice` (free, Frankfurt): URL `https://kqsnwjtmtpkldgxmgzev.supabase.co`, publishable key `sb_publishable_-IU4GDaanF1wk-Zs8WVGKQ_RHYEkpGD` (public by design, safe in the app; NEVER put the secret key in the app). Setup SQL: `supabase/01-setup.sql`.
- Online app: Vercel project `guitar-kjdlmuuxl4jg` (Sheer's Vercel account, Google login). Publish changes: `cd app && npm run deploy` (builds on this computer, because the data is in `../data`). Not auto-deployed from GitHub. If deploy says "commit author doesn't have access" → GitHub must be connected in Vercel → Account → Authentication (done 2026-11-22).
- Python tools: `tools/find_links.py` (links; `--retry` = smarter 2nd pass; `--deep` = artist song-list pass; `--variants` = keep bracket words; `--covers` = song name only, marked 🎤), `tools/fetch_chords.py` (chord names only). Both save progress to `tools/*.work.json` and write the app's data file only at the end.
- 🔧 Fix link: song page → paste a Tab4u/UG link → dev server (`app/fix-link-plugin.js`, `/api/fix-link`) reads chord names → `data/link-fixes.json`. Fixed links win over everything. Works only with `npm run dev`.

## Files in this folder
- `00-project-brief.md` – the full app idea
- `00-progress.md` – this file
- `01-decisions.md` – decisions log
- `02-problem-and-user.md` – problem statement + persona
- `03-mvp-scope.md` – v0.1 scope
- `04-screens.md` – screen sketches (7 screens)
- `05-to-check.md` – links Sheer should check / fix
