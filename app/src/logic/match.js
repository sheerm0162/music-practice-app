// "Is this the same song?" (#53): 1. exact title + artist  2. same ISRC  3. same cleaned title + first artist.
// Never by title alone. Live / remix / acoustic… stay different songs (their chords may differ).

// Extra words that don't change the chords: "(Remastered 2009)", "[Explicit]", "- Mono", "(feat. X)"
const SAFE = /^(?:(?:the )?(?:original|official)\s+)?(?:(?:single|album|stereo|mono)\s+(?:version|mix)|explicit|clean|mono|stereo|radio edit|deluxe(?: edition)?|bonus track|(?:\d{4}\s*)?(?:digital(?:ly)?\s*)?remaster(?:ed)?(?:\s*version)?(?:\s*\d{4})?|(?:feat\.?|ft\.?|featuring|with)\s.+)$/i

const letters = (s) =>
  s.normalize('NFKD').replace(/[̀-֑ͯ-ׇ]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^\p{L}\p{N}]/gu, '')

function cleanTitle(title) {
  let t = title.trim()
  // "(Original Single Version (2007 Remaster))" → two separate brackets
  t = t.replace(/\(([^()]*)\(([^()]*)\)\s*\)/g, '($1) ($2)')
  t = t.replace(/[([]([^()[\]]*)[)\]]/g, (all, inside) => (SAFE.test(inside.trim()) ? ' ' : all))
  const dash = t.match(/^(.*\S)\s[-–]\s([^-–]+)$/)
  if (dash && SAFE.test(dash[2].trim())) t = dash[1]
  return t.trim()
}

// (#224) ' x ' = a collab ('A x B'), but not 'Lil Nas X & …'
const firstArtist = (artist) => artist.split(/\s*(?:,|;|&|\bfeat\.?\s|\bft\.?\s|\sx\s(?!&))\s*/i)[0].replace(/^the\s+/i, '')

// "Gold Digger (feat. Jamie Foxx) [Explicit]" + "Kanye West" → "n:golddigger|kanyewest"
export function cleanKey({ title, artist }) {
  const t = letters(cleanTitle(title))
  const a = letters(firstArtist(artist || ''))
  return t && a ? `n:${t}|${a}` : null
}

import { soundKey, soundKeyVariants, hasHebrew, otherArtistKeys } from './soundkey.js'

// Keys to SAVE a found song under (#155): its names + the sound key for Hebrew songs (English spellings find it)
// (Sound keys are saved by "Upload data" with a mix-up check – soundRows; the server adds them only if free.)
export function saveKeys(song) {
  return matchKeys(song)
}
export function soundKeyToSave(song) {
  return hasHebrew(song.title + song.artist) ? soundKey(song) : null
}
// Keys to LOOK UP a song: its names + (for a name in English letters) the sound key, as a last try
export function lookupKeys(song) {
  // Sound keys when at least one of the names is in English letters – also "מנגינה | Monica Sex" (#235: Hebrew title,
  // English artist used to get none). Saved sound keys exist only for Hebrew songs.
  const latin = !hasHebrew(song.title || '') || !hasHebrew(song.artist || '')
  // (#242) + the same song under the artist's other name ('Itay Levi' ↔ 'איתי לוי'), also for all-Hebrew names
  return [...new Set([...matchKeys(song), ...(latin ? soundKeyVariants(song) : []), ...otherArtistKeys(song)])].filter(Boolean)
}

// All the names we can ask about a song, best first.
export function matchKeys(song) {
  return [song.title + '|' + song.artist, song.isrc && 'isrc:' + song.isrc, cleanKey(song)].filter(Boolean)
}

// Other names of my songs: { "isrc:…" or "n:…": "title|artist" }
export function buildAliases(keys, isrcs = {}) {
  const aliases = {}
  for (const key of keys) {
    const cut = key.lastIndexOf('|')
    const song = { title: key.slice(0, cut), artist: key.slice(cut + 1), isrc: isrcs[key] }
    for (const alias of matchKeys(song).slice(1)) aliases[alias] ||= key // first one wins
  }
  return aliases
}

// The key of this song in our data (or its own key if we don't have it).
export function resolveKey(song, has, aliases = {}) {
  const [key, ...others] = matchKeys(song)
  if (has(key)) return key
  for (const a of others) if (aliases[a] && has(aliases[a])) return aliases[a]
  return key
}

// New playlist: my saved songs (marks, sheets…) that now have another name → { oldKey: newKey }
export function planRenames(savedKeys, oldSongs, newSongs) {
  const newKeys = new Set(newSongs.map((s) => s.title + '|' + s.artist))
  const old = new Map(oldSongs.map((s) => [s.title + '|' + s.artist, s]))
  const byOther = {}
  for (const s of newSongs) for (const k of matchKeys(s).slice(1)) byOther[k] ||= s.title + '|' + s.artist
  const renames = {}
  const gone = []
  for (const key of savedKeys) {
    if (newKeys.has(key)) continue
    const cut = key.lastIndexOf('|')
    const song = old.get(key) || { title: key.slice(0, cut), artist: key.slice(cut + 1) }
    const to = matchKeys(song).slice(1).map((k) => byOther[k]).find(Boolean)
    if (to) renames[key] = to
    else gone.push(key)
  }
  return { renames, gone }
}

// Move saved items to the new names. Never overwrites something already saved under the new name.
export function applyRenames(saved, renames) {
  const out = { ...saved }
  for (const [from, to] of Object.entries(renames)) {
    if (!(from in out) || to in out) continue
    out[to] = out[from]
    delete out[from]
  }
  return out
}

// Add a second playlist (#71): my songs stay first, then only the songs I don't have yet (by any of their names).
export function mergePlaylists(mine, added) {
  const have = new Set(mine.flatMap(matchKeys))
  const fresh = added.filter((s) => {
    if (matchKeys(s).some((k) => have.has(k))) return false
    matchKeys(s).forEach((k) => have.add(k))
    return true
  })
  return { songs: [...mine, ...fresh], fresh }
}

// (#246) A remix / live / sped-up version → the ORIGINAL song ('Wake Me Up (Avicii Remix)' → 'Wake Me Up'), used only
// when the version itself has no chords; the app then says "chords of the original song".
const VERSIONISH = /\b(?:remix|rmx|mix|edit|rework|bootleg|vip|version|ver\.|live|acoustic|sped up|slowed|reverb|extended|instrumental|karaoke|8d|nightcore|remaster(?:ed)?)\b|רמיקס|לייב|הופעה חיה|אקוסטי|גרסת|גרסה/i
export function originalSong({ title, artist }) {
  if (!title) return null
  let t = title.replace(/\s*[([]([^)\]]*)[)\]]/g, (m, inner) => (VERSIONISH.test(inner) ? ' ' : m))
  t = t.replace(/\s[-–]\s(.*)$/, (m, tail) => (VERSIONISH.test(tail) ? '' : m)).replace(/\s+/g, ' ').trim()
  return t && t !== title.trim() ? { title: t, artist } : null
}
export function originalKeys(song) {
  const o = originalSong(song)
  return o ? lookupKeys(o) : []
}
// (#246) Songs that usually have NO guitar version: remixes, DJ mixes, beats, sped-up / nightcore edits, or a dance /
// electronic genre (Spotify files). Shown as "no guitar version" instead of "no chords yet" – honest, not a miss.
// Only the version part counts ('(Hugel Remix)', '- Extended Mix'), so a song called 'Mix Tape' isn't one.
const NO_GUITAR_PART = /\b(?:remix|rmx|mix|rework|bootleg|vip|instrumental|sped up|slowed|bass boosted)\b|רמיקס/i
const NO_GUITAR_ANY = /\b(?:type beat|nightcore|8d audio|mashup)\b/i
const DANCE = /\b(?:edm|electro|house|techno|trance|dubstep|drum and bass|psytrance|hardstyle|big room)\b/i
export function noGuitarVersion(song) {
  const t = song.title || ''
  const parts = [...t.matchAll(/[([]([^)\]]*)[)\]]/g)].map((m) => m[1]).concat(t.split(/\s[-–]\s/).slice(1))
  return parts.some((p) => NO_GUITAR_PART.test(p)) || NO_GUITAR_ANY.test(t) || DANCE.test(song.genre || '')
}
