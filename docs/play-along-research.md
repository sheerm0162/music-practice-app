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

## 7 Dec night – automatic version v11–v15 (Sheer asleep: "explore deeply; if as good as Riptide best version, run it on the whole library")
Measured against the 4 hand-made versions: **same chord at the same moment** (any key) and **chord changes on time** (±1 beat). Code: tools/play-along-research/ (decomp.mjs = scoring, ev15.mjs = run all).
| Version | Idea | Wonderwall | Riptide | Let It Be | Stand by Me |
|---|---|---|---|---|---|
| v10 (6 Dec) | each sung line's chords spread evenly | 53 / 90 | 57 / 78 | 35 / 86 | 30 / 40 |
| v11 | blocks of repeating chords in the stream | 33 / 56 | 61 / 81 | 20 / 68 | 28 / 36 |
| v12 | one half-bar grid, best-path search | 35 / 94 | 62 / 80 | 13 / 46 | 30 / 44 |
| v13 | **one steady loop** for the song (noLabels, even lengths) | 34 / 52 | **90 / 100** | 34 / 97 | 25 / 42 |
| v14 | parts cut by the code, one loop per part | **81 / 95** | 69 / 90 | 36 / 79 | 23 / 40 |
| **v15** | one loop if it covers ≥ 70% of the page, else v14 parts | **81 / 95** | **90 / 100** | 30 / 73 | 23 / 40 |
- Tempo was not the problem (with the hand-made tempo the scores barely move); the problem was **where chords sit**: lines start at uneven times but the band keeps a steady grid. Steady loops fix it.
- Speed (v15): try the music site's BPM, its half and its double, keep the best fit to the lyric times, then count fast songs in half time. Let It Be 70.2 → 73.3 (real 72.4), Brown Eyed Girl 71.7 → 75.7.
- Loop "coverage" predicts quality: one-loop songs (Riptide 0.95, Shake It Off 1.00, When I Come Around 0.74) get the right loop; multi-part songs (Wonderwall 0.41, Stand by Me 0.48, Let It Be 0.53) need parts.
- Still bad: messy chord pages (Stand by Me's passing chords), a live band's moving tempo (Let It Be). The record's key is unknown when the page uses another (Riptide page = 1 fret lower).
- Hebrew pages: chord order in the HTML = sung order (checked on סע לאט: C → C/B → … → C7 bass walk), so they work the same.
- **Library run** (tools/play-along-research/auto/): every Tab4u song → LRCLIB synced lyric times (exact song check; live versions / medleys skipped) + Deezer BPM/length + the Tab4u page (one page per 2 s) → compute.mjs → play-along-auto.json with **chord names, beats, BPM, start only (no lyrics)**. Tiers: good (one loop + lines matched ≥ 60% + speed fit ≤ 0.2), maybe (several parts), no.

## 8 Dec – review + ear test + start fix (test pages only)
- Review (Fable agent): the test player ignored the start time and had no count-in; lyric times give speed only ±0.3 s; 12 of 40 songs differ >1.5% from the audio speed (Deezer 30 s preview); key from chord pages right 21/22.
- **Ear test (Sheer):** Wonderwall + Riptide guitar ahead with the lyric speed, Stand by Me maybe, Let It Be good → **the audio speed is right** (87.25 / 101.15 / 118.72; Let It Be 72.44 both).
- Done on the test pages: exact decimal speed, 1-bar count-in, "🎤 Singing starts now" tap (jumps to the first sung beat, +0.15 s tap delay), ◀ ▶ ±0.05 s nudge; automatic intros = whole loops from the loop's first chord. Only the first-sung beat number is kept (no lyrics).
- Next: audio speed + key check for all songs (Deezer preview, numbers only, ~13 h).

## 8 Dec – audio check on all songs (step 3)
- tools/play-along-research/audio/audio-batch.py: Deezer 30 s preview per song → audio speed, key shift, tuning, chord-match score. Preview deleted right away; numbers only (cache/audio). 6,749 songs, 6,394 with audio, ~4 h. (Run by Sheer with `!` – this session's sandbox blocks the preview server.)
- apply-audio.py → data/play-along-auto.json: speed = audio speed when within 4%; key moved ±1 fret when sure (margin ≥ 0.08); pass = audio + speed ≤4% + score ≥ 0.3 + key clear.
- **Result: 784 of 1,351 good songs passed** (+3,799 maybe). Not passed: weak match 1,300, key unclear 400, no preview 370, speed >4% 103. 605 songs read as whole-number BPM (click-track songs) = good sign.
- Next: Sheer listens to 12 passed songs → first release = good + passed (784) in the app.

## 9 Dec – "better versions" of 3 automatic songs (Sheer: the 12 passed songs "sound weird")
Songs: עוד פעם (Monica Sex), Shape of You, Matilda. Tools: tools/play-along-research/better/ (barscope.py = "bar microscope", cands.py, build.mjs → build2.mjs, mock.js, better2.html = the test page).
**Round 1** (Sheer: "much better"): real parts instead of one loop, a strum/pick per part, loudness per part. Matilda's speed was wrong (131 → 114) and it's fingerpicked.
**Round 2** – each record's 30 s clip on the bar grid: chord per beat, bass note per beat, hits per 16th step.
| Song | Found | Audio match |
|---|---|---|
| עוד פעם | whole grid was **1 beat late**; loop G3 Em1 Am2 Em2; מעבר = A Em G D ×2 (D not on the chord page) then Am-Em, G, Am-Em; speed 116.75; straight 8ths | 0.44 → **0.69** |
| Matilda | chords + bass confirmed bar by bar; record picks steady 8ths (round 1 too busy) | 0.43 (auto) → 0.57 |
| Shape of You | chords confirmed per beat; 3-3-2 confirmed + clap on beat 4; starts at 0.00 | 0.37 (percussion-heavy, stays low) |
**Lessons (why "passed" songs sounded weird):**
1. One loop + one strum for a whole song sounds wrong even with the right chords. Parts + a feel per part + loudness per part matter most.
2. A lyric line's start is NOT a bar line (pickups / late entries: 0.25–0.9 bar). Never put the grid on line starts. Get the beat phase from the audio (chord per beat must fill whole bars).
3. Speed: compare the same line in verse 1 vs verse 2 (or chorus 1 vs 2) + the audio; fitting all lines to bars is biased. Check the harmony repeat period (Matilda: 4.2 s = 2 bars at 114, not 131).
4. 🎤 "Singing starts now" must use the exact beat of the first lyric time (not a bar start) – was up to 1.5 beats off.
5. Strum per part can be measured: average hits per 16th step (straight 8ths vs 3-3-2 vs 16ths).
6. Chord pages miss chords (the D) and chord lengths; distorted guitars hide major/minor (A vs Am).
7. The audio score that "passed" songs (≥ 0.3) is too weak: a right grid gives 0.57–0.69 on guitar songs, a wrong one 0.40–0.46. Percussion-heavy songs stay low even when right.
8. Fingerpicked song → default to Pick, calm 8ths.
**Limits:** only the 30 s clip is checked by audio (Deezer and iTunes give the same clip); other parts follow the chord page + lyric timing. עוד פעם's ending is a guess.
**Waiting:** Sheer listens to round 2. The page is not updated yet (the session's claude.ai account changed).
