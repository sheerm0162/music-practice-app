import { readFileSync } from 'node:fs'
import { pageUnits, lrcLines, pageCapo } from './lib.mjs'
import { fitTempo } from './steady.mjs'
import { v10 } from './v10f.mjs'
const D = JSON.parse(readFileSync('data.json')), B = JSON.parse(readFileSync('best3.json')), W = JSON.parse(readFileSync('wonderwall-ref.json'))
export const HAND = { Wonderwall: { ...W, transpose: 2 }, Riptide: { ...B.Riptide, transpose: 1 }, 'Let It Be': { ...B['Let It Be'], transpose: 0 }, 'Stand by Me': { ...B['Stand by Me'], transpose: 0 } }
const NOTES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'], FL = { Db:'C#', Eb:'D#', Gb:'F#', Ab:'G#', Bb:'A#' }
export function key(c, tr) { const m = /^([A-G][#b]?)(m(?!aj))?/.exec(c || ''); if (!m) return null; const r = NOTES.indexOf(FL[m[1]] || m[1]); return NOTES[(r + tr + 120) % 12] + (m[2] ? 'm' : '') }
export const arr = (tl) => tl.map((x) => Array.isArray(x) ? { chord: x[0], beats: x[1], sec: x[2] } : x)
export function at(v, t) { const b = (t - v.offset) * v.bpm / 60; if (b < 0) return null; let acc = 0; for (const x of v.tl) { acc += x.beats; if (b < acc) return key(x.chord, v.transpose) } return null }
function changes(v, until) { const out = []; let acc = 0, prev = null; for (const x of v.tl) { const t = v.offset + acc * 60 / v.bpm; if (x.chord !== prev && t < until) out.push(t); prev = x.chord; acc += x.beats } return out }
export function onTime(a, h, until) { const ha = changes(h, until), aa = changes(a, until), tol = 60 / h.bpm; return Math.round(100 * ha.filter((t) => aa.some((u) => Math.abs(u - t) <= tol)).length / ha.length) }
export function agree(a, h, until) { let bestP = 0; for (let k = 0; k < 12; k++) { const a2 = { ...a, transpose: a.transpose + k }; let same = 0, n = 0; for (let t = 0.5; t < until; t += 0.25) { const x = at(h, t); if (!x) continue; n++; if (at(a2, t) === x) same++ } bestP = Math.max(bestP, Math.round(100 * same / n)) } return bestP }
export function load(title) { const s = D[title], html = readFileSync(s.page, 'utf8'); return { s, html, lrc: lrcLines(s.lrc), units: pageUnits(html), tr: pageCapo(html) } }
export const HINT = { Wonderwall: 0, 'Let It Be': 68.9 }
export const hintOf = (title, s) => title in HINT ? HINT[title] : (s.bpm > 140 ? s.bpm / 2 : s.bpm)
if ((process.argv[1]||'').endsWith('decomp.mjs')) for (const [title, h0] of Object.entries(HAND)) {
  const { s, lrc, units, tr } = load(title); const h = { ...h0, tl: arr(h0.tl) }
  const until = h.offset + h.tl.reduce((a, x) => a + x.beats, 0) * 60 / h.bpm
  const times = lrc.filter((l) => l.text).map((l) => l.t), f = fitTempo(times, hintOf(title, s))
  const run = (F) => { const r = v10(units, lrc, hintOf(title, s), s.duration || 260, 'even', F); return { tl: arr(r.tl), bpm: r.bpm, offset: r.offset, transpose: tr } }
  const a = run(null), b = run({ bpm: h.bpm, offset: h.offset })
  console.log(title.padEnd(12), 'hand', h.bpm.toFixed(2), h.offset.toFixed(2), '| fit', f.bpm.toFixed(2), f.offset.toFixed(2), '| fitted:', agree(a, h, until), onTime(a, h, until), '| hand tempo:', agree(b, h, until), onTime(b, h, until))
}
