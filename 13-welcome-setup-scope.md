# Welcome setup (scope)
Status: ✅ built on localhost (#106, #111), waiting for Sheer's test · 2026-11-26

## Problem
A new user signs up and sees only "Add your songs". After the import they know 0 chords in the app,
so they get 0 songs to play, no quiz, and wrong suggestions. The first minute feels empty.

## Goal
In about 1 minute (+ the playlist file) the user sees songs from **their** playlist they can play today.
**Success:** 3 friends finish it without help, and each opens a song in the first session.

## Rule: ask only what the app uses
| Question | Used for | Ask? |
|---|---|---|
| Name / nickname | "Hi Dana!" | ✅ First, must answer (replaces the sign-up field, see question 1) |
| Level | Nothing today | Only as a shortcut to pre-pick chords |
| Chords I know | Songs, quiz, suggestions | ✅ Most important |
| Guitar | Guitar marks on songs | ✅ |
| Goal (days a week) | Streak | ✅ |
| Capo | Easier songs (off by default) | No – stays in Profile and on the song page |

## The whole flow
Intro page (preview video / screens of the app) → sign up (email + code) → **setup** → app

## Screens (a progress bar on top, Back on every one)
| # | Screen | Not now? |
|---|---|---|
| 1 | **Name or nickname** | No – must |
| 2 | **Your playlist** – import; the chord check starts **in the background** right away | No – must |
| 3 | **Your level** – New / I know a few chords / I play a while; pre-picks chords: none / Em Am C G D / + A E Dm F Bm | Yes |
| 4 | **Your chords** – grid, pre-picked ones lit, tap to change; a **"None yet"** button clears all | Yes |
| 5 | **Guitar + goal** – classical / acoustic / electric / not sure; 1–7 days (default 3) | Yes |
| 6 | **Syncing your playlist…** about 5 seconds, with the songs found so far counting up | – |
| 7 | **Ready!** "You can play 12 songs now" (0 chords: "Your first chord: Em") → Start practicing | – |

- Playlist is a must, but the user leaves the app to get the file: answers are saved, and they come back to the same screen.
- Bad file / no internet: says what to do, stays on screen 2.

## Percent sign in the app
- A small "Checking songs 64%" sign in the app, only **while a check is really running**; the app works meanwhile and songs appear when found.
- Today the check asks only our shared list (should take seconds; not measured), so the sign will usually be gone by screen 7.
- The text "this can take a few minutes" is shown only when it's true: after a server search exists (blocked by the Tab4u answer).

## Risk: few songs with chords
A friend's real playlist: 73 of 432 songs (17%) had chords. The setup can't fix that. So screen 7:
- says the truth: "73 of your 432 songs have chords"
- if fewer than 10 songs have chords: also offers the sample songs (open question 1)

## Technical
- New page `Welcome.jsx`; shown when the account has no playlist and `setupDone` isn't set
- New synced key `setupDone` (no SQL); answers go into the existing keys (knownChords, playerLevel, guitarType, weekGoalDays)
- Existing users (Sheer) never see it. The demo doesn't change.
- lookupSongs runs in parts of 500 names → the real percent comes from there
- Leaving in the middle (to TuneMyMusic): the answers are saved after each screen, and it continues from the same screen on that device
- Not built: server scan, email reminders, tutorial tour

## Steps
1. Screens 1–2 + background check + percent
2. Screens 3–5 + saving
3. Screens 6–7
4. Test: new user / None yet / few songs / bad file / offline / reload in the middle / 320 + 390 / dark – on a mock account
5. Sheer tests on localhost with a test account → publish

## Open questions for Sheer
1. Name: move from the sign-up page to screen 1? (Claude: yes – don't ask twice)
2. "A few minutes" + percent only when really running? (Claude: yes – a fake wait loses trust)
3. Fewer than 10 songs with chords → offer ~30 sample songs? (Claude: yes, labeled "Sample songs")

Needed before real users: sign-up text OK, Supabase sign-ups + email code, Tab4u answer, intro page.
