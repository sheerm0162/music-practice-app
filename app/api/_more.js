// English songs Tab4u doesn't have (#174): Chordie, then Chords-and-tabs.net – the same rules as tools/find_more.py.
// Both allow programs to search (robots.txt) and their terms don't forbid it. Chord NAMES + link only, no lyrics.
// Chordie: the link is the chord sheet itself (/source-songs/…) and the chords come from that same sheet.
import { fetchPage, sleep, cleanTitle, titlesMatch, artistScore, artistParts, difficulty } from './_tab4u.js'

const PAUSE_MS = 3000 // slower than Tab4u – new sites for us
// Chordie lists every artist; 0.8 let 'BTS' match 'Bush' (#181) → stricter here
const CHORDIE_ARTIST_MIN = 0.9
const MIN_CHORDS = 3 // fewer = a partial page; don't count the song as playable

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
const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

async function get(url) {
  await sleep(PAUSE_MS)
  let page
  try {
    page = await fetchPage(url) // HTTP 403/429/503 → throws → the search stops and tries later
  } catch (e) {
    // (#195) 404 = the site has no such page (often a song page that was removed) – just "not found", not a block.
    // Before, a 404 stopped the whole search, and the next call hit the same song again → stuck for good.
    if (/HTTP (400|404|410)\b/.test(e.message)) return ''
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
    const chords = unique([...(await get(url)).matchAll(/<span class="chord">(.*?)<\/span>/g)].map((m) => m[1]))
    return chords.length >= MIN_CHORDS ? { site: 'Chordie', url, chords } : null // the best match only – don't guess
  }
  return null
}

async function chordsAndTabs(title, artist) {
  const q = cleanTitle(title)
  const page = await get('https://www.chords-and-tabs.net/songs/search/' + encodeURIComponent(q).replace(/%20/g, '+'))
  const a1 = slug(artistParts(artist)[0]); const t1 = slug(q)
  for (const href of new Set([...page.matchAll(/href="(\/song\/name\/[^"]+)"/g)].map((m) => m[1]))) {
    const name = href.split('/').pop()
    if (!name.startsWith(a1 + '-') || name.slice(a1.length + 1).replace(/-\d+$/, '') !== t1) continue
    const url = 'https://www.chords-and-tabs.net' + href
    const body = [...(await get(url)).matchAll(/<div class="song">([\s\S]*?)<\/div>/g)].map((m) => m[1]).join(' ')
    const chords = unique([...body.matchAll(/<(?:sup|b)>(.*?)<\/(?:sup|b)>/g)].map((m) => m[1]))
    if (chords.length >= MIN_CHORDS) return { site: 'Chords-and-tabs', url, chords }
  }
  return null
}

// One English song → { chords, capo, difficulty, url, site, link } or null
export async function findMore(title, artist) {
  if (/[֐-׿]/.test(title + artist) || RAP.has(artistParts(artist)[0].trim().toLowerCase())) return null
  const clean = title.replace(EXTRA, '').trim() || title
  const hit = (await chordie(clean, artist)) || (await chordsAndTabs(clean, artist))
  if (!hit) return null
  return { chords: hit.chords, capo: 0, difficulty: difficulty(hit.chords), url: hit.url, site: hit.site, link: { site: hit.site, url: hit.url } }
}
