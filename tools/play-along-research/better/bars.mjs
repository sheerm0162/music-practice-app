// Prints each synced lyric line as a bar number on a steady grid (bpm, offset = time of bar 0, beats per bar), fitted by least squares.
import { readFileSync } from 'node:fs'
const [, , lib, f, bpm0, bpb = 4] = process.argv
const { lrcLines } = await import(lib)
const d = JSON.parse(readFileSync(f)), L = lrcLines(d.lrc).filter((l) => l.text)
let spbar = 60 / +bpm0 * +bpb
// fit offset + bar length on lines that land near a bar line
let off = 0
for (let it = 0; it < 4; it++) {
  const pts = L.map((l) => [Math.round((l.t - off) / spbar), l.t]).filter(([b, t]) => Math.abs((t - off) / spbar - b) < 0.25)
  const n = pts.length, mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n
  let a = 0, c = 0; pts.forEach(([x, y]) => { a += (x - mx) * (y - my); c += (x - mx) ** 2 }); spbar = a / c; off = my - spbar * mx
}
console.log('bpm', (60 * +bpb / spbar).toFixed(2), 'bar0 at', off.toFixed(2), 's; song length', d.duration, '=', ((d.duration - off) / spbar).toFixed(1), 'bars')
for (const l of L) console.log(((l.t - off) / spbar).toFixed(2).padStart(6), l.t.toFixed(1).padStart(6), l.text.slice(0, 26))
