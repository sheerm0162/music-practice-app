# Play along – how to make a version that sounds like the song

Written 9 Dec 2026, after Sheer approved "round 2" of עוד פעם, Shape of You and Matilda ("round 2 sounds good!").
This is the method and the tool for every new song. History and measurements: `docs/play-along-research.md`.

## 1. What "good" means

A play along is good when you can play it **together with the record** and it feels like the song:

| Must be right | Why it matters |
|---|---|
| Speed (BPM) of the record | 1% off drifts away from the record in half a minute |
| Bar grid (where beat 1 is) | A grid 1 beat late sounds "weird" even with the right chords |
| Real parts (intro, verse, bridge, chorus…) | One loop for a whole song is the main reason songs sounded weird |
| Chord lengths inside the loop (G 3 beats, Em 1 beat…) | Chord pages don't give lengths |
| A strum or picking **per part** | Verse and chorus are played differently on the record |
| Loudness per part | Quiet verse, full chorus |
| Strum or Pick by default | What the record does (Matilda = Pick) |
| Key (capo) of the record | So it sounds right next to the record |

Rules that always hold:
- **No lyrics are saved.** Only chord names, beats and numbers. Lyric times are used for timing and stay in `cache/` (not in git).
- The audio is a 30 s preview, used for measuring and **deleted** right after.
- Sources: the chord page (Tab4u / Chords-and-tabs), LRCLIB (lyric times), Deezer (preview + speed). Not allowed: Songsterr-type sites.
- Say what is a guess. Only the 30 s clip is checked by audio; "100%" can't be promised.

## 2. The tool

```
cd "Music Practice App"
node tools/play-along/make.mjs "Song title" "Artist" --url <chord page link>
```
`--url` is not needed when the song is in `data/shared-chords.json`. Needs: node, python3 + numpy, macOS (`afconvert`). About 15 s a song.

What it does, in order:
1. **Reads the chord page** – chords in order, part names, capo, finger shapes.
2. **Gets the lyric times** (LRCLIB) – when each line is sung.
3. **Finds the same recording on Deezer** (same length) – speed hint + 30 s preview.
4. **Automatic draft** (`draft/`, the v15 method) – a loop or parts on a steady bar grid.
5. **Measures the draft on the record** (`measure.py`):
   - the record's speed, and whether another speed (×7/8, ×8/7) fits the bars better → then it drafts again at that speed and keeps the better one;
   - the key (how many frets from the page's chords);
   - the chord and the bass note heard on every beat, next to the plan;
   - hits per 16th step for every part → **a strum pattern per part**;
   - loudness per part.
6. **Applies your hand fixes** from `tools/play-along/songs/<id>.fix.json` (section 4).
7. **Writes:**
   - `out/<id>.json` – the play along (chords + numbers only);
   - `out/<id>.report.txt` – what to check by ear, the strum table, the bar-by-bar list;
   - `out/index.html` – a test page with every song made so far (card design B). Open it in a browser.

`<id>` is printed by the tool (16 letters, made from title + artist).

### What the tool gets right by itself (tested 9 Dec)
| Song | Automatic result |
|---|---|
| Matilda | Found the wrong speed by itself: 130.7 → **114.05** (score 0.39 → 0.57, same as the hand version) |
| Riptide (new song) | Speed 101.03 and "1 fret up" – both match what we know of the record |
| Shape of You | Right loop, speed 96 – only the per-part feel is missing |
| עוד פעם | **Flagged as wrong** (25% of beats agree, score 0.41). The hand version scores 0.63 |

### What it can NOT do by itself
- Chord lengths inside a loop (G3 Em1 Am2 Em2) and chords missing from the page (the D in עוד פעם's מעבר).
- Real parts when the draft says "one loop".
- Strum or Pick by default (no reliable measure yet) – it always says Strum.
- Parts outside the 30 s clip: their strum is copied from a similar part.
- Bass-walk chords (D/A, A/G in Matilda).

So: **automatic = right speed, key, start and a measured strum. A version at round-2 level still needs a short hand pass** on the songs that are flagged.

## 3. Reading the report

The top of `out/<id>.report.txt` lists what to check. What each line means and what to do:

| The report says | What to do |
|---|---|
| "chords match the record weakly (score …)" | Under 0.5 on a guitar song = something is off. Right versions give 0.55–0.7. Drum-heavy songs stay near 0.4 even when right – then use "chords agree %" |
| "only N% of the beats sound like the planned chord" | Read the bar list: `plan` vs `heard`. Write the loop the record plays into the fix file |
| "chord changes may sit 1 beat later/earlier" | A chord in the loop is shorter or longer than planned (e.g. G4 Em4 → G3 Em1), or the grid is a beat off |
| "strongest low hits are on beat 3" | The bar line may be off by that many beats: change `t0` by that many beats (60/bpm seconds each) |
| "the speed may be X" | Check the same lyric line in verse 1 and verse 2: the time between them must be a whole number of bars |
| "one chord loop is used for the whole song" | Write the real parts (fix file) |
| "strum not measured for: …" | Those parts are outside the clip. Listen and set them by hand if they feel wrong |
| "the record sounds N frets from the page" | The tool uses the record's key. Compare with the song page's capo in the app (they must agree on the card) |

The bar list reads like this (עוד פעם, automatic draft – clearly wrong):
```
bar  68  7.79s Verse   plan D D D D      heard Dm D Dm Dm    bass D D D D
bar  69  9.85s Verse   plan Bm Bm Bm Bm  heard A A A Em      bass A A A G
```
`heard` = the nearest major/minor chord on each beat, `bass` = the lowest note. Trust the bass for the root; major vs minor is unclear under distorted guitars.

## 4. The fix file (hand pass)

`tools/play-along/songs/<id>.fix.json` – every field is optional. Run the tool again after each change; the score should go up.

```json
{
  "bpm": 116.75,
  "t0": 0.05,
  "parts": [
    ["Intro",  "G3 Em1 Am2 Em2", 4],
    ["Verse",  "G3 Em1 Am2 Em2", 6],
    ["Bridge", "A4 Em4 G4 D4", 2],
    ["Chorus", "G3 Em1 Am2 Em2", 6]
  ],
  "defaultKind": "strum",
  "strums": { "my_verse": "D-M-D-M-D-D-D-M-", "my_chorus": "D-DuD-DUD-DuD-DU" },
  "strum": "my_verse",
  "patBy": { "Chorus": "my_chorus" },
  "volBy": { "Intro": 0.75, "Verse": 0.85, "Chorus": 1 }
}
```
- `parts`: `[name, "chord+beats …", how many times]`, in song order. Replaces the whole timeline. (`tl` = the full list by hand, if needed.)
- `t0`: seconds on the record where beat 0 is. `sing`: beat where the singing starts (worked out from the lyric times if left out).
- `strums`: 16 steps a bar – `D` `U` strong, `d` `u` soft, `M` muted, `x` chuck, `-` rest. `strum` = the default, `patBy` = per part.
- `picks` / `pick` / `pickBy`: the same for picking – 16 steps: `B` bass, `A` other bass, `1` `2` `3` top strings, `""` rest.
- `defaultKind`: `"pick"` for a fingerpicked record.
- `shapes`: finger shapes (6 MIDI notes, low string first, `null` = not played) for chords the tool doesn't know.
- `transpose`: frets up, to sound like the record.

The three approved songs are saved as fix files – use them as examples:
`70320929570dfdce` (עוד פעם), `91041ba7855c19ea` (Shape of You), `40387b7ee36d8798` (Matilda).

## 5. The hand pass, step by step (what made round 2 good)

1. Run the tool. Open the report.
2. **Speed first.** If flagged, compare the same line in two verses and the speed candidates. Set `bpm`.
3. **Bar grid.** In the bar list, a chord must fill whole bars. If every change comes a beat early, the grid is a beat late → move `t0`. Never put the grid on where lyric lines start (lines start 0.25–0.9 bar off).
4. **The loop.** Write what `heard` + `bass` show, with beats per chord.
5. **Parts.** From the chord page's part names and the "Parts in order" line. Mark parts you could not check ("guess").
6. **Strum per part.** Start from the tool's pattern in the report (straight 8ths / 3-3-2 / 16ths). Verse lighter, chorus fuller.
7. **Pick or strum.** Listen to 10 s of the record.
8. Run again. Guitar song: aim for score ≥ 0.55 and chords agree ≥ 60%.
9. **Listen** on `out/index.html` next to the record. Keep the old version to compare.
10. Before it goes into the app: compare chords + capo with the song page (they must agree).

## 6. The card (design B, chosen by Sheer 9 Dec)

Shows only: song name + singer · big current chord in the middle, next chord, part name · strum arrows · chord strip (tap to jump) · Play / Stop · Strum / Pick (opens on what the record does) · − Slower · BPM · Faster + (5 BPM a tap, works before Play) · Song speed.
The count-in always plays. No click, no labels, no 🎤 button.
Still to decide: the "▶ Now" button, the help line and the two links.

## 7. Files

| Path | What |
|---|---|
| `tools/play-along/make.mjs` | The one command |
| `tools/play-along/measure.py` | Measures a clip against a timeline |
| `tools/play-along/draft/` | The automatic draft (v15) + chord page readers + finger shapes |
| `tools/play-along/audio/` | Speed, chroma, locate (numpy only) |
| `tools/play-along/template.html` | The test page (card design B + the player) |
| `tools/play-along/songs/` | Hand fix files (in git) |
| `tools/play-along/cache/`, `out/` | Local only (lyrics, pages, results) – not in git |
| `tools/play-along-research/` | The research history (older scripts, some no longer run) |

## 8. Putting it into the app for all songs – the plan (not started)

1. **Batch test, 20 songs.** Run the tool on the 20 most-played songs of our users. Sheer listens. Count how many are good with no hand pass, and how long a hand pass takes.
2. **Decide the gate.** From the batch: which numbers mean "good enough to show" (first guess: guitar song, score ≥ 0.55, chords agree ≥ 60%, more than one part or a short true loop). Songs under the gate keep today's simple play along.
3. **Better parts by code.** The biggest gap: real parts and chord lengths. Teach the draft to use `heard` + `bass` per beat to set chord lengths and to cut parts – then fewer songs need a hand pass.
4. **In the app.** Card design B replaces the play along card (`SmartPlayAlong.jsx` / `smartPlayer.js` already play this data format in the demo). Data: one small JSON per song (2–6 KB) – in Supabase next to the chords, loaded when the song page opens.
5. **Run in order of use.** Users' playlists first (most-played), then the rest of the library. Only songs with a chord page + lyric times + a preview can be done (the 8 Dec run: 784 passed the old check out of the songs that have all three).
6. **Hand pass for the top songs.** The 100–200 most-played get a fix file. A "sounds wrong" button on the card tells us which songs to fix next.
7. **Before each release:** chords + capo on the card = the song page's.

Open questions for Sheer: how many songs get a hand pass; whether a song under the gate shows nothing new or a "beta" label.

## 9. Batch test – 20 songs, fully automatic (9 Dec)

Songs = the ones in the most users' playlists (8 users; in 4–5 playlists each) that have a chord page + lyric times. No hand fixes. Listening page (local): `tools/play-along/out/batch20.html`. Sheer has not listened yet.

| Group | Rule (first guess) | Songs |
|---|---|---|
| **A · looks right** (6) | score ≥ 0.5, chords agree ≥ 57%, no speed / bar-line flag | Chandelier 0.62 · Summertime Sadness 0.58 · everything i wanted 0.52 · Boulevard of Broken Dreams 0.51 · Hotel California 0.51 · Snowman 0.50 |
| **B · unsure** (5) | between | Stay 0.45 · Ruby 0.44 · מנגינה 0.43 · לפני השינה 0.42 · Someone Like You 0.40 |
| **C · flagged wrong** (9) | chords agree < 40% | Sword from the Stone · עד מחר · בואי נעזוב · מה שלא הספקתי לומר · Piano Man · Pompeii · Rolling in the Deep · Beautiful Escape · I Love It |

Notes: all 20 ran without errors (about 20 s each). Piano Man is in 3/4 – the tool only knows 4 beats a bar. Pompeii, I Love It, Rolling in the Deep are drum/synth-heavy (low scores even if right). Group A songs still have one strum copied to parts outside the clip.
**Next:** Sheer listens to A (are they really good?) and to 2–3 of C (are they really wrong?) → that sets the gate. Then: 3/4 songs, and teaching the draft chord lengths from the heard chords.
