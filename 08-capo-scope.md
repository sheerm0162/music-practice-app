# Scope – v0.4: Easy Version with Capo

**Status:** ✅ DONE (2026-11-22) – online, tested by Sheer · **Date:** 2026-11-22 · Roadmap: Phase 2, item 9

## Problem
Many songs use chords I don't know yet (F, Bb, Eb…), so the app says "can't play".
But with a **capo** (a clip on the neck), the same song can be played with **easier chord shapes** I already know – and it sounds the same.
Example: **F – Bb – C** = **D – G – A with capo on fret 3**.

## How it works (simply)
A capo on fret N raises every chord by N steps. So we move every chord of the song **down** N steps, put the capo on fret N, and it sounds exactly like the original.
The app tries every capo position (1–7) and picks the one where I know the most chords.

## Checked against your songs (1,128 songs with chords)
| Chords I know | Can play now | + with capo | Total |
|---|---|---|---|
| G C D Em Am (5) | 30 | **+52** | 82 |
| C G D A E Am Em Dm F (9) | 111 | **+152** | 263 |
| the 9 + B7 E7 A7 D7 G7 (14) | 128 | **+171** | 299 |

→ **About 2.3× more songs I can play**, without learning a single new chord.

## In v0.4
1. **Song page – "Easier with capo" box** (only when it helps):
   - "Capo on fret 3 → play: D · G · A" (chord tags, tap = diagram)
   - **Chord translation** for reading the Tab4u sheet: `F → D · Bb → G · C → A`
   - Also when it's not fully playable but **fewer chords are missing** ("with capo 2: 1 new chord instead of 3")
2. **Lists** (My Playlist, Practice): songs I can play **with capo** count as playable, marked **"Capo 3"** next to the song.
3. **Home**: "can play: 111 + 152 with capo".
4. **My Playlist filter**: "With capo".
5. Songs whose Tab4u page **already uses a capo** (122 songs): the new capo counts from there (can also mean *removing* the capo).

## Not in v0.4 (later)
- Showing the whole sheet transposed (we only have chord names, not the sheet – Tab4u has its own transpose buttons)
- "Next chord to learn" counting capo options
- Capo above fret 7 (hard to play, sounds thin)
- Changing the key to fit my voice (singing)

## Success goal
✅ **PASSED** (2026-11-22)

v0.4 works when: **"I open a song I couldn't play, see 'Capo on fret N → play these chords', and play it with chords I already know."**

## Decisions (to approve → then added to `01-decisions.md`)
| # | Decision | Why |
|---|---|---|
| 32 | Capo **1–7 only**; pick the position with the **fewest missing chords**, then the **lowest capo** | Above 7 is hard to play; lower capo = closer to the original sound |
| 33 | Songs playable with capo **count as playable** in lists and Home (marked "Capo N") | That's the whole value – more songs I can play now. Kept separate in the numbers so it's clear |
| 34 | Show a **chord translation** (F → D) next to the ▶ Tab4u link | The Tab4u sheet shows the original chords; the translation lets me read it with the easy shapes |
| 35 | Exact chord types stay (#15): F**7** → D**7**, never → D | Same rule as before – the app must not say "you can play it" when you can't |

## Build steps (after OK)
1. Logic: move a chord N steps (C# / Db, slash chords) + find the best capo for a song
2. Song page box + chord translation
3. Lists, Home numbers, "Capo N" tag, filter
4. Test with real songs → publish

## Added during the build (Sheer's feedback)
- **"I play with a capo" switch, OFF by default** (My Chords, synced to the account) – #36. Off: lists/Home ignore capo; song page shows a small "Easier with a capo → Turn on capo" hint.
- First-time setup question ("Do you play with a capo?") → later, in the Phase 4 welcome setup.
- 👤 **My Profile** page (How I play: capo, level, guitar; Account; About) – #37
