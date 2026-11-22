// Easy version with capo (v0.4, decisions #32–35).
// A capo on fret N raises every chord by N steps. So: move every chord DOWN N steps,
// put the capo on fret N → it sounds the same, with (hopefully) easier shapes.
import { simplifyChord } from './songs.js'

const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const STEP = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, Fb: 4, 'E#': 5, F: 5, 'F#': 6, Gb: 6, G: 7,
  'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11, Cb: 11, 'B#': 0 }
const MAX_CAPO = 7 // above fret 7 is hard to play (#32)

// Move one chord down by `steps` (C → A when steps = 3). Keeps the chord type exactly (#35): F7 → D7.
// Works with our two-name labels ("A# / Bb") and slash chords ("G/B").
export function moveChord(label, steps) {
  const name = label.split(' / ')[0]
  const m = name.match(/^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/)
  if (!m) return label
  const down = (note) => NOTES[(STEP[note] - steps + 120) % 12]
  const [, root, type, bass] = m
  return simplifyChord(down(root) + type + (bass ? '/' + down(bass) : ''))
}

// The best capo for a song, for the chords I know – or null if a capo doesn't help.
// Picks the fewest chords I don't know, then the lowest capo (#32).
// Songs whose page already uses a capo: the new capo counts from there (can also mean removing it).
export function bestCapo(song, knownChords) {
  if (!song.chords) return null
  const known = new Set(knownChords)
  const missingNow = song.chords.filter((c) => !known.has(c)).length
  if (missingNow === 0) return null // already playable – no capo needed
  const startCapo = song.capo || 0
  let best = null
  for (let capo = 0; capo <= MAX_CAPO; capo++) {
    const steps = capo - startCapo
    if (steps === 0) continue
    const chords = [...new Set(song.chords.map((c) => moveChord(c, steps)))]
    const missing = chords.filter((c) => !known.has(c))
    if (!best || missing.length < best.missing.length) {
      best = {
        capo,
        chords,
        missing,
        // "F → D": read the chord page with the easy shapes
        translate: song.chords.map((c) => ({ from: c, to: moveChord(c, steps) })),
      }
    }
  }
  // Show it only if it really helps (fewer chords to learn).
  return best && best.missing.length < missingNow ? best : null
}

// Songs I can play WITH a capo (not playable without one).
export function playableWithCapo(library, knownChords) {
  return library.filter((s) => bestCapo(s, knownChords)?.missing.length === 0)
}
