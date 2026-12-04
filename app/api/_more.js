// English songs Tab4u doesn't have (#174): Chordie, then Chords-and-tabs.net – the same rules as tools/find_more.py.
// Both allow programs to search (robots.txt) and their terms don't forbid it. Chord NAMES + link only, no lyrics.
// Chordie: the link is the chord sheet itself (/source-songs/…) and the chords come from that same sheet.
import { fetchPage, cleanTitle, plainTitle, titlesMatch, artistScore, artistParts, difficulty } from './_tab4u.js'
import AZ_ARTISTS from './_azchords-artists.js'
import { pausesOn, pauseSite, isBlock } from './_polite.js'

// (#238) The pause between requests (3 s, slower than Tab4u) is kept by each site's queue in _polite.js
// Chordie lists every artist; 0.8 let 'BTS' match 'Bush' (#181) → stricter here
const CHORDIE_ARTIST_MIN = 0.9
// (#228) Sheer: no "3 chords at least" rule – real 1–2 chord songs exist (Something in the Way, Eleanor Rigby).
// A whole song = its chords are written many times; a partial page (only the intro) has a few marks.
const MIN_MARKS = 8
const fullSong = (marks, chords) => chords.length >= 3 || (chords.length >= 1 && marks >= MIN_MARKS)

// Rap – often no guitar part: the 1st try skips them, the 2nd try (#238) searches them too (Chords-and-tabs has many)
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
// not a block. A real block still stops the search: the search page (asked first, every song) answers 403 then too.
async function get(url, songPage = false, trace = {}) {
  let page
  try {
    page = await fetchPage(url) // HTTP 403/429/503 → throws → the search stops and tries later
  } catch (e) {
    // (#195) 404 = the site has no such page (often a song page that was removed) – just "not found", not a block.
    if (/HTTP (400|404|410)\b/.test(e.message)) return ''
    if (songPage && /HTTP 403\b/.test(e.message)) { trace.refused = true; return '' }
    throw e
  }
  if (/Just a moment|cf-chl|Access denied|unusual traffic/i.test(page.slice(0, 20000))) throw new Error('bot check at ' + url)
  return page
}

// (#243) Stylized names the sites write plainly: 'P!nk' → Pink, 'Ke$ha' → Kesha
const STYLED = { 'p!nk': 'Pink', 'ke$ha': 'Kesha', 'jaÿ-z': 'Jay-Z' }
const plainArtist = (artist) => artist.split(/(\s*(?:,|;|&|\bfeat\.?\s)\s*)/i).map((a) => STYLED[a.trim().toLowerCase()] || a).join('')

async function chordie(title, artist, trace = {}) {
  artist = plainArtist(artist)
  const page = await get('https://www.chordie.com/search/?query=' + encodeURIComponent(cleanTitle(title)))
  const re = /class="search-result-title search-result-song-link" href="(\/source-songs\/\d+\/)"[^>]*>\s*<span id="[^"]*">([\s\S]*?)<\/span>\s*<span class="search-result-artist">([\s\S]*?)<\/span>/g
  for (const [, href, t, a] of page.matchAll(re)) {
    if (!titlesMatch(title, unescapeHtml(t))) continue
    if (artistScore(artist, unescapeHtml(a)) < CHORDIE_ARTIST_MIN) { trace.near = true; continue } // same name, other artist
    const url = 'https://www.chordie.com' + href
    if (trace.won) return null // (#238) the other site already has this exact song – don't ask for one more page
    const marks = [...(await get(url, true, trace)).matchAll(/<span class="chord">(.*?)<\/span>/g)].map((m) => m[1])
    const chords = unique(marks)
    if (!fullSong(marks.length, chords)) { if (chords.length) trace.partial = true; return null }
    const exact = artistScore(artist, unescapeHtml(a)) === 1
    if (exact) trace.won = true
    return { site: 'Chordie', url, chords, marks: marks.length, exact } // the best match only – don't guess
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
// anyArtist (#238, 2nd try): 'Eminem;Skylar Grey' may be listed under Skylar Grey – every artist, not only the first
export function sameSong(name, title, artist, album, anyArtist = false) {
  const t1 = slug(cleanTitle(title))
  const n = name.replace(/-\d+$/, '')
  for (const a of anyArtist ? artistParts(artist) : artistParts(artist).slice(0, 1)) if (n === slug(a) + '-' + t1) return true
  if (n === slug(artist.replace(/\s*&\s*/g, ' and ')) + '-' + t1) return true // (#215) 'Jack & Jack' → jack-and-jack
  const show = showFrom(album)
  if (!show) return false
  const rest = n.replace(/^(?:misc-[a-z]+-|disney-)/, '')
  if (!rest.startsWith(show + '-')) return false
  return rest.slice(show.length + 1).replace(/^(?:original-)?cast-/, '') === t1
}

async function chordsAndTabs(title, artist, album, trace = {}, anyArtist = false) {
  artist = plainArtist(artist)
  const q = cleanTitle(title)
  const page = await get('https://www.chords-and-tabs.net/songs/search/' + encodeURIComponent(q.replace(/['’`]/g, '')).replace(/%20/g, '+')) // (#215) the search finds nothing with an apostrophe
  const links = new Set([...page.matchAll(/href="(\/song\/name\/[^"]+)"/g)].map((m) => m[1]))
  for (const href of links) {
    const name = href.split('/').pop()
    if (!sameSong(name, title, artist, album, anyArtist)) {
      if (name.replace(/-\d+$/, '').endsWith('-' + slug(cleanTitle(title)))) trace.near = true // same name, other artist
      continue
    }
    const url = 'https://www.chords-and-tabs.net' + href
    if (trace.won) return null // (#238) the other site already has this exact song
    const body = [...(await get(url, true, trace)).matchAll(/<div class="song">([\s\S]*?)<\/div>/g)].map((m) => m[1]).join(' ')
    const marks = [...body.matchAll(/<(?:sup|b)>(.*?)<\/(?:sup|b)>/g)].map((m) => m[1])
    const chords = unique(marks)
    if (fullSong(marks.length, chords)) {
      const exact = sameSong(name, title, artist, album)
      if (exact) trace.won = true
      return { site: 'Chords-and-tabs', url, chords, marks: marks.length, exact }
    }
    if (chords.length) trace.partial = true
  }
  return null
}

// (#247) AZChords – a 3rd English site (new pop, Disney), only on the 2nd try. robots.txt allows artist and song
// pages (not /chords/ or /tabs/ folders). No search page: the artist comes from their sitemap (_azchords-artists.js),
// then the artist's page lists the songs. Chords are plain text lines in <pre>. Stricter "whole song" rule: some pages
// are only the chorus ('In the End' = 4 lines), so 12+ chord marks and 3+ chords.
const AZ_MIN_MARKS = 12
const letters = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^the\s+/, '').replace(/[^a-z0-9]/g, '')
const CHORD = /^[A-G][#b]?(?:m|maj|min|dim|aug|sus|add|M)?\d*(?:(?:sus|add|maj|b|#)\d+)*(?:\/[A-G][#b]?)?$/
async function azchords(title, artist, trace = {}) {
  const a = letters(artistParts(plainArtist(artist))[0])
  const page = AZ_ARTISTS[a] || AZ_ARTISTS['the' + a]
  if (!page) return null
  const list = await get(`https://www.azchords.com/${page}.html`)
  const want = letters(cleanTitle(title))
  if (!want) return null
  const href = [...list.matchAll(/href="(\/[^"]+?\/([a-z0-9]+?)\d*-(?:tabs|chords)-\d+\.html)"/g)].find((m) => m[2] === want)?.[1]
  if (!href) return null
  const url = 'https://www.azchords.com' + href
  const body = (await get(url, true, trace)).match(/<pre[^>]*>[\s\S]*?<\/pre>/g) || []
  const marks = []
  for (const line of body.join('\n').replace(/<[^>]+>/g, '').split('\n')) {
    const words = line.trim().split(/\s+/).filter(Boolean)
    if (words.length && words.every((w) => CHORD.test(w))) marks.push(...words) // a line of chords only
  }
  const chords = unique(marks)
  if (marks.length < AZ_MIN_MARKS || chords.length < 3) { if (chords.length) trace.partial = true; return null }
  return { site: 'AZChords', url, chords, marks: marks.length, exact: true }
}

// One English song → { chords, capo, difficulty, url, site, link } or null.
// (#238) Both sites are asked AT THE SAME TIME (each keeps its own pace), and the better answer wins: the right artist
// first, then the page with more chord marks (a whole song, not only the intro) – before, the first answer won.
// deep = the 2nd try, right after a miss: rap too, the title without "feat. / - Remastered / (Live)" and every artist.
export async function findMore(title, artist, album = '', { deep = false, trace = {} } = {}) {
  if (/[֐-׿]/.test(title + artist)) return null
  const rap = RAP.has(artistParts(artist)[0].trim().toLowerCase())
  if (rap && !deep) { trace.rap = true; return null }
  const clean = title.replace(EXTRA, '').trim() || title
  // 2nd try: a shorter title only if it's different (the same search pages come from memory anyway)
  const titles = deep ? [...new Set([clean, plainTitle(title)].filter(Boolean))] : [clean]
  let block = null
  // (#245) a slow site = skip it for this song (the song is searched again later); a block = stop
  // (#257) one pause per site (when the database has the pause table): a blocked site is paused, the other sites go on
  const safe = (p, site) => p.catch((e) => {
    if (e.slow) (trace.skipped ||= new Set()).add(site)
    else if (pausesOn() && (e.paused || isBlock(e))) { if (!e.paused) pauseSite(site, e); (trace.paused ||= new Set()).add(site) }
    else block ||= e
    return null
  })
  const hits = []
  trace.won = false
  for (const t of titles) {
    hits.push(...await Promise.all([safe(chordie(t, artist, trace), 'Chordie'), safe(chordsAndTabs(t, artist, album, trace, deep), 'Chords-and-tabs')]))
    if (hits.some(Boolean)) break
  }
  if (deep && !hits.some(Boolean)) hits.push(await safe(azchords(clean, artist, trace), 'AZChords')) // (#247)
  const best = hits.filter(Boolean).sort((a, b) => b.exact - a.exact || b.marks - a.marks)[0]
  if (block && !best) throw block // a real block and nothing found → stop, try later
  if (block) trace.block = String(block.message || block) // found it anyway – the search stops after this song
  if (!best) return null
  return { chords: best.chords, capo: 0, difficulty: difficulty(best.chords), url: best.url, site: best.site, link: { site: best.site, url: best.url } }
}
