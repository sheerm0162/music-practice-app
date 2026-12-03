// English songs Tab4u doesn't have (#174): Chordie, then Chords-and-tabs.net – the same rules as tools/find_more.py.
// Both allow programs to search (robots.txt) and their terms don't forbid it. Chord NAMES + link only, no lyrics.
// Chordie: the link is the chord sheet itself (/source-songs/…) and the chords come from that same sheet.
import { fetchPage, sleep, cleanTitle, titlesMatch, artistScore, artistParts, difficulty } from './_tab4u.js'

const PAUSE_MS = 3000 // slower than Tab4u – new sites for us
// Chordie lists every artist; 0.8 let 'BTS' match 'Bush' (#181) → stricter here
const CHORDIE_ARTIST_MIN = 0.9
// (#228) Sheer: no "3 chords at least" rule – real 1–2 chord songs exist (Something in the Way, Eleanor Rigby).
// A whole song = its chords are written many times; a partial page (only the intro) has a few marks.
const MIN_MARKS = 8
const fullSong = (marks, chords) => chords.length >= 3 || (chords.length >= 1 && marks >= MIN_MARKS)

// Rap – songs without a guitar part, not worth a request
const RAP = new Set(['drake', 'kanye west', 'ye', 'eminem', 'travis scott', 'kendrick lamar', 'juice wrld', 'j. cole', 'tyler, the creator',
  'future', '21 savage', 'lil baby', 'lil uzi vert', 'playboi carti', 'xxxtentacion', 'lil wayne', 'nicki minaj', 'metro boomin',
  'don toliver', 'pop smoke', 'a$ap rocky', 'young thug', 'gunna', 'cardi b', 'jack harlow', 'polo g', 'roddy ricch', 'dababy', 'nav',
  'offset', 'quavo', 'migos', 'ken carson', 'yeat', 'central cee', 'lil tecca', 'trippie redd', '50 cent', 'snoop dogg', 'dr. dre',
  'jay-z', 'tory lanez', 'lil durk', 'youngboy never broke again', 'kodak black', 'rod wave', 'chief keef', 'lil peep', 'denzel curry',
  'sleepy hallow', 'fivio foreign', 'lil nas x', 'kid cudi', 'mac miller', 'a boogie wit da hoodie', 'nle choppa', 'tyga', 'big sean',
  'pusha t', 'rick ross', 'meek mill', 'baby keem'])
// 'Innocent (Taylor's Version)', 'The Chain - 2004 Remaster', 'Slow Dancing (Piano Ver.)'
const EXTRA = /\s*\((?:taylor['’]s version|from the vault|[^)]*\bver(?:sion|\.)|[^)]*remaster(?:ed)?)\)|\s+-\s+(?:\d{4}\s+)?(?:remaster(?:ed)?|single version|radio edit|[^-]*\bver(?:sion|\.)).*$/gi

const unescapeHtml = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;|&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
const unique = (list) => [...new Set(list.map((c) => unescapeHtml(c).trim()).filter((c) => /^[A-G]/.test(c)))]
// (#209) accents → plain letters first: 'Beyoncé' was 'beyonc', so beyonce-halo never matched
// (#215) apostrophes dropped: "Don't" → dont, as the sites write it (taylor-swift-dont-blame-me)
const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’`]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

// songPage (#237): a 403 on ONE song page (Chordie /source-songs/2047150/ always answers 403) = that song isn't there –
// not a block. Before, it stopped the whole search, and the next call started with the same song → stuck for good.
// A real block still stops it: the search page (asked first, every song) answers 403 then too.
async function get(url, songPage = false) {
  await sleep(PAUSE_MS)
  let page
  try {
    page = await fetchPage(url) // HTTP 403/429/503 → throws → the search stops and tries later
  } catch (e) {
    // (#195) 404 = the site has no such page (often a song page that was removed) – just "not found", not a block.
    // Before, a 404 stopped the whole search, and the next call hit the same song again → stuck for good.
    if (/HTTP (400|404|410)\b/.test(e.message)) return ''
    if (songPage && /HTTP 403\b/.test(e.message)) return ''
    throw e
  }
  if (/Just a moment|cf-chl|Access denied|unusual traffic/i.test(page.slice(0, 20000))) throw new Error('bot check at ' + url)
  return page
}

async function chordie(title, artist) {
  const page = await get('https://www.chordie.com/search/?query=' + encodeURIComponent(cleanTitle(title)))
  const re = /class="search-result-title search-result-song-link" href="(\/source-songs\/\d+\/)"[^>]*>\s*<span id="[^"]*">([\s\S]*?)<\/span>\s*<span class="search-result-artist">([\s\S]*?)<\/span>/g
  for (const [, href, t, a] of page.matchAll(re)) {
    if (!titlesMatch(title, unescapeHtml(t)) || artistScore(artist, unescapeHtml(a)) < CHORDIE_ARTIST_MIN) continue
    const url = 'https://www.chordie.com' + href
    const marks = [...(await get(url, true)).matchAll(/<span class="chord">(.*?)<\/span>/g)].map((m) => m[1])
    const chords = unique(marks)
    return fullSong(marks.length, chords) ? { site: 'Chordie', url, chords } : null // the best match only – don't guess
  }
  return null
}

// (#210) Musicals / Disney: the site lists the song under the SHOW ("wicked-defying-gravity", "misc-cartoons-frozen-…",
// "the-greatest-showman-cast-rewrite-the-stars"), Apple names the singer. The show comes from Apple's album name –
// only for soundtrack / cast albums: "Wicked (Original 2003 Broadway Cast Recording)" → "wicked".
const SHOW_ALBUM = /soundtrack|cast recording|motion picture|broadway|musical|original cast|television event|walt disney/i
export function showFrom(album) {
  if (!album || !SHOW_ALBUM.test(album)) return ''
  const show = album.split(/\s*[([]|:\s/)[0].replace(/\s*[-–]\s*(?:EP|single)$/i, '').trim()
  return slug(show).length >= 3 ? slug(show) : ''
}
// The song part of a site name: "<artist>-<title>" or (#210) "[misc-xxx-|disney-]<show>[-cast|-original-cast]-<title>"
export function sameSong(name, title, artist, album) {
  const t1 = slug(cleanTitle(title)); const a1 = slug(artistParts(artist)[0])
  const n = name.replace(/-\d+$/, '')
  if (n === a1 + '-' + t1) return true
  if (n === slug(artist.replace(/\s*&\s*/g, ' and ')) + '-' + t1) return true // (#215) 'Jack & Jack' → jack-and-jack
  const show = showFrom(album)
  if (!show) return false
  const rest = n.replace(/^(?:misc-[a-z]+-|disney-)/, '')
  if (!rest.startsWith(show + '-')) return false
  return rest.slice(show.length + 1).replace(/^(?:original-)?cast-/, '') === t1
}

async function chordsAndTabs(title, artist, album) {
  const q = cleanTitle(title)
  const page = await get('https://www.chords-and-tabs.net/songs/search/' + encodeURIComponent(q.replace(/['’`]/g, '')).replace(/%20/g, '+')) // (#215) the search finds nothing with an apostrophe
  for (const href of new Set([...page.matchAll(/href="(\/song\/name\/[^"]+)"/g)].map((m) => m[1]))) {
    const name = href.split('/').pop()
    if (!sameSong(name, title, artist, album)) continue
    const url = 'https://www.chords-and-tabs.net' + href
    const body = [...(await get(url, true)).matchAll(/<div class="song">([\s\S]*?)<\/div>/g)].map((m) => m[1]).join(' ')
    const marks = [...body.matchAll(/<(?:sup|b)>(.*?)<\/(?:sup|b)>/g)].map((m) => m[1])
    const chords = unique(marks)
    if (fullSong(marks.length, chords)) return { site: 'Chords-and-tabs', url, chords }
  }
  return null
}

// One English song → { chords, capo, difficulty, url, site, link } or null
export async function findMore(title, artist, album = '') {
  if (/[֐-׿]/.test(title + artist) || RAP.has(artistParts(artist)[0].trim().toLowerCase())) return null
  const clean = title.replace(EXTRA, '').trim() || title
  const hit = (await chordie(clean, artist)) || (await chordsAndTabs(clean, artist, album))
  if (!hit) return null
  return { chords: hit.chords, capo: 0, difficulty: difficulty(hit.chords), url: hit.url, site: hit.site, link: { site: hit.site, url: hit.url } }
}
