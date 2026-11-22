# v0.6 – "Not a guitar song" (scope)
Status: ⏸️ parked – last item on the to-do list (Sheer: not now, "no chords found" is fine for now) · 2026-11-22

## Problem
72 songs have no chords. Some will never have chords (rap / dance / electronic tracks), some are guitar songs
that just aren't on any chord site. Today they're all mixed together as "no chords yet" – so the list and the
Home number look worse than the truth, and I can't tell which songs are worth adding chords to by hand.

## Goal
Split the 72 into:
- 🎧 **Not a guitar song** – no need to look for chords
- 🎸 **Guitar song, no chords yet** – a real to-do (add chords by hand / search later)

## What the data can tell us (measured 2026-11-22)
- **Genre alone is NOT enough:** 144 rap/dance songs DO have a chord page (e.g. Ravid Plotnik).
- **Genre + no chord page** = a good sign → **32 songs**.
- 17 songs Sheer already marked "pretty sure playable" (`data/guitar-check.json`) → never suggested. None of them overlap with the 32.
- 23 others: no sign → stay "no chords yet".

## How it works
1. **The app suggests** (gray, a question, not a fact): "🎧 Probably not a guitar song" – only for genre (rap / hip-hop / dance / electronic / house) + no chord page.
2. **The user decides** on the song page: **🎧 Not a guitar song** / **🎸 It's a guitar song**. The user's choice always wins. Saved in the account.
3. Sheer's 17 "playable" songs count as **🎸 guitar song** from the start.
4. **Never deleted or hidden from My Playlist** (like #36, #39). They just move to their own group:
   - Home: "X no chords yet · Y not guitar songs" instead of one number
   - My Playlist: new filter **🎧 Not guitar**; the **🚫 No chords** filter shows only guitar songs = the real to-do
   - Practice / Play by Chord: not affected (these songs have no chords anyway)

## Not now
- Automatic decision without the user (always a suggestion).
- Learning from many users' marks (Phase 4 – when there are other users).

## Success goal
After Sheer goes over the suggestions: the "No chords" list holds only songs Sheer would really like chords for.

## Open questions for Sheer
1. Show the suggestion as a question ("Probably not a guitar song?") until you confirm – or count it right away?
2. Should "Not a guitar song" also be a quick button in the song list, or only on the song page?
