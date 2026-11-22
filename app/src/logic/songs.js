// The "brain" of the app: reads the playlist and figures out
// which songs you can play and which chord to learn next.

// 1. Read the exported Apple Music playlist (tab-separated text).
export function parsePlaylist(text) {
  const lines = text.split(/\r\n|\r|\n/).filter((line) => line.trim() !== '')
  const header = lines[0].split('\t')
  const nameCol = header.indexOf('Name')
  const artistCol = header.indexOf('Artist')
  const genreCol = header.indexOf('Genre') // used for the recommended guitar (v0.5)

  const seen = new Set()
  const songs = []
  for (const line of lines.slice(1)) {
    const cols = line.split('\t')
    const song = { title: cols[nameCol], artist: cols[artistCol], genre: genreCol >= 0 ? cols[genreCol] || '' : '' }
    const key = song.title + '|' + song.artist
    if (!seen.has(key)) {
      seen.add(key) // skip duplicates
      songs.push(song)
    }
  }
  return songs
}

// A unique id for a song (used to save "I know it" / "Wishlist").
export function songKey(song) {
  return song.title + '|' + song.artist
}

// Same note, two names (sharp / flat). E# = F etc. are just the natural note.
const SHARP_FLAT = { 'C#': 'Db', 'D#': 'Eb', 'F#': 'Gb', 'G#': 'Ab', 'A#': 'Bb' }
const FLAT_SHARP = Object.fromEntries(Object.entries(SHARP_FLAT).map(([s, f]) => [f, s]))
const ODD = { 'E#': 'F', 'B#': 'C', Fb: 'E', Cb: 'B' }

// Chords are used EXACTLY as written (decision #15): C9 is not C – it's a chord to learn.
// The only change: chords that are the SAME chord with two names get one label with both
// (decision #16): "Bbm" and "A#m" -> "A#m / Bbm". A bass note is written as a flat ("G/F#" -> "G/Gb").
export function simplifyChord(chord) {
  const m = chord.trim().match(/^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/)
  if (!m) return chord.trim()
  let [, root, type, bass] = m
  const toSharp = (n) => FLAT_SHARP[n] || n
  const toFlat = (n) => SHARP_FLAT[n] || n
  root = ODD[root] || root
  bass = bass ? ODD[bass] || bass : null
  const sharpName = toSharp(root) + type + (bass ? '/' + toSharp(bass) : '')
  const flatName = toFlat(root) + type + (bass ? '/' + toFlat(bass) : '')
  // Only one name exists (C, Am7, D/A…) -> show it once. Otherwise show both: "A#m / Bbm".
  return sharpName === flatName ? sharpName : `${sharpName} / ${flatName}`
}

// 2. Join the playlist with the chord data and the chord-page links we have.
//    Songs without chord data get chords = null ("no chords yet").
//    links = { "title|artist": { site, url } } from tools/find_links.py
export function buildLibrary(playlist, chordData, links = {}) {
  const chordsByKey = new Map(
    chordData.songs.map((s) => [s.title + '|' + s.artist, s])
  )
  return playlist.map((song) => {
    const key = song.title + '|' + song.artist
    const info = chordsByKey.get(key)
    const link = links[key] || {}
    const url = info?.url || link.url || null
    const base = {
      ...song,
      url,
      site: info?.site || (info?.url ? 'Tab4u' : link.site || null),
      // 🎤 chords come from another version of the song (found by song name only – please check)
      cover: !!(link.cover && link.url === url) ? link.matchedArtist : null,
      fixed: !!info?.fixed, // the user fixed this link by hand
    }
    if (!info) return { ...base, chords: null }
    return {
      ...base,
      chords: [...new Set(info.chords.map(simplifyChord))],
      capo: info.capo,
      difficulty: info.difficulty,
    }
  })
}

// Link to the song's chord page: the exact page if we found one (Tab4u or Ultimate Guitar),
// otherwise a search on Tab4u (Hebrew songs) or Ultimate Guitar (English songs).
export function chordSiteLink(song) {
  if (song.url) return { site: song.site || 'Tab4u', href: song.url }
  const query = encodeURIComponent(song.title + ' ' + song.artist)
  if (/[֐-׿]/.test(song.title)) {
    return { site: 'Tab4u', href: 'https://www.tab4u.com/resultsSimple?tab=songs&q=' + encodeURIComponent(song.title) }
  }
  return { site: 'Ultimate Guitar', href: 'https://www.ultimate-guitar.com/search.php?search_type=title&value=' + query }
}

// Chords in the song that I don't know yet.
export function missingChords(song, knownChords) {
  if (!song.chords) return null
  const known = new Set(knownChords)
  return song.chords.filter((c) => !known.has(c))
}

// 3. Songs I can play right now (I know all their chords).
export function playableSongs(library, knownChords) {
  return library.filter((s) => s.chords && missingChords(s, knownChords).length === 0)
}

// 4. Next chord to learn: for each chord I don't know, count how many
//    songs I could play if I learned ONLY that chord.
export function nextChordsToLearn(library, knownChords) {
  const unlocks = new Map()
  for (const song of library) {
    const missing = missingChords(song, knownChords)
    if (missing && missing.length === 1) {
      const chord = missing[0]
      if (!unlocks.has(chord)) unlocks.set(chord, [])
      unlocks.get(chord).push(song)
    }
  }
  return [...unlocks.entries()]
    .map(([chord, songs]) => ({ chord, songs }))
    .sort((a, b) => b.songs.length - a.songs.length)
}

// 5. Songs that use a specific chord. Songs with fewer missing chords come first.
export function songsWithChord(library, chord, knownChords) {
  return library
    .filter((s) => s.chords && s.chords.includes(chord))
    .sort((a, b) => missingChords(a, knownChords).length - missingChords(b, knownChords).length)
}
