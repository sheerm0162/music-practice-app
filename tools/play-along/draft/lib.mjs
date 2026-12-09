import { readFileSync } from 'node:fs'
import { parseTab4u } from './parse.mjs'
export const words = (t) => (String(t).toLowerCase().replace(/[֑-ׇ]/g, '').replace(/[’`]/g, "'").match(/[a-z']+|[א-ת]+/g) || [])
export function sim(a, b) { const A = new Set(words(a)), B = new Set(words(b)); if (!A.size || !B.size) return 0; let n = 0; for (const w of A) if (B.has(w)) n++; return n / Math.max(A.size, B.size) }
export const lrcLines = (lrc) => (lrc || '').split('\n').map((l) => /^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)$/.exec(l)).filter(Boolean).map((m) => ({ t: +m[1] * 60 + +m[2], text: m[3].trim() }))
// The chord page → units in page order: bars (intro / instrumental rows) and lyric lines with their chords
export function pageUnits(html) {
  const rows = parseTab4u(html).map((r) => ({ ...r, text: (r.text || '').replace(/&#039;/g, "'") }))
  const units = []
  let section = 'Verse'
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]
    if (r.type === 'label') { section = r.text.replace(/[:\[\]]/g, '').trim(); section = section[0].toUpperCase() + section.slice(1); continue }
    if (r.type === 'gap') { if (rows[i - 1]?.type !== 'label' && !/verse|בית/i.test(section)) section = 'Verse'; continue }
    if (r.type !== 'chords' || !r.items.length) continue
    const rep = Math.min(8, Number((/\bx\s*(\d)\b|\b(\d)\s*x\b/i.exec(r.text) || [])[1] || (/\b(\d)\s*x\b/i.exec(r.text) || [])[1] || 1))
    const before = units.length
    const next = rows[i + 1]
    if (r.bars) {
      const segs = r.text.split('|').slice(1, -1); let col = 1
      for (const seg of segs) { const inSeg = r.items.filter((it) => it.col >= col && it.col < col + seg.length); inSeg.forEach((it) => units.push({ kind: 'bar', chord: it.chord, beats: 4 / inSeg.length })); col += seg.length + 1 }
    } else if (next?.type === 'lyric') {
      const len = Math.max(next.text.length, r.text.length, 1)
      units.push({ kind: 'line', lyric: next.text, chords: r.items.map((it) => ({ chord: it.chord, frac: Math.min(it.col / len, 0.95) })) })
      i++
    } else r.items.forEach((it) => units.push({ kind: 'bar', chord: it.chord, beats: 4 }))
    for (let u = before; u < units.length; u++) units[u].section = section
    if (rep > 1) { const block = units.slice(before); for (let k = 1; k < rep; k++) units.push(...block.map((x) => ({ ...x }))) }
  }
  return units
}
export function pageCapo(html) {
  const WORD = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7 }
  const cm = /capo[^<\d]{0,30}?(\d+|first|second|third|fourth|fifth|sixth|seventh)|קאפו\s*(?:על\s*)?(\d+)/i.exec(html)
  return cm ? Number(cm[2] || WORD[(cm[1] || '').toLowerCase()] || cm[1]) || 0 : 0
}
// The page's own finger shapes: sCI('G','S6F3E2`S5F2E1…') (first shape) + text lines like "Em7: 022033"
export function pageShapesOf(html) {
  const OPEN = [40, 45, 50, 55, 59, 64], m = {}
  for (const x of html.matchAll(/sCI\('([^']+)','([^'^]+)/g)) {
    if (m[x[1]]) continue
    const notes = [null, null, null, null, null, null]
    for (const s of x[2].split('`')) { const r = /S(\d)F(-?\d+)/.exec(s); if (r && +r[2] >= 0) notes[6 - +r[1]] = OPEN[6 - +r[1]] + +r[2] }
    m[x[1]] = notes
  }
  for (const x of html.matchAll(/>\s*([A-G][#b]?[^:\s<]{0,8}):\s*([0-9xX]{6})\s*</g)) m[x[1]] = [...x[2]].map((f, i) => (/x/i.test(f) ? null : OPEN[i] + Number(f)))
  return m
}
