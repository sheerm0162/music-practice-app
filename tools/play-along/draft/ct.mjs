// Chords-and-tabs page → the same units as pageUnits (Tab4u): lines with chords at their place in the words, part names.
const dec = (t) => t.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#0?39;|&apos;/g, "'").replace(/&quot;/g, '"')
export function pageUnitsCT(html) {
  const units = []
  let section = 'Verse'
  // part names ([Verse 1]) sit between the song blocks
  const re = /\[([^\]\n]{2,30})\]|<div class="song">([\s\S]*?)<\/div>/g
  for (const m of html.matchAll(re)) {
    if (m[1]) { section = m[1].trim(); continue }
    for (const raw of m[2].replace(/<p>N\.C\.<\/p>/g, '').split('\n')) {
      const chords = []; let text = ''
      for (const part of raw.split(/(<sup>.*?<\/sup>)/)) {
        const c = /^<sup>(.*?)<\/sup>$/.exec(part)
        if (c) chords.push({ chord: dec(c[1]).trim(), at: text.length })
        else text += dec(part.replace(/<[^>]+>/g, ''))
      }
      const lyric = text.replace(/\s+/g, ' ').trim()
      if (!chords.length) continue
      if (lyric.replace(/[^A-Za-zא-ת]/g, '').length < 3) { chords.forEach((c) => units.push({ kind: 'bar', chord: c.chord, beats: 4, section })); continue }
      const len = Math.max(text.length, 1)
      units.push({ kind: 'line', lyric, chords: chords.map((c) => ({ chord: c.chord, frac: Math.min(c.at / len, 0.95) })), section })
    }
  }
  return units
}
