# Play along research – sound like the real song (6 Dec)

Goal (Sheer): Play along should sound like the real song – right speed, right chord changes, right rhythm, for strum and pick.
Test page: https://claude.ai/artifact/BGPTrff5KhS4uUV6HChN2G · code: tools/play-along-research/ (no lyrics or chord pages are saved).

## How we measure ("compare to the real song")
The synced lyrics (LRCLIB, free, open) give the real second each line starts. Score = how far our line starts are from the
real ones (seconds), our length vs the real length, % of chord changes on whole/half bars. 23 songs (15 English, 8 Hebrew).

## Versions
| Version | Idea | Line error | Length vs real |
|---|---|---|---|
| v1 (app today) | each chord once, 1 bar, 60 BPM | – | – |
| v2 | chord page order, each line 1/2/4 bars | 5–67 s | up to +60% |
| v3 | **the real song leads**: every synced line (repeats included) gets the chords of the page line with the same words | 0.1–0.3 s | ±3 s |
| v4 | chords on bar lines inside a line; a chord at the end of a line starts the next line | 0.2–0.5 s | ±3 s, 86–100% half bars |
| v5 | match part of a page row (pages often put 2 sung lines on one row); intro = verse chords when the page has none; line starts on half bars | 0.1–0.8 s | |
| v6 | play to the real end with the page's solo/outro | | all within a few s (Hotel California 392/391) |

Lines that got chords from the page: 71–100% (Hebrew 85–100%).

## Sound (test page versions 2–3)
Real shapes (the chord page's own fingering, e.g. Wonderwall's G 320033), the app's string sound, one voice per string,
accents, swing, a muted "chk", a little room sound. Capo read from the page, also in words ("Capo on the second fret").

## Speed (BPM)
- Deezer has a BPM for ~half the songs; some are double (Hotel California 147 → 74, Let Her Go 149 → 75).
- Speed from the lyrics' timing: right 7/13 overall, but **5/5 when the fit is good** (error < 0.15) – e.g. Creep 92.
- Order: Deezer (halve when > 170, or > 140 and the lyrics say half) → GetSongBPM (free key – Sheer signs up) → lyrics
  estimate when confident → a guess the user can change.

## Still a guess / next
- Strum/pick per song: by speed for now (slow → picked, mid → pop, fast → driving). Real patterns need more data.
- 3-beat songs (waltz) can't be detected yet → GetSongBPM gives the time signature.
- Key when the page has no capo and the recording differs (Green Day half step down) → GetSongBPM gives the key.
- Songs with no synced lyrics (~1 in 4 Hebrew): chord page order (v2).

## How to build it into the app (proposal – not started)
**Rule we keep:** the app never stores lyrics (chord names only). The lyrics are needed only to *line up* the chord page
with the real song, so the server does that once and saves only the result: a list of `chord · beats · part`
(e.g. `Em7·4·Intro, G·4, … Cadd9·2·Chorus`) + BPM, capo and the page's finger shapes. No words are saved.

1. **New server route `/api/play-along`** (Vercel, free): for one song → read its chord page (Tab4u, polite queue) +
   synced lyrics (LRCLIB) + BPM (Deezer) → v6 timeline → save it in `song_chords.content.timeline` → return it.
2. **On demand:** the first time anyone opens Play along on a song, the app asks the route (a few seconds, "Getting the
   song's rhythm…"); after that it's saved for everyone. No big batch over 23,000 pages (too much for the sites).
3. **No synced lyrics / no page rows:** fall back to today's Play along (chord order, a bar each), clearly labelled.
4. **Player:** today's PlayAlong card + the test page's sound (real shapes, one voice per string, patterns per song,
   swing, accents), the part name (Intro / Chorus), tap a chord to jump, speed slider starting at the real speed.
5. **Speed:** Deezer → GetSongBPM (needs Sheer's free key) → lyrics estimate when confident → 80 + "set your speed".

Cost: free (LRCLIB and Deezer need no key). Work: about 2 sessions (route + player), then a phone test.

## 7 Dec – one song done as well as possible: Wonderwall (page https://claude.ai/artifact/6M4qMsQmTYN4qCxtXFjKJ7)
Sheer: "not sure it's good enough" → add strum arrows; focus on one song vs online lessons.
- Sources: Lauren Bateman's Wonderwall chart (16th strum, push marks, pre-chorus strum, one 2/4 bar), Hooktheory (4/4, F# minor, 87 BPM). 4 lesson sites give 4 different strums.
- Built bar by bar (tools/play-along-research/wonderwall.mjs) and fitted to the record's line times: **0.24 s mean / 0.6 s max** (auto v7: 0.4 s), length 259 s vs 258 s. Tested post-chorus 4/6/8/10 beats → 8 fits best.
- The record is **88.7 BPM**, not 87 (lesson sites) – 4 s of drift over the song.
- Player v8: strum arrows for every song (↓ ↑, small = light, lit = now); the push (chord changes one 16th early); a different strum for one part (pre-chorus); 2-bar patterns.
- Lesson for the app: order + length are automatic already; push, per-part strum and odd bars need a hand-made "how it's played" card for top songs.

## 7 Dec – 3 more best versions (same page, now "Play Along Best Versions")
Riptide, Let It Be, Stand by Me – lessons + structure, fitted to the record (tools/play-along-research/best3.mjs tries several structures per song and keeps the closest).
| Song | Real speed | Line error (max) | Versions tried | Learned |
|---|---|---|---|---|
| Riptide | 102.2 | 0.38 s (1.3) | 12 | "D DU UDU" on every chord; chorus muted hit; F only at bridge end; capo 1; 2-bar break before the bridge |
| Let It Be | 72.4 | 0.56 s (1.5) | 48 → 18 | 2 chords a bar; walk-down F C/E Dm C Bb F/A G F C; solo 12 bars; live tempo moves |
| Stand by Me | 120.0 | 0.56 s (1.3) | 2 | one 8-bar loop all song; strings solo 16 bars; no strummed guitar on the record |
Fair comparison: auto stays near the lyrics by stretching bars (19–71% of changes on a bar line); best versions = 100% steady bars.
Bug found on the way: I first counted Let It Be's verse twice as long (err 3.7 s) – the fit exposed it.
