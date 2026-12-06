# S12 – Hebrew interface: plan and options (6 Dec)

**7 Dec – Sheer: leave it for later.**

Why: the first friends are Israeli and half the library is Hebrew, but every screen is English.

## How big it is
- ~650 English texts in 48 screens/components + texts made in the logic files (today's steps, tips, pop-ups).
- The layout must flip right-to-left: menus, arrows, Back buttons, progress bars, cards. App.css has ~1,230 lines (37 left/right rules);
  the left/right rules in it must become start/end ("logical" CSS) so one stylesheet works both ways.
- What stays left-to-right inside Hebrew screens: chord names (G, Am, F#m), chord diagrams, strum arrows and counts,
  BPM numbers, English song names (already handled for song names, #260).

## How it would work (free – no new services)
- A small dictionary file per language (English / Hebrew) and t('text key') in the screens. No library needed
  (react-i18next would add ~40 KB for things we don't need).
- Language: Hebrew by default when the phone is in Hebrew, a switch in Profile, saved and synced like other settings.
- I write the Hebrew; Sheer checks the wording (she is the native speaker and knows the users).

## Options
| Option | What | Work | Good for |
|---|---|---|---|
| A. First impression | Setup + sign-up + the bottom menu + Home | ~1 session | Quick win for new friends |
| B. Main screens | A + Playlist, Song page, Play along, Practice, Today's practice, pop-ups | ~2 sessions | Covers what people use daily |
| C. Whole app | B + quizzes, Rhythm trainers, Profile, Chords, errors, case study stays English | ~3–4 sessions | Fully Hebrew |

Recommendation: **C in two steps** – step 1 = B with the language switch and the right-to-left base (most of the value),
step 2 = the rest. Each step is published and tested on a phone before the next.

## Risks
- Hebrew texts are longer/shorter → buttons and cards can break → check every screen on a phone (screenshots).
- Mixed directions (Hebrew sentence with "Am" inside) → keep chords in their own left-to-right pieces.
- Two languages to keep updated → every new text goes into both dictionaries (a check can warn when one is missing).

## Sheer decides
1. Option (A / B / C, or C in two steps)?
2. Default: Hebrew for Hebrew phones, or always ask on the first screen?
3. Tone: friendly "את/ה" style (like the English), or neutral?
