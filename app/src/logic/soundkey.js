// "Sound key" (#155): the same key for a Hebrew name and its English spelling.
// "מלכת הדור – עומר אדם" and "Malkat Hador – Omer Adam" → "s:mlktdr|mrdm"
// Only consonant sounds are kept (vowels, ה/א/ע/ו/י/ח, h/w/y are dropped; כ/ק/c → k, ב/b → v, צ/ס/ש/sh/tz/z → s …).
// Saved only for HEBREW songs, so two English songs can never be mixed up by it.

const HEB = { א: '', ב: 'v', ג: 'g', ד: 'd', ה: '', ו: '', ז: 'z', ח: '', ט: 't', י: '', כ: 'k', ך: 'k', ל: 'l', מ: 'm', ם: 'm', נ: 'n', ן: 'n', ס: 's', ע: '', פ: 'p', ף: 'f', צ: 's', ץ: 's', ק: 'k', ר: 'r', ש: 's', ת: 't' }
export function skeleton(name) {
  let s = [...name.toLowerCase()].map((ch) => (ch in HEB ? HEB[ch] : ch)).join('')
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

export function soundKey({ title, artist }) {
  const t = skeleton(plainTitle(title || ''))
  const a = skeleton(firstArtist(artist))
  // Too short = too easy to mix up (e.g. "Hello" → "l")
  return t.length >= 3 && a.length >= 2 && t.length + a.length >= 6 ? `s:${t}|${a}` : null
}
