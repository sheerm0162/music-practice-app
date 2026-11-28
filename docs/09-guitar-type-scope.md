# v0.5 – Recommended guitar per song (scope)
Status: ✅ built + online · 2026-11-22 (Sheer chose option 1: small and accurate)

## Problem
Some songs sound right only on one kind of guitar (a distorted rock riff on a classical guitar sounds thin).
The user picked "My guitar" in My Profile, but the app doesn't use it yet.

## Goal
On every song, show **a small mark** when the song is clearly best on one guitar type.
**Never hide a song** (Sheer's call) – any song can be played on any guitar; the mark is only information.

## What the data can tell us (measured 2026-11-22)
- No chord site says which guitar a song needs → the app can only **guess**.
- Genre: we have it for every song, but it's broad ("Rock" = 357 songs, many play fine on acoustic).
- Power chords (C5, G5…): 30 songs → a strong sign of **electric**.
→ So: mark only when the sign is **strong**. Most songs get **no mark = any guitar**. A wrong mark is worse than no mark.

## Rules (first version)
| Mark | When |
|---|---|
| ⚡ **Best on electric** | 2+ power chords, or genre Hard Rock / Metal / Punk / Grunge |
| 🪕 **Best on classical** | genre Latin / Bossa Nova / Flamenco / Classical / Children's Music |
| (no mark) = **any guitar** | everything else, incl. acoustic – acoustic plays almost everything |

## Where it shows
- **Song page:** "⚡ Best on electric" + a short why ("power chords"). If it doesn't match **My guitar**: "You can still play it – it'll sound a bit different."
- **Song lists:** small ⚡ / 🪕 chip only when it's **not** my guitar (less noise).
- **User can change it** on the song page (Electric / Classical / Any) – the user knows better than the guess. Saved in the account.
- No guitar picked in My Profile → marks show, no "not your guitar" text.

## Not now
- A filter "only songs for my guitar" (maybe later, if Sheer wants it).
- AI / audio analysis to detect the guitar from the recording.

## Success goal
Sheer opens 10 songs with a mark → agrees with at least 8.

## Result
- 30 songs ⚡ electric (all from power chords – no Metal/Punk genres in the playlist), 7 🪕 classical (genre). Everything else = any guitar.
- Lists: mark only when it's not my guitar. Song page: mark + why + "Change" (Electric / Classical / Any), saved in the account (`guitarOverrides`).

## Next version (Sheer's request)
- Find more info / a better source to mark more songs (e.g. AI, artist info, a music database) – check later.
