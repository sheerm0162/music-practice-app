# Progress – Where We Stopped

**Last update:** 2026-11-15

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
| 10 | Support the whole playlist | ✅ Done (2026-11-16) – links: 1,000/1,217 (Tab4u 724, Ultimate Guitar 276) · chords: **998/1,217 songs** · 219 no chords found. Exact chords (#15), two-name tags A# / Bb (#16), strict artist match (#17) |

## Next steps
1. ✅ v0.1 success goal passed (2026-11-15).
2. ✅ Whole playlist supported: 998 songs with chords. Example: knowing G C D Em Am → 34 playable songs; next best chord F unlocks 36.
3. ✅ QA (2026-11-16): `data/review-links.md` – 43 links with a different site name (all look correct). 30 hand-written English songs re-read from Tab4u: 29 differed (original key vs my capo versions, missing chords) → replaced with page chords (old guess kept as `chords_by_claude`).
4. Ideas: "easy version with capo" (transpose), Chordify for the 219 without chords, chord diagrams (Tab4u finger positions).
3. Later: Chordify for the 225 songs not found? Chord diagrams (Tab4u pages include finger positions).
2. Hebrew: 10 songs added from Tab4u. "צרות טובות" artist not confirmed.

## Tech notes
- Git identity for this repo only: sheerm0162 / GitHub noreply email (global Git stays the work email).
- `gh` CLI logged in as sheerm0162.
- Run the app: `cd app && npm run dev`
- Python tools: `tools/find_links.py` (links; `--retry` = smarter 2nd pass; `--deep` = artist song-list pass), `tools/fetch_chords.py` (chord names only). Both save progress to `tools/*.work.json` and write the app's data file only at the end.

## Files in this folder
- `00-project-brief.md` – the full app idea
- `00-progress.md` – this file
- `01-decisions.md` – decisions log
- `02-problem-and-user.md` – problem statement + persona
- `03-mvp-scope.md` – v0.1 scope
- `04-screens.md` – screen sketches (7 screens)
