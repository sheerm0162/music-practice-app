globalThis.TEMPO2 = !process.env.OLD
import * as M from './decomp.mjs'
import { v15 } from './v14.mjs'
import { v10 } from './v10f.mjs'
const O = JSON.parse(process.argv[2] || '{}')
let tot = [0, 0]
for (const [title, h0] of Object.entries(M.HAND)) {
  const { s, lrc, units, tr } = M.load(title), h = { ...h0, tl: M.arr(h0.tl) }
  const until = h.offset + h.tl.reduce((a, x) => a + x.beats, 0) * 60 / h.bpm
  const r = v15(units, lrc, M.hintOf(title, s), s.duration || until, { ...O, force: O.hand ? { bpm: h.bpm, offset: h.offset } : null })
  const v = { tl: M.arr(r.tl), bpm: r.bpm, offset: r.offset, transpose: tr }
  const a = M.agree(v, h, until), b = M.onTime(v, h, until); tot[0] += a; tot[1] += b
  console.log(title.padEnd(12), a + '% / ' + b + '%', process.env.V ? r.how + " " + r.covered.toFixed(2) : '')
}
console.log('avg'.padEnd(12), tot[0] / 4 + '% / ' + tot[1] / 4 + '%')
