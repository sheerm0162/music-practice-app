# Decisions Log

A list of key decisions and why we made them. (PM habit: write down decisions so the team remembers the "why".)

| # | Date | Decision | Why |
|---|------|----------|-----|
| 1 | 2026-11-15 | Start as a **web app** on the computer, not an iPhone app | Free, fast to test, no Apple payment yet |
| 2 | 2026-11-15 | Use a **sample song list** first, no Apple Music yet | Apple Developer account costs $99/year; add music services later |
| 3 | 2026-11-15 | **No server** at the start | Not needed for the first version; add later for user data, API keys, chords |
| 4 | 2026-11-15 | **React** for the screens (frontend) | Most common way to build web screens in companies |
| 5 | 2026-11-15 | **Python (FastAPI)** for the server later (backend) | Very common in startups; Sheer learns both languages |
| 6 | 2026-11-15 | **Real Apple Music playlist in v0.1** via exported file (replaces #2 sample list) | The playlist is the main value; export is free, live connection later |
| 7 | 2026-11-15 | Chords for playlist songs **added by hand** in v0.1 | Automatic chord collection is big; test the core idea first |
| 8 | 2026-11-15 | Home = menu: My Playlist, My Chords, Practice, **My Progress** (new) + streak | Simple, clear navigation; goals & streak in one place |
| 9 | 2026-11-15 | **Added to v0.1 (scope increase, on purpose):** "I know this song" + Wishlist icons, weekly goal, practice log, streak | Fit the core motivation idea; accepted knowing v0.1 gets bigger |
| 10 | 2026-11-15 | **No lyrics copied into the app.** ▶ Play now links to the exact Tab4u page; user can paste their own sheet (saved only in browser) | Lyrics are copyrighted + chord sites forbid copying; credit ≠ permission. Public app would need a license or a Tab4u partnership |
| 11 | 2026-11-15 | My Progress = **month calendar** (tap days practiced), no minutes per session; weekly goal in **days**; 🔥 streak = **weeks in a row** goal reached; week starts **Sunday** | Simpler to use (fewer inputs); streak rewards consistency; Israeli week |
| 12 | 2026-11-16 | Support the whole playlist: find a chord-page **link** for every song (Tab4u first, then Ultimate Guitar), then read **chord names only** from those pages – private use | Sheer needs to know what they can / can't play for every song. Sites' rules don't allow automatic copying → OK only for private use; a public app needs licensing / partnership |
| 13 | 2026-11-16 | ~~App uses **basic chords**~~ (replaced by #15) for "can play": Am7→Am, D9→D, Cmaj7→C, G/B→G (major/minor kept) | Chord sites list rich versions; beginners play the basic chord. Trade-off: some easy shapes (Fmaj7) become harder basics (F) |
| 14 | 2026-11-16 | "Song name only" matching only for clear covers (הכוכב הבא / 'cover') | Otherwise wrong matches (Beatles 'I Want You' → Bob Dylan) |
| 15 | 2026-11-16 | **Exact chords** – C9 ≠ C, Am7 ≠ Am, G/B ≠ G. Replaces #13 | User feedback (Sheer): "I don't know C9, I should learn it." Simplifying made the app say "you can play it" when you couldn't → broke trust. Cost: fewer ✅ songs (34 vs 55 with G C D Em Am) |
| 16 | 2026-11-16 | Same chord, two names → **one tag with both**: "A# / Bb", "A#m / Bbm", "G/F# / G/Gb" | Sheer's idea. A# and Bb are truly the same chord (unlike C9 vs C), so songs written either way should count together |
| 17 | 2026-11-16 | **Artist must always match** (≥80% by sound); with several artists on either side, one matching pair is enough. Better sound rules (פ=p/f, ג'=j, s/z/ts/tz/צ), word-by-word match | Sheer found a wrong link ("Hakol Beseder" → Noam Rosh). Old bar (60%) let wrong artists through; re-check of ~1,000 links found 2 wrong, all borderline ones correct |
| 18 | 2026-11-16 | All 40 hand-picked songs now use **chords from their Tab4u page** (not Claude's memory) | QA showed 29/30 of Claude's versions differed (capo/easy key, missing chords). One source = app matches what ▶ opens. Trade-off: original keys are sometimes harder → future "easy version with capo" feature |
| 19 | 2026-11-16 | Smarter name matching: deep search through the artist's Tab4u song list (loose names ≥80%, Hebrew↔English by sound) + try each name **two ways** – without the brackets' words and with them ("I Want You (She's So Heavy)"); junk words (Remastered, Live, feat., Remix…) removed | Sheer's examples (איך אפשר, Achshav Karov, I Want You). +52 links. Artist must still match (#17) |
| 20 | 2026-11-16 | **Covers: auto + human check.** Song-name-only search (any artist) only if exactly ONE artist on the site has that song → marked **🎤 other version**. Plus **🔧 Fix link** on the song page (paste the right link → chords read → saved in `data/link-fixes.json`, wins over everything). Updates #14 | Covers / stage names / translated band names failed the artist rule. Test: 17/20 right; mistakes = common English names. Classic automation-vs-accuracy trade-off → automate, show it, let the user correct |
| 21 | 2026-11-22 | **Supabase** for login + database (free plan). v0.2 users = **only Sheer**, built ready for more users | Login & database ready-made, little server code, free (500 MB ≈ hundreds of users; pauses after ~1 week unused). "Build vs. buy" – replaces building our own Python server now (#5); FastAPI later only if needed |
| 22 | 2026-11-22 | Login with **email + 6-digit code** (not magic link / Google) | On iPhone a home-screen app can't receive a link or Google sign-in back (they open in Safari). A code is typed inside the app → works everywhere |
| 23 | 2026-11-22 | **Save data as-is** – one row per user per item (same keys as the browser today) | Smallest change = less risk. Real tables later, when we need search / stats across users |
| 24 | 2026-11-22 | **Phone copy + cloud** (cloud = main copy, last change wins) | Fast, works offline; one user → "last change wins" is safe |
| 25 | 2026-11-22 | Finger positions from **chords-db** (open, MIT) – not from Tab4u / UG | Free + allowed in a public app (CV demo, more users). Chord sites don't allow copying |
| 26 | 2026-11-22 | **Draw our own diagrams** (SVG) | No extra library, full control of the look |
| 27 | 2026-11-22 | Show the **first (easiest) shape**, others with ◀ ▶ | Beginners need the easy shape first |
| 28 | 2026-11-22 | **Power chords** generated by us; rare slash chords → "No diagram yet" + look-up link | Coverage 91% → 93% of chord uses; the rest is rare |
| 29 | 2026-11-22 | Play by Chord: picked chord shows **at the top** (diagram + songs), chord list hidden until "Pick another chord" | Sheer's feedback: had to scroll past hundreds of chords to see how to play |
| 30 | 2026-11-22 | Each shape gets a **title in words**: Easy version (added easy shapes + any fret-1 shape without barre, e.g. open C) / Full barre · fret N / Small barre · fret N / Up the neck · fret N (made automatically from the shape) | Sheer: "Shape 2 of 4" says nothing; titles help choose. Words, not icons (Sheer's request) |
| 31 | 2026-11-22 | Added **Easy versions** (4 strings, no full barre), shown first, for F, Fm, F#, F#m, Bb, B, Bm | chords-db starts these with a full barre – too hard for beginners |
| 32 | 2026-11-22 | Capo **0–7**; pick the position with the **fewest missing chords**, then the **lowest capo**. Show only if it means fewer chords to learn | Above 7 is hard to play; lower capo = closer to the original sound. Measured: 9 basic chords → 111 songs now + 152 with capo (~2.3×) |
| 33 | 2026-11-22 | Songs playable with capo **count as playable** (lists, Practice, Home), marked **"Capo N"** with the easy chords; Home shows "X can play + Y with capo" | That's the value – more songs I can play now; kept separate in the numbers so it's clear |
| 34 | 2026-11-22 | Song page shows a **chord translation** ("F → D") | The Tab4u sheet shows the original chords; the translation lets me read it with the easy shapes |
| 35 | 2026-11-22 | Chord types stay exact when moving (#15): F7 → D7 | The app must not say "you can play it" when you can't |
| 36 | 2026-11-22 | **"I play with a capo" switch, OFF by default** (My Chords, saved in the account). Off → capo songs not counted; song page shows a small "Easier with a capo → Turn on" hint. A first-time setup question comes later (Phase 4 welcome setup) | Sheer's idea. Not everyone has a capo – counting capo songs as "can play" for them breaks trust (like #15). Safe default; the hint keeps the feature discoverable |
