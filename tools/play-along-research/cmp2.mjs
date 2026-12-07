import * as M from './decomp.mjs'
const [title, ver, opt] = process.argv.slice(2)
const mod = await import('./' + ver + '.mjs'), fn = mod[ver]
const { s, lrc, units, tr } = M.load(title), h = { ...M.HAND[title], tl: M.arr(M.HAND[title].tl) }
const until = h.offset + h.tl.reduce((a, x) => a + x.beats, 0) * 60 / h.bpm
const r = fn(units, lrc, M.hintOf(title, s), s.duration || until, { force: { bpm: h.bpm, offset: h.offset }, ...JSON.parse(opt || '{}') })
const v = { tl: M.arr(r.tl), bpm: r.bpm, offset: r.offset, transpose: tr }
const hb = 60 / h.bpm; let out = []
for (let t = h.offset + 0.01; t < until; t += hb * 2) { const a = M.at(h, t), b = M.at(v, t); out.push((a === b ? ' ' : '*') + (a || '-').padEnd(4) + (b || '-').padEnd(4)) }
for (let i = 0; i < Math.min(out.length, 96); i += 8) console.log(String(i * 2).padStart(4), out.slice(i, i + 8).join('|'))
