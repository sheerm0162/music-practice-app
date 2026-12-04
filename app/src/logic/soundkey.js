import ARTIST_EN, { SAME_SOUND } from './artist-en.js'

// "Sound key" (#155): the same key for a Hebrew name and its English spelling.
// "מלכת הדור – עומר אדם" and "Malkat Hador – Omer Adam" → "s:mlktdr|mrdm"
// Only consonant sounds are kept (vowels, ה/א/ע/ו/י/ח, h/w/y are dropped; כ/ק/c → k, ב/b → v, צ/ס/ש/sh/tz/z → s …).
// Saved only for HEBREW songs, so two English songs can never be mixed up by it.

const HEB = { א: '', ב: 'v', ג: 'g', ד: 'd', ה: '', ו: '', ז: 'z', ח: '', ט: 't', י: '', כ: 'k', ך: 'k', ל: 'l', מ: 'm', ם: 'm', נ: 'n', ן: 'n', ס: 's', ע: '', פ: 'p', ף: 'f', צ: 's', ץ: 's', ק: 'k', ר: 'r', ש: 's', ת: 't' }
// opts (lookup only, #235): ch = what Latin "ch" stands for ('k' = כ, '' = ח as in "Chen"); dropV = a word's first
// Latin "v" is the Hebrew ו ("Ve'ani", "Vered"), which the Hebrew side drops
export function skeleton(name, opts = {}) {
  let s = name.toLowerCase()
  // Before the Hebrew letters become sounds: only a real English "v" / "ch" may change (not ב → v)
  if (opts.dropV) s = s.replace(/(^|[^a-z])v(?=[a-z])/g, '$1')
  if (opts.ch !== undefined) s = s.split('ch').join(opts.ch)
  s = [...s].map((ch) => (ch in HEB ? HEB[ch] : ch)).join('')
  for (const [a, b] of [['ph', 'p'], ['ch', 'k'], ['kh', 'k'], ['ck', 'k'], ['sh', 's'], ['tz', 's'], ['ts', 's'], ['z', 's'], ['b', 'v'], ['c', 'k'], ['q', 'k'], ['f', 'p'], ['j', 'g'], ['x', '']]) s = s.split(a).join(b)
  s = s.replace(/[^a-z]/g, '').replace(/[aeiouyhw]/g, '')
  return s.replace(/(.)\1+/g, '$1')
}

export const hasHebrew = (s) => /[֐-׿]/.test(s)

// Brackets, "- Remastered", "feat." don't count; only the first artist
const plainTitle = (t) => t.replace(/\(.*?\)|\[.*?\]/g, ' ').replace(/\s[-–]\s.*$/, '')
const firstArtist = (a) => (a || '').split(/\s*(?:,|;|&|\bfeat\.?\s|\bft\.?\s|\sx\s|\sו(?=\S))\s*/i)[0]

// The song without its version words: "כנפיים - Live", "גם זה יעבור (גרסה מלאה)" → the same song
const VERSION = /\b(?:live|acoustic|remix|remaster(?:ed)?|version)\b|(?<![\u0590-\u05FF])(?:לייב|הופעה חיה|אקוסטי|גרסה מלאה|גרסת)(?![\u0590-\u05FF])/gi
const baseTitle = (t) => plainTitle(t).replace(VERSION, '').replace(/[^\p{L}]/gu, '')

// Rows to save under sound keys: { key: "title|artist", content } → { "s:…": content }.
// A sound key that fits 2 DIFFERENT songs (e.g. סיבובים / שבועיים) is not used at all.
export function soundRows(entries) {
  const out = {}
  const titles = {}
  for (const [key, content] of entries) {
    const cut = key.lastIndexOf('|')
    if (cut < 0 || !content?.chords || /^(n|isrc|s):/.test(key) || !hasHebrew(key)) continue
    const song = { title: key.slice(0, cut), artist: key.slice(cut + 1) }
    const sk = soundKey(song)
    if (!sk) continue
    ;(titles[sk] ||= new Set()).add(baseTitle(song.title))
    // Prefer the plain song over "Live" / "acoustic" versions
    const plain = baseTitle(song.title) === plainTitle(song.title).replace(/[^\p{L}]/gu, '')
    if (!out[sk] || (plain && !out[sk]._plain)) out[sk] = plain ? { ...content, _plain: true } : content
  }
  for (const sk of Object.keys(out)) {
    if (titles[sk].size > 1) delete out[sk]
    else if (out[sk]._plain) { const { _plain, ...c } = out[sk]; out[sk] = c } // eslint-disable-line no-unused-vars
  }
  return out
}

export function soundKey({ title, artist }, opts = {}) {
  const t = skeleton(plainTitle(title || ''), opts)
  const a = skeleton(firstArtist(artist), opts)
  // Too short = too easy to mix up (e.g. "Hello" → "l")
  if (t.length >= 3 && a.length >= 2 && t.length + a.length >= 6) return `s:${t}|${a}`
  // (#240) Short Hebrew titles (2 sounds: רוז, לופ, תהום) with a long artist name (4+ sounds, 'Omer Adam' = mrdm):
  // the artist makes the key safe enough. 1 sound (אבא = 'v') stays out – too many songs sound like that.
  // Not with numbers ('בן 30' ≠ 'בן 32' – digits aren't sounds), and not from the extra spellings (ch = ח / first v = ו):
  // they cut 'מלאך' (mlk) down to 'ml' = 'אומללה' – the wrong-match test found these.
  const plain = opts.ch === undefined && !opts.dropV
  return plain && t.length === 2 && a.length >= 4 && !/\d/.test(title || '') ? `s:${t}|${a}` : null
}

// (#235) Lookup only: the ways people write a Hebrew name in English letters ("ch" = כ or ח, "ve" = ו)
export function soundKeyVariants(song) {
  const out = new Set([soundKey(song)])
  for (const ch of ['k', '']) for (const dropV of [false, true]) out.add(soundKey(song, { ch, dropV }))
  return [...out].filter(Boolean)
}

// (#242) The artist's other name: 'Itay Levi' ↔ 'איתי לוי', 'Kaveret' ↔ 'כוורת' (Wikidata + MusicBrainz, checked by hand).
// The sound key can't bridge these (it reads לוי as 'l' but Levi as 'lv'). Lookup only: the same song under the
// artist's other name. Safety: the title or the artist must have 4+ sounds – short keys mixed up songs in the test
// ('שיר' + פאר טסי = 's:srt|prs' = 'שחרחורת' + עפרה חזה).
const latinName = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').replace(/^the /, '').trim()
const EN_TO_HE = new Map()
for (const [he, names] of Object.entries(ARTIST_EN)) for (const n of names) EN_TO_HE.set(latinName(n), he)
export function otherArtistNames(artist) {
  const a = firstArtist(artist).trim()
  if (hasHebrew(a)) return ARTIST_EN[a] || []
  const he = EN_TO_HE.get(latinName(a))
  return he ? [he] : []
}
export function otherArtistKeys(song) {
  const out = new Set()
  // (#249) all in Hebrew, and the artist's English name sounds the same → the song's own sound key finds
  // 'אם תרצי | Hanan Ben Ari' for 'אם תרצי | חנן בן ארי'
  const same = hasHebrew(song.title || '') && SAME_SOUND.has(firstArtist(song.artist || '').trim())
  for (const artist of [...(same ? [song.artist] : []), ...otherArtistNames(song.artist)]) {
    const other = { title: song.title, artist }
    for (const k of hasHebrew(song.title || '') ? [soundKey(other)] : soundKeyVariants(other)) {
      if (!k) continue
      const [t, a] = k.slice(2).split('|')
      if (t.length >= 4 || a.length >= 4) out.add(k)
    }
  }
  return [...out]
}
