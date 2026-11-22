// Find how to play a chord (finger positions) – decisions #25 and #28.
// Source: chords-db (open database, MIT license): https://github.com/tombatossals/chords-db
// Each shape: frets[6] (low E → high e; -1 = don't play, 0 = open), fingers[6] (1–4, 0 = none),
// baseFret (fret where the picture starts), barres (frets where one finger presses many strings).
import guitar from '@tombatossals/chords-db/lib/guitar.json'

// chords-db key names
const KEY = { C: 'C', 'C#': 'Csharp', Db: 'Csharp', D: 'D', 'D#': 'Eb', Eb: 'Eb', E: 'E', F: 'F', 'F#': 'Fsharp',
  Gb: 'Fsharp', G: 'G', 'G#': 'Ab', Ab: 'Ab', A: 'A', 'A#': 'Bb', Bb: 'Bb', B: 'B', Cb: 'B', Fb: 'E', 'E#': 'F', 'B#': 'C' }
// chords-db writes some bass notes one way only
const BASS = { Db: 'C#', 'D#': 'Eb', Gb: 'F#', 'G#': 'G#', Ab: 'G#', 'A#': 'Bb' }
// Our chord endings → chords-db names
const SUFFIX = { '': 'major', m: 'minor', min: 'minor', maj: 'major', M: 'major', sus: 'sus4', 4: 'sus4', 2: 'sus2',
  '7sus': '7sus4', '+': 'aug', '°': 'dim', 'm7-5': 'm7b5', add2: 'add9' }

// Notes from low E: E=0 … so we can place power chords.
const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 }

// Power chord (D5, E5…): root + fifth (+ octave). Always the same pattern, so we build it ourselves.
function powerChord(root) {
  const onE = (NOTE[root] - NOTE.E + 12) % 12 // fret of the root on the low E string
  const onA = (NOTE[root] - NOTE.A + 12) % 12 // … on the A string
  const shapes = []
  // D5: easiest on the open D string (x x 0 2 3 x)
  if (NOTE[root] === NOTE.D) shapes.push({ frets: [-1, -1, 0, 2, 3, -1], fingers: [0, 0, 0, 1, 2, 0], baseFret: 1, barres: [] })
  for (const [string, fret] of [[0, onE], [1, onA]].sort((a, b) => a[1] - b[1])) {
    const frets = [-1, -1, -1, -1, -1, -1]
    const fingers = [0, 0, 0, 0, 0, 0]
    if (fret === 0) {
      ;[frets[string], frets[string + 1], frets[string + 2]] = [0, 2, 2]
      ;[fingers[string + 1], fingers[string + 2]] = [1, 2]
      shapes.push({ frets, fingers, baseFret: 1, barres: [] })
    } else {
      // picture starts at the root's fret: 1 = root, 3 = two frets higher
      ;[frets[string], frets[string + 1], frets[string + 2]] = [1, 3, 3]
      ;[fingers[string], fingers[string + 1], fingers[string + 2]] = [1, 3, 4]
      shapes.push({ frets, fingers, baseFret: fret, barres: [] })
    }
  }
  return shapes
}

// "A# / Bb" (our two-name label) → try each name. Returns a list of shapes ([] = no diagram yet).
export function chordShapes(label) {
  for (const name of label.split(' / ')) {
    const shapes = findOne(name.trim())
    if (shapes.length) return shapes
  }
  return []
}

function findOne(name) {
  const m = name.match(/^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/)
  if (!m) return []
  const [, root, ending, bass] = m
  if (ending === '5' && !bass) return powerChord(root)
  const list = guitar.chords[KEY[root]]
  if (!list) return []
  const suffix = SUFFIX[ending] ?? ending
  let chord
  if (bass) {
    // Slash chord (G/B): chords-db has major "/B" and minor "m/B" versions
    const start = suffix === 'major' ? '/' : suffix === 'minor' ? 'm/' : null
    if (!start) return []
    chord = list.find((c) => c.suffix === start + bass) || list.find((c) => c.suffix === start + (BASS[bass] || bass))
  } else {
    chord = list.find((c) => c.suffix === suffix)
  }
  return chord ? chord.positions : []
}
