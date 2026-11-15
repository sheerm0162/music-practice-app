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
| 9 | Build the screens | 🚧 In progress – ✅ logic (`app/src/logic/songs.js`), ✅ Home, ✅ My Chords, ✅ My Playlist (filters, search, chord tags with missing in red, 🎸/⭐ marks, ▶ opens exact Tab4u page), ✅ Song page (chords, paste-your-own sheet), ✅ Practice (unlock card, New songs / Songs I know tabs), ✅ Play by Chord, ✅ My Progress (month calendar – tap days practiced; goal = days/week; 🔥 streak = weeks in a row goal reached) · ALL 7 v0.1 SCREENS BUILT · ⏭️ next: test success goal, then chord diagrams |

## Next steps
1. **Together:** test the success goal ("imported my playlist and found 5 songs I can play"), then chord diagrams ("how to play").
2. Hebrew: 10 songs added from Tab4u. "צרות טובות" artist not confirmed.

## Tech notes
- Git identity for this repo only: sheerm0162 / GitHub noreply email (global Git stays the work email).
- `gh` CLI logged in as sheerm0162.
- Run the app: `cd app && npm run dev`

## Files in this folder
- `00-project-brief.md` – the full app idea
- `00-progress.md` – this file
- `01-decisions.md` – decisions log
- `02-problem-and-user.md` – problem statement + persona
- `03-mvp-scope.md` – v0.1 scope
- `04-screens.md` – screen sketches (7 screens)
