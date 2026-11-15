// The "brain" of the app: reads the playlist and figures out
// which songs you can play and which chord to learn next.

// 1. Read the exported Apple Music playlist (tab-separated text).
export function parsePlaylist(text) {
  const lines = text.split(/\r\n|\r|\n/).filter((line) => line.trim() !== '')
  const header = lines[0].split('\t')
  const nameCol = header.indexOf('Name')
  const artistCol = header.indexOf('Artist')

  const seen = new Set()
  const songs = []
  for (const line of lines.slice(1)) {
    const cols = line.split('\t')
    const song = { title: cols[nameCol], artist: cols[artistCol] }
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

// "G/B" is played like "G" for a beginner, so we keep only the main chord.
export function simplifyChord(chord) {
  return chord.split('/')[0]
}

// 2. Join the playlist with the chord data we have.
//    Songs without chord data get chords = null ("no chords yet").
export function buildLibrary(playlist, chordData) {
  const chordsByKey = new Map(
    chordData.songs.map((s) => [s.title + '|' + s.artist, s])
  )
  return playlist.map((song) => {
    const info = chordsByKey.get(song.title + '|' + song.artist)
    if (!info) return { ...song, chords: null }
    return {
      ...song,
      chords: [...new Set(info.chords.map(simplifyChord))],
      capo: info.capo,
      difficulty: info.difficulty,
      url: info.url,
    }
  })
}

// Link to the song's chord page: the saved Tab4u page if we have one,
// otherwise a search on Tab4u (Hebrew songs) or Ultimate Guitar (English songs).
export function chordSiteLink(song) {
  if (song.url) return { site: 'Tab4u', href: song.url }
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
