// Tab4u search + chord NAMES (no lyrics) – the same rules as tools/find_links.py + tools/fetch_chords.py,
// in JavaScript so the online server can run it (#137). Files starting with "_" are not their own API address.

// (#238) Every request goes through the site's polite queue (_polite.js) – no sleeps here any more
import { politeFetch, sleep } from './_polite.js'
import NAMES from './_artist-names.js'
export { sleep }
export const fetchPage = politeFetch
const unescapeHtml = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')

// ---------- Names ----------
export function cleanTitle(title) {
  let t = title.replace(/\(.*?\)|\[.*?\]/g, ' ')
  t = t.replace(/הופעה חיה|בהופעה חיה|לייב/g, ' ')
  t = t.replace(/[()[\]]/g, ' ')
  t = t.replace(/\s-\s.*$/, '')
  t = t.replace(/\s(?:feat\.?|ft\.?)\s.*$/i, ' ') // (#244) 'Rise ft. Jack & Jack' (no brackets) – the 1st try searched it whole and missed
  return t.replace(/\s+/g, ' ').trim()
}
// JS \b doesn't know Hebrew letters → the Hebrew junk words use their own "not inside a word" check
const JUNK = /(?:\b(?:feat\.?|ft\.?|with)\s.*$)|\b(?:remaster(?:ed)?|\d{4}\s*remaster(?:ed)?|live|remix|radio edit|version|acoustic|single|mono|stereo|mix(?:ed)?|edit|deluxe|bonus track)\b|(?<![\u0590-\u05FF\w])(?:הופעה חיה|בהופעה|לייב|רמיקס|גרסה אקוסטית|גרסת)(?![\u0590-\u05FF\w])/gi
function stripEnds(s, chars) {
  let a = 0
  let b = s.length
  while (a < b && chars.includes(s[a])) a++
  while (b > a && chars.includes(s[b - 1])) b--
  return s.slice(a, b)
}
export function plainTitle(title) {
  const parts = title.split(/[()[\]]|\s-\s/)
  const keep = parts.map((p) => stripEnds(p.replace(JUNK, '').trim(), ' ,/&'))
  return keep.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()
}
const titleVersions = (t) => [...new Set([cleanTitle(t), plainTitle(t)].filter(Boolean))]
export function norm(text) {
  // (#209) é → e before cleaning ('Beyoncé' = 'Beyonce'); Hebrew points are cleaned anyway
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9֐-׿]/g, '')
}
function hebrewSound(text) {
  let t = norm(text)
  for (const [a, b] of [['ס', 'ש'], ['ע', 'א'], ['ק', 'כ'], ['ט', 'ת'], ['ך', 'כ'], ['ם', 'מ'], ['ן', 'נ'], ['ף', 'פ'], ['ץ', 'צ']]) t = t.split(a).join(b)
  return t ? t[0] + t.slice(1).replace(/[ויא]/g, '') : t
}
export function titlesMatch(a, b) {
  for (const x of titleVersions(a)) {
    for (const y of titleVersions(b)) {
      const x2 = norm(x)
      const y2 = norm(y)
      if (x2 && (x2 === y2 || x2 === 'ה' + y2 || 'ה' + x2 === y2)) return true
      const hx = hebrewSound(x)
      if (/[֐-׿]/.test(x2) && hx.length >= 4 && hx === hebrewSound(y)) return true
    }
  }
  return false
}

export { skeleton } from '../src/logic/soundkey.js'
import { skeleton } from '../src/logic/soundkey.js'

// Python's difflib.SequenceMatcher(None, a, b).ratio() (no "junk" rule – fine for short names)
export function ratio(a, b) {
  if (!a.length && !b.length) return 1
  function matches(a0, a1, b0, b1) {
    let best = [a0, b0, 0]
    let run = new Map()
    for (let i = a0; i < a1; i++) {
      const next = new Map()
      for (let j = b0; j < b1; j++) {
        if (a[i] !== b[j]) continue
        const k = (run.get(j - 1) || 0) + 1
        next.set(j, k)
        if (k > best[2]) best = [i - k + 1, j - k + 1, k]
      }
      run = next
    }
    const [i, j, k] = best
    if (!k) return 0
    return k + matches(a0, i, b0, j) + matches(i + k, a1, j + k, b1)
  }
  return (2 * matches(0, a.length, 0, b.length)) / (a.length + b.length)
}

const FILLER = new Set(['the', 'of', 'and', 'a', 'של'])
function wordsMatch(a, b) {
  const words = (n) => n.toLowerCase().split(/[\s-]+/).filter((w) => !FILLER.has(w) && skeleton(w)).map(skeleton)
  const [short, long] = [words(a), words(b)].sort((x, y) => x.length - y.length)
  const close = (x, y) => x === y || (x.length >= 3 && ratio(x, y) >= 0.8)
  if (short.length < 2) return false
  const unused = [...long]
  for (const w of short) {
    const i = unused.findIndex((l) => close(w, l))
    if (i < 0) return false
    unused.splice(i, 1)
  }
  return true
}
export const ARTIST_MIN = 0.8
export function artistParts(artist) {
  const a = artist.replace(/[()]/g, ',')
  // (#234) ';' too: Spotify files (TuneMyMusic / Exportify) write 'Eminem;Skylar Grey' – the search used the whole string
  const parts = a.split(/\s*(?:&|,|;|\band\b|feat\.|\bx\b)\s*|\sו(?=\S)/).map((p) => (p || '').trim()).filter(Boolean)
  return parts.length ? parts : [a]
}
let soundIndex = null
function nameBySound(a) {
  if (!soundIndex) { soundIndex = new Map(); for (const [k, v] of Object.entries(NAMES)) { const sk = skeleton(k); if (sk.length >= 5 && !soundIndex.has(sk)) soundIndex.set(sk, v.name) } }
  const sk = skeleton(a)
  return sk.length >= 5 ? soundIndex.get(sk) : undefined
}
export function artistScore(mine, site) {
  let best = 0
  // (#281) the artist's other name from our list ('Ravid Plotnik' = נצ'י נצ' on Tab4u) counts as the same artist
  // – also when my name is written in the other alphabet ('רביד פלוטניק' finds the 'ravid plotnik' entry by its sound key)
  const alias = [...artistParts(mine), mine].map((a) => NAMES[a.toLowerCase().trim()]?.name || nameBySound(a)).filter(Boolean)
  for (const a of [...artistParts(mine), mine, ...alias]) {
    for (const b of [...artistParts(site), site]) {
      if ((norm(a) && norm(a) === norm(b)) || wordsMatch(a, b)) return 1
      // (#181) very short names in the same alphabet must match exactly: 'BTS' and 'Bush' both become 'vs'
      const heb = (x) => /[\u0590-\u05FF]/.test(x)
      // (#182) same alphabet: the spelling must also be close (>= 0.6), or 'Claude' = 'Khaled' (both 'kld')
      const ok = heb(a) !== heb(b) || (Math.min(skeleton(a).length, skeleton(b).length) >= 3 && ratio(norm(a), norm(b)) >= 0.6)
      if (ok) best = Math.max(best, ratio(skeleton(a), skeleton(b)))
    }
  }
  return best
}

// ---------- Tab4u ----------
export function namesFromUrl(url) {
  let slug = url.slice(url.lastIndexOf('/') + 1)
  try { slug = decodeURIComponent(slug) } catch { /* keep as is */ }
  const m = /^\d+_(.+?)_-_(.+)\.html$/.exec(unescapeHtml(slug))
  return m ? [m[1].replace(/_/g, ' ').trim(), m[2].replace(/_/g, ' ').trim()] : null
}
export async function tab4uResults(query) {
  const page = await fetchPage('https://www.tab4u.com/resultsSimple?tab=songs&q=' + encodeURIComponent(query))
  const out = []
  const seen = new Set()
  for (const [, href] of page.matchAll(/href="(tabs\/songs\/[^"]+)"/g)) {
    const url = 'https://www.tab4u.com/' + unescapeHtml(href)
    if (seen.has(url)) continue
    seen.add(url)
    const names = namesFromUrl(url)
    if (names) out.push({ song: names[1], artist: names[0], url })
  }
  return out
}
// Other names to search with (#185), like tools/find_links.py hebrew_alternatives + search_variants:
// 'Hakina (הקנאה)' → 'הקנאה' · 'Tel Aviv תל אביב' → 'תל אביב' · "I Want You (She's So Heavy)" → the bracket words kept
export function otherQueries(title) {
  const base = cleanTitle(title)
  const out = [...title.matchAll(/[([]([^)\]]*[֐-׿][^)\]]*)[)\]]/g)].map((m) => m[1].trim())
  const heb = (base.match(/[֐-׿][֐-׿'"׳״\- ]*/g) || []).join(' ').trim()
  if (heb && /[a-zA-Z]/.test(base)) out.push(heb)
  out.push(plainTitle(title))
  return [...new Set(out)].filter((q) => q && q !== base)
}
// (#213) Loose names, like tools/find_links.py search_loose: the ARTIST must match (>= 0.8) and the song name only
// almost: 'תסלחי' = 'תסלחי לי', 'שיר מספר שמונה' = 'שיר מספר 8'. No extra Tab4u calls – the same search results,
// used only when no exact name matched in any of them.
const NUMBER_WORDS = { 'אחת': '1', 'אחד': '1', 'שתיים': '2', 'שניים': '2', 'שלוש': '3', 'ארבע': '4', 'חמש': '5', 'שש': '6',
  'שבע': '7', 'שמונה': '8', 'תשע': '9', 'עשר': '10', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6',
  seven: '7', eight: '8', nine: '9', ten: '10' }
const withDigits = (t) => t.split(/\s+/).map((w) => NUMBER_WORDS[w.toLowerCase()] || w).join(' ')
function looseOne(a, b) {
  a = norm(a)
  b = norm(b)
  if (!a || !b) return 0
  if (a === b) return 1
  const digits = (x) => (x.match(/\d+/g) || []).join(',')
  if (digits(a) !== digits(b)) return 0 // 'חברות שלך' is not 'חברות שלך 2'
  const [short, long] = a.length <= b.length ? [a, b] : [b, a]
  const heb = (x) => /[֐-׿]/.test(x)
  if (short.length < (heb(a) !== heb(b) ? 4 : 5)) return 0 // short names must match exactly ('Mine' ≠ 'Mean', 'פאפי' ≠ 'פאפית')
  if (short.length / long.length < 0.7) return 0 // 'אהבה' is not 'אהבה בתלתלים' (a name much longer = another song)
  if (long.startsWith(short)) return 0.9
  if (heb(a) !== heb(b)) {
    const sa = skeleton(a)
    const sb = skeleton(b)
    return Math.min(sa.length, sb.length) < 4 ? 0 : ratio(sa, sb)
  }
  return Math.max(ratio(a, b), hebrewSound(a).length >= 4 && hebrewSound(a) === hebrewSound(b) ? 0.95 : 0)
}
// Only the main name: '(Taylor's Version)' or '- קיסריה אנפלאגד' made different songs look alike
export function looseTitleScore(a, b) {
  const x = cleanTitle(a) || a
  const y = cleanTitle(b) || b
  return Math.max(looseOne(x, y), looseOne(withDigits(x), withDigits(y)))
}
export const LOOSE_MIN = 0.8

// trace (#238): why a song wasn't found – near = a song with this name, but by another artist
export async function searchTab4u(title, artist, trace = {}) {
  const queries = [cleanTitle(title), ...otherQueries(title)]
  let loose = null // (#213) the best almost-same name by the same artist, if nothing matches exactly
  for (const q of queries) {
    let best = null
    for (const r of await tab4uResults(q)) {
      const score = artistScore(artist, r.artist)
      if (score < ARTIST_MIN) { if (titlesMatch(title, r.song)) { trace.near = true; (trace.nearList ||= []).push({ url: r.url, artist: r.artist, song: r.song }) } continue } // same name, other artist (#281: kept for the cover check)
      if (!titlesMatch(title, r.song) && !titlesMatch(q, r.song)) {
        const ls = Math.max(looseTitleScore(title, r.song), looseTitleScore(q, r.song))
        if (ls >= LOOSE_MIN && (!loose || ls > loose.ls)) loose = { ls, url: r.url, matchedArtist: r.artist, matchedTitle: r.song }
        continue
      }
      if (!best || score > best.score) best = { score, url: r.url, matchedArtist: r.artist }
    }
    if (best) return { site: 'Tab4u', url: best.url, matchedArtist: best.matchedArtist }
  }
  return loose ? { site: 'Tab4u', url: loose.url, matchedArtist: loose.matchedArtist, matchedTitle: loose.matchedTitle, loose: true } : null
}

// ---------- Chord names ----------
const OPEN = new Set(['C', 'D', 'E', 'G', 'A', 'Am', 'Em', 'Dm', 'A7', 'B7', 'C7', 'D7', 'E7', 'G7', 'Am7', 'Em7', 'Dm7', 'Cmaj7', 'Fmaj7', 'Gmaj7', 'Cadd9', 'Dsus2', 'Dsus4', 'Asus2', 'Asus4', 'Esus4', 'Gsus4', 'E5', 'A5', 'D5'])
const CHORD_RE = /^[A-G][#b]?(?:m|maj|min|dim|aug|sus|add|M|\+|°)*\d*(?:(?:sus|add|maj|b|#|\+|-)?\d+)*\+?(?:\/[A-G][#b]?)?$/
export function chordsFromTab4u(page) {
  const out = []
  let marks = 0 // (#228) how many times chords are written – a whole song has many
  for (const [, c] of page.matchAll(/class="c_C">(.*?)<\/span>/g)) {
    const name = unescapeHtml(c).trim()
    if (CHORD_RE.test(name)) marks++
    if (CHORD_RE.test(name) && !out.includes(name)) out.push(name)
  }
  // (#281) also in words: 'Capo on the second fret' (Wonderwall was read as no capo)
  const WORD = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7 }
  const capo = /קאפו\s*(?:על\s*)?(\d+)|[Cc]apo\s*(\d+)|[Cc]apo(?:\s|&nbsp;)+(?:on(?:\s|&nbsp;)+)?(?:the(?:\s|&nbsp;)+)?(first|second|third|fourth|fifth|sixth|seventh)\b/.exec(page)
  return { chords: out, capo: capo ? Number(capo[1] || capo[2]) || WORD[capo[3]?.toLowerCase()] || 0 : 0, marks }
}
export function difficulty(chords) {
  const simple = new Set(chords)
  const barre = [...simple].filter((c) => !OPEN.has(c))
  if (!barre.length && simple.size <= 5) return 'easy'
  if (simple.size > 8 || barre.length >= 3) return 'hard'
  return 'medium'
}

// One song: search → read its chord page. null = not found.
export async function findSong(title, artist, trace = {}) {
  const link = await searchTab4u(title, artist, trace)
  return link ? readSong(link, trace) : null
}
// A Tab4u song link → its chord names (also used by the artist-page search, #185)
export async function readSong(link, trace = {}) {
  const { chords, capo, marks } = chordsFromTab4u(await fetchPage(link.url))
  if (!chords.length) trace.partial = true
  return chords.length ? { chords, capo, marks, difficulty: difficulty(chords), url: link.url, site: 'Tab4u', link } : null
}
