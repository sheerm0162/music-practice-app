# Welcome setup (scope)
Status: 📝 plan, waiting for Sheer's OK · 2026-11-25

## Problem
A new user signs up and sees only "Add your songs". After the import they know 0 chords in the app,
so they get 0 songs to play, no quiz, and wrong suggestions. The first minute feels empty.

## Goal
In about 1 minute (+ the playlist file) the user sees songs from **their** playlist they can play today.
**Success:** 3 friends finish it without help, and each opens a song in the first session.

## Rule: ask only what the app uses
| Question | Used for | Ask? |
|---|---|---|
| Name | "Hi Dana!" | No – already asked at sign-up |
| Level | Nothing today | Only as a shortcut to pre-pick chords |
| Chords I know | Songs, quiz, suggestions | ✅ Most important |
| Guitar | Guitar marks on songs | ✅ |
| Goal (days a week) | Streak | ✅ |
| Capo | Easier songs (off by default) | No – stays in Profile and on the song page |

## Screens (a progress bar on top, Back on every one)
1. **Your level** – New / I know a few chords / I play a while. Pre-picks chords: none / Em Am C G D / + A E Dm F Bm
2. **Your chords** – the common chords in a grid, the pre-picked ones lit; tap to change
   ("I know" only; Learning comes later, in Chords). Skip is OK = 0 chords.
3. **Your guitar + goal** – classical / acoustic / electric / not sure; 1–7 days a week (default 3)
4. **Your songs** – today's import page (TuneMyMusic steps)
5. **Ready!** – "You can play 12 songs now", the next chord, one button: "Start practicing" → Practice

- 0 chords: screen 5 says "Your first chord: Em", with "See how to play".
- "Not now" on every screen; everything can be changed later in Profile / Chords.
- The file comes **last**: it's the hardest step (leaving the app), so the user already has something to come back to.

## Risk: few songs with chords
A friend's real playlist: 73 of 432 songs (17%) had chords. The setup can't fix that. So screen 5:
- says the truth: "73 of your 432 songs have chords"
- if fewer than 10 songs have chords: also offers the sample songs (open question 1)

## Using the app while the scan runs (Sheer's idea)
Not needed now: the app only asks the shared chord list, with no web scan running.
It comes back when there is a server that searches for chords.

## Technical
- New page `Welcome.jsx`; shown when the account has no playlist and `setupDone` isn't set
- New synced key `setupDone` (no SQL); answers go into the existing keys (knownChords, playerLevel, guitarType, weekGoalDays)
- Existing users (Sheer) never see it. The demo doesn't change.
- Leaving in the middle (to TuneMyMusic): the answers are saved after each screen, and it continues from the same screen on that device
- Not built: server scan, email reminders, tutorial tour

## Steps
1. Screens 1–3 + saving
2. Screens 4–5 + continue from the middle
3. Test: new user / 0 chords / few songs / reload in the middle / phone 320 + 390 / dark – on a mock account
4. Sheer tests on localhost with a test account → publish

## Open questions for Sheer
1. Fewer than 10 songs with chords → offer the ~30 sample songs? (Claude: yes, with a clear "Sample songs" label)
2. Are 5 screens OK? (Claude: yes, each one is 1 tap or a few)
3. "I play a while" pre-picks 10 chords – OK? (Claude: yes, the user can change them)

Needed before real users: sign-up text OK, Supabase sign-ups + email code, Tab4u answer.
