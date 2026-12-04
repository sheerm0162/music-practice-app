import { stageOf } from './songbook.js'
import { resolveKey } from './match.js'

// The "brain" of the app: reads the playlist and figures out
// which songs you can play and which chord to learn next.

// 1. Read a playlist file: TuneMyMusic .csv (Apple Music / Spotify, #52) or Apple Music .txt (tab-separated).
export function parsePlaylist(text) {
  const clean = text.replace(/^﻿/, '')
  const first = clean.split(/\r|\n/, 1)[0]
  const isCsv = !first.includes('\t') // the Apple file has tabs in its first line
  // (#253) ';' between the columns (files saved by Excel / Numbers in Israel and Europe): more ';' than ',' in the first line
  const plain = first.replace(/"[^"]*"/g, '')
  const sep = (plain.match(/;/g) || []).length > (plain.match(/,/g) || []).length ? ';' : ','
  const rows = isCsv
    ? parseCsv(clean, sep)
    : clean.split(/\r\n|\r|\n/).filter((line) => line.trim() !== '').map((line) => line.split('\t'))
  const header = (rows[0] || []).map((h) => h.trim())
  // (#225) case doesn't matter + Exportify's columns ('Track Name', 'Artist Name(s)') – another way out of Spotify
  const col = (...names) => header.findIndex((h) => names.includes(h.toLowerCase()))
  // (#253) other export tools name the columns 'Title' / 'Song' / 'Track' and 'Artists' – tried only when the usual names are missing
  const or = (a, b) => (a >= 0 ? a : b)
  const nameCol = or(col('name', 'track name'), col('title', 'song', 'track', 'track title', 'song name', 'song title'))
  const artistCol = or(col('artist', 'artist name', 'artist name(s)'), col('artists', 'artist(s)', 'artist names', 'performer'))
  const genreCol = col('genre') // used for the recommended guitar (v0.5) – not in the CSV
  const isrcCol = col('isrc') // code of the recording – kept for matching songs (#53)
  const albumCol = col('album', 'album name') // (#210) musicals: the show's name is in the album (Apple file)
  if (nameCol < 0 || artistCol < 0) throw new Error('not a playlist file')

  const seen = new Set()
  const songs = []
  for (const cols of rows.slice(1)) {
    if (!cols[nameCol]) continue
    const song = { title: cols[nameCol], artist: cols[artistCol] || '', genre: cols[genreCol] || '' }
    if (cols[isrcCol]) song.isrc = cols[isrcCol]
    if (albumCol >= 0 && cols[albumCol]) song.album = cols[albumCol]
    const key = songKey(song)
    if (!seen.has(key)) {
      seen.add(key) // skip duplicates
      songs.push(song)
    }
  }
  return songs
}

// (#253) A playlist file's bytes → text. Apple Music on a Mac exports "Unicode Text" = UTF-16 (2 bytes a letter);
// read as UTF-8 it was garbage → "This isn't a playlist file". The byte-order mark (or a zero in every 2nd byte) tells.
export function decodePlaylistFile(buffer) {
  const b = new Uint8Array(buffer)
  let enc = 'utf-8'
  if (b[0] === 0xff && b[1] === 0xfe) enc = 'utf-16le'
  else if (b[0] === 0xfe && b[1] === 0xff) enc = 'utf-16be'
  else if (b.length > 3 && b[1] === 0 && b[3] === 0) enc = 'utf-16le'
  else if (b.length > 3 && b[0] === 0 && b[2] === 0) enc = 'utf-16be'
  return new TextDecoder(enc).decode(b)
}
// The picked file → its text (used by the setup and by Home / Profile "Update my playlist")
export function readPlaylistFile(file) {
  return new Promise((ok, fail) => {
    const reader = new FileReader()
    reader.onload = () => { try { ok(decodePlaylistFile(reader.result)) } catch (e) { fail(e) } }
    reader.onerror = () => fail(reader.error)
    reader.readAsArrayBuffer(file)
  })
}

// Songs -> CSV text that parsePlaylist can read again (used after adding a second playlist, #71).
export function toCsv(songs) {
  const cell = (v) => '"' + (v || '').replace(/"/g, '""') + '"'
  return ['Track name,Artist name,Genre,ISRC,Album', ...songs.map((s) => [s.title, s.artist, s.genre, s.isrc, s.album].map(cell).join(','))].join('\n')
}

// CSV -> rows. Handles names in quotes: "Hello, Goodbye" and "Say ""Hi""".
function parseCsv(text, sep = ',') {
  const rows = []
  let row = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c !== '"') cell += c
      else if (text[i + 1] === '"') { cell += '"'; i++ }
      else quoted = false
    } else if (c === '"') quoted = true
    else if (c === sep) { row.push(cell); cell = '' }
    else if (c === '\n' || c === '\r') {
      if (cell !== '' || row.length) rows.push([...row, cell])
      row = []
      cell = ''
    } else cell += c
  }
  if (cell !== '' || row.length) rows.push([...row, cell])
  return rows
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

// "Easy chords" (#133): the basic chord – only the root + major/minor. E7/G# → E, D9/F# → D, Fm6 → Fm, Bbm7 → A#m / Bbm.
// (Decision #15 still holds by default – this is an opt-in switch.)
export function basicChord(chord) {
  const m = chord.split(' / ')[0].match(/^([A-G][#b]?)([^/]*)/)
  if (!m) return chord
  const minor = /^m(?!aj)/.test(m[2]) || /^dim/.test(m[2])
  return simplifyChord(m[1] + (minor ? 'm' : ''))
}
export function easyLibrary(library) {
  return library.map((s) => (s.chords ? { ...s, chords: [...new Set(s.chords.map(basicChord))], fullChords: s.chords } : s))
}

// 2. Join the playlist with the chord data and the chord-page links we have.
//    Songs without chord data get chords = null ("no chords yet").
//    links = { "title|artist": { site, url } } from tools/find_links.py
//    aliases = other names of the same song (ISRC / cleaned name, match.js)
export function buildLibrary(playlist, chordData, links = {}, aliases = {}) {
  const chordsByKey = new Map(
    chordData.songs.map((s) => [s.title + '|' + s.artist, s])
  )
  return playlist.map((song) => {
    const key = resolveKey(song, (k) => chordsByKey.has(k) || k in links, aliases)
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
      original: !!info.fromOriginal, // (#246) a remix / live version showing the original song's chords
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

// Already learning or learned → never suggested as a new song (#95).
export function isStarted(marks, song) {
  return ['known', 'learning'].includes(stageOf(marks[songKey(song)]))
}

// 4. Next chord to learn: for each chord I don't know, count how many
//    NEW songs I could play if I learned ONLY that chord.
//    learning = chords I'm already learning, not suggested again (#104).
//    My wishlist counts more: +10 for a wishlist song it unlocks, +2 for one that also needs other chords.
export function nextChordsToLearn(library, knownChords, marks = {}, learning = []) {
  const unlocks = new Map()
  const wishUses = new Map() // chord → wishlist songs that need it and more chords
  for (const song of library) {
    if (isStarted(marks, song)) continue
    const missing = missingChords(song, knownChords)
    if (!missing || missing.length === 0) continue
    const wish = stageOf(marks[songKey(song)]) === 'wish'
    if (missing.length === 1) {
      const u = unlocks.get(missing[0]) || { chord: missing[0], songs: [], wish: 0 }
      u.songs.push(song)
      if (wish) u.wish++
      unlocks.set(missing[0], u)
    } else if (wish) for (const c of missing) wishUses.set(c, (wishUses.get(c) || 0) + 1)
  }
  // × how easy the chord is (#135): a hard chord (like F) wins only when it unlocks ~3× more than an easy one
  const score = (u) => (u.songs.length + 10 * u.wish + 2 * (wishUses.get(u.chord) || 0)) * LEVEL_WEIGHT[chordLevel(u.chord)]
  const list = [...unlocks.values()].filter((u) => !learning.includes(u.chord)).sort((a, b) => score(b) - score(a))
  // Too few chords to unlock a song with one more → the most useful easy chord (#111)
  if (knownChords.length >= EASY_UNTIL) return list.length ? list : firstChords(library, knownChords, marks, learning, unlocks)
  // Beginners (under 5 chords): easy chords first (#112) – a song it unlocks still comes first
  const easy = list.filter((u) => EASY_CHORDS.includes(u.chord))
  return easy.length && knownChords.length >= 2 ? easy : firstChords(library, knownChords, marks, learning, unlocks)
}

// For beginners (#111): the easy chords that bring me closest to the most songs.
// A song with few missing chords counts more. No easy chord left → any chord.
const EASY_UNTIL = 5
const EASY_CHORDS = ['Em', 'Am', 'C', 'G', 'D', 'E', 'A', 'Dm']

// How hard a chord is (#135, Sheer: "F is more difficult – A or E first").
// easy = open chords · medium = open chords with a stretch / 4 fingers · hard = everything else (mostly barre chords)
const MEDIUM_CHORDS = ['E7', 'A7', 'D7', 'G7', 'C7', 'B7', 'Em7', 'Am7', 'Dm7', 'Cmaj7', 'Fmaj7', 'Dsus2', 'Dsus4', 'Asus2', 'Asus4', 'Esus4', 'Cadd9', 'G/B', 'C/G', 'D/F#', 'Am/G', 'Em/D', 'A/E', 'D/A']
const LEVEL_WEIGHT = { easy: 1, medium: 0.6, hard: 0.35 }
export function chordLevel(chord) {
  const name = chord.split(' / ')[0]
  if (EASY_CHORDS.includes(name)) return 'easy'
  if (MEDIUM_CHORDS.includes(name)) return 'medium'
  return 'hard'
}
function firstChords(library, knownChords, marks, learning, unlocks) {
  const uses = new Map()
  for (const song of library) {
    if (isStarted(marks, song)) continue
    const missing = missingChords(song, knownChords) || []
    for (const c of missing) {
      const u = uses.get(c) || { chord: c, songs: unlocks.get(c)?.songs || [], wish: unlocks.get(c)?.wish || 0, uses: 0, score: 0 }
      u.uses++
      u.score += 1 / missing.length ** 2
      uses.set(c, u)
    }
  }
  const all = [...uses.values()].filter((u) => !learning.includes(u.chord)).sort((a, b) => b.score - a.score || (a.chord < b.chord ? -1 : 1))
  const easy = all.filter((u) => EASY_CHORDS.includes(u.chord))
  return easy.length > 0 ? easy : all
}

// "Unlocks 3 new songs" / "In 12 of your songs"
export function unlockText(u, withLevel = false) {
  const n = u.songs.length
  const level = withLevel ? `${chordLevel(u.chord) === 'hard' ? 'harder' : chordLevel(u.chord)} chord · ` : ''
  if (n === 0) return `${level}In ${u.uses} of your songs`
  return `${level}Unlocks ${n} new ${n === 1 ? 'song' : 'songs'}${u.wish > 0 ? ` · ${u.wish} wishlist` : ''}`
}

// 5. Songs that use a specific chord. Songs with fewer missing chords come first.
export function songsWithChord(library, chord, knownChords) {
  return library
    .filter((s) => s.chords && s.chords.includes(chord))
    .sort((a, b) => missingChords(a, knownChords).length - missingChords(b, knownChords).length)
}
