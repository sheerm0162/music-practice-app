// Hebrew songs written in English letters (#185) – like tools/find_by_artist.py, for the online search.
// 'Im Mutar Lachlom' by 'Eyal Golan' isn't found by Tab4u's search (it has 'אם מותר לחלום' by 'אייל גולן').
// So: English artist name → Tab4u Hebrew name (learned from our library, _artist-names.js) → their Tab4u artist page
// (reached through one of their song pages) → the song whose name sounds the same. 2–4 pages per artist, cached per call.
import NAMES from './_artist-names.js'
import { fetchPage, norm, cleanTitle, plainTitle, ratio, skeleton, artistParts, readSong } from './_tab4u.js'

const HEB = /[֐-׿]/
const MAX_PAGES = 3 // 40 songs a page, sorted by views after the first – the songs people look for are on top
const unescapeHtml = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')

// 'Eyal Golan' / 'Eyal Golan & Zohar Argov' → { name: 'אייל גולן', song: <one of their Tab4u songs> } or null
export function hebrewArtist(artist) {
  const names = [artist, ...artistParts(artist)].map((a) => a.trim().toLowerCase())
  for (const a of names) if (NAMES[a]) return NAMES[a]
  return null
}

// Python's _loose_score: same name, one is the start of the other, or (English vs Hebrew letters) by sound
function looseScore(a, b) {
  a = norm(a)
  b = norm(b)
  if (!a || !b) return 0
  if (a === b) return 1
  const [short, long] = a.length <= b.length ? [a, b] : [b, a]
  if (short.length < 4) return 0 // very short names must match exactly
  if (long.startsWith(short)) return 0.9
  if (HEB.test(a) !== HEB.test(b)) {
    const sa = skeleton(a)
    const sb = skeleton(b)
    return Math.min(sa.length, sb.length) < 4 ? 0 : ratio(sa, sb)
  }
  return ratio(a, b)
}
// 'תחזרי' is not 'תחזרי תחזרי': a name that's only the start of the other must be ≥70% of its length
function sameSize(a, b) {
  const [x, y] = [norm(cleanTitle(a) || a).length, norm(cleanTitle(b) || b).length].sort((m, n) => m - n)
  return y === 0 || x / y >= 0.7
}
// English 'ch' / 'kh' is often ח, which the sound skeleton drops
function translitScore(a, b) {
  if (HEB.test(a) === HEB.test(b)) return 0
  const [latin, heb] = HEB.test(b) ? [a, b] : [b, a]
  const sh = skeleton(heb)
  if (sh.length < 4) return 0
  const variants = new Set([latin, latin.replace(/ch|kh/gi, ''), latin.replace(/ch|kh/gi, 'h')])
  return Math.max(...[...variants].map((v) => ratio(skeleton(v), sh)))
}

const PAGES = new Map() // Tab4u name → [[song, url]] (one server call)
async function artistSongs(known) {
  if (PAGES.has(known.name)) return PAGES.get(known.name)
  const songs = []
  const songPage = await fetchPage(known.song)
  const m = /href="(?:\.\.\/|\/)?(?:tabs\/)?(artists\/[^"]+)"/.exec(songPage)
  if (m) {
    const base = 'https://www.tab4u.com/tabs/' + unescapeHtml(m[1])
    for (let p = 0; p < MAX_PAGES; p++) {
      const page = await fetchPage(p === 0 ? base : `${base}?s=${p * 40}&sort=views`)
      const more = [...page.matchAll(/href="\.\.\/songs\/([^"]+)"[^>]*>\s*<span class='songNameInArtList'>(.*?)<\/span>/g)]
        .map(([, href, name]) => [unescapeHtml(name).trim(), 'https://www.tab4u.com/tabs/songs/' + unescapeHtml(href)])
      const fresh = more.filter(([, url]) => !songs.some(([, u]) => u === url))
      songs.push(...fresh)
      if (more.length < 40 || !fresh.length) break
    }
  }
  PAGES.set(known.name, songs)
  return songs
}

// One song → { site, url, matchedArtist } or null. Only for titles in English letters by an Israeli artist we know.
export async function searchArtistPage(title, artist) {
  if (HEB.test(title)) return null
  const known = hebrewArtist(artist)
  if (!known) return null
  const tries = [...new Set([title, cleanTitle(title), plainTitle(title)].filter(Boolean))]
  let best = null
  for (const [song, url] of await artistSongs(known)) {
    const score = Math.max(...tries.map((t) => Math.max(sameSize(t, song) ? looseScore(t, song) : 0, translitScore(t, song))))
    if (score >= 0.85 && (!best || score > best.score)) best = { score, url, song }
  }
  return best && { site: 'Tab4u', url: best.url, matchedArtist: known.name }
}

// Search + chord names, the same shape as findSong(). (#228) 3+ chords, or 1–2 chords written many times (a whole song).
export async function findByArtistPage(title, artist, trace = {}) {
  const link = await searchArtistPage(title, artist)
  if (!link) return null
  const hit = await readSong(link, trace)
  if (hit && hit.chords.length < 3 && hit.marks < 8) trace.partial = true
  return hit && (hit.chords.length >= 3 || hit.marks >= 8) ? hit : null
}
