// Recommended guitar per song (v0.5, decision #39).
// Only a MARK – songs are never hidden. Marks only when the sign is strong; no mark = any guitar.

const ELECTRIC_GENRES = ['hard rock', 'metal', 'heavy metal', 'punk', 'grunge']
const CLASSICAL_GENRES = ['latin', 'bossa nova', 'flamenco', 'classical', "children's music"]

export const GUITAR_NAMES = { electric: 'electric', classical: 'classical', acoustic: 'acoustic' }

// 'C5' or 'A#5 / Bb5' = a power chord (typical for electric guitar)
const isPowerChord = (label) => /^[A-G][#b]?5$/.test(label.split(' / ')[0])

// The app's guess: { type: 'electric' | 'classical', why } or null (= any guitar).
export function guessGuitar(song) {
  // A checked mark (AI check + artist style, tools/guitar_marks.py, #49) wins; type null = checked, no mark.
  if (song.guitarMark) return song.guitarMark.type ? { type: song.guitarMark.type, why: song.guitarMark.why } : null
  const genre = (song.genre || '').toLowerCase()
  const power = (song.chords || []).filter(isPowerChord).length
  if (power >= 2) return { type: 'electric', why: 'power chords' }
  if (ELECTRIC_GENRES.includes(genre)) return { type: 'electric', why: song.genre }
  if (CLASSICAL_GENRES.includes(genre)) return { type: 'classical', why: song.genre }
  return null
}

// What to show: the user's own choice wins ('any' = no mark), otherwise the guess.
export function recommendedGuitar(song, key, overrides = {}) {
  const mine = overrides[key]
  if (mine === 'any') return null
  if (mine) return { type: mine, why: 'your choice', mine: true }
  return guessGuitar(song)
}

export const guitarMark = (type) => (type === 'electric' ? '⚡ Best on electric' : '🪕 Best on classical')
