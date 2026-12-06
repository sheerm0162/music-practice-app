// (#281) Covers: Tab4u has a song with exactly this name, but by another singer (Lola Marsh's היו לילות is under
// אסתר עופרים). Same name is not enough ('עוד מעט' = 6 different songs), so we compare the LYRICS: the user's version
// from LRCLIB (free, open) against the words on the chord page. Same words → the same song → its chords.
// Nothing is saved but the chord names (the lyrics are only compared, in memory).
import { fetchPage, chordsFromTab4u, difficulty, cleanTitle, titlesMatch } from './_tab4u.js'

export const COVER_MIN = 0.6 // share of the user's lyric words that are on the chord page (tested on 171 misses: 7 right covers, 0 wrong)
const UA = { 'User-Agent': 'PlayYourList/1.0 (guitar practice app)' }

export const lyricWords = (t) => new Set(String(t || '').replace(/[֑-ׇ]/g, '').toLowerCase().replace(/\[[^\]]*\]/g, ' ').match(/[a-z']{2,}|[א-ת'"]{2,}/g) || [])
export function overlap(mine, page) { if (!mine.size || !page.size) return 0; let n = 0; for (const w of mine) if (page.has(w)) n++; return n / Math.min(mine.size, page.size) }
export const pageWords = (html) => lyricWords([...html.matchAll(/<td class="song"[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1].replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ')).join(' '))

async function getJson(url) {
  try {
    const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(8000) })
    return r.ok ? await r.json() : null
  } catch { return null }
}
export async function lyricsOf(title, artist) {
  const t = cleanTitle(title) || title, a = artist.split(/\s*(?:,|;|&| x | feat\.? )\s*/i)[0]
  const one = await getJson(`https://lrclib.net/api/get?artist_name=${encodeURIComponent(a)}&track_name=${encodeURIComponent(t)}`)
  if (one?.plainLyrics) return one.plainLyrics
  const list = await getJson(`https://lrclib.net/api/search?q=${encodeURIComponent(t + ' ' + a)}`)
  return (Array.isArray(list) ? list.find((x) => x.plainLyrics && titlesMatch(t, x.trackName)) : null)?.plainLyrics || null
}

// → a hit like readSong() (+ cover: the original artist), or null. Reads at most 3 chord pages.
export async function coverByLyrics(title, artist, nearList, trace = {}) {
  const cands = (nearList || []).filter((c, i, a) => a.findIndex((x) => x.url === c.url) === i).slice(0, 3)
  if (!cands.length) return null
  const lyr = await lyricsOf(title, artist)
  if (!lyr) { trace.coverNoLyrics = true; return null }
  const mine = lyricWords(lyr)
  let best = null
  for (const c of cands) {
    const html = await fetchPage(c.url)
    const score = overlap(mine, pageWords(html))
    const { chords, capo, marks } = chordsFromTab4u(html)
    if (chords.length >= 2 && (!best || score > best.score)) best = { score, c, chords, capo, marks }
  }
  if (!best || best.score < COVER_MIN) return null
  const link = { site: 'Tab4u', url: best.c.url, matchedArtist: best.c.artist, cover: true }
  return { chords: best.chords, capo: best.capo, marks: best.marks, difficulty: difficulty(best.chords), url: best.c.url, site: 'Tab4u', link, cover: best.c.artist }
}
