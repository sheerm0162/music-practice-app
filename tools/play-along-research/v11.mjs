// (v11) Loops. Pop songs repeat a short chord loop. 1) every chord of the page gets a rough time (its line's start +
// where it sits in the words); 2) the chord stream is cut into blocks of a repeating loop; 3) each block: loop length
// from all its repeats (snapped to whole bars), each chord's place in the loop = the middle of its repeats (snapped to
// half bars); 4) the loop is played steadily from the block's start to the next block.
import { sungLines } from './sung.mjs'
export function v11(units, lrc, hint, duration, o = {}) {
  const { sung, f, spb, real } = sungLines(units, lrc, hint, duration, 'even', o.force || null)
  const nw = real.map((l) => (l.text.match(/[A-Za-zא-ת']+/g) || []).length || 1)
  const spans = sung.map((s, i) => (i + 1 < sung.length ? sung[i + 1].start - s.start : 8))
  const rates = spans.map((L, i) => L / nw[i]).filter((x) => x > 0).sort((a, b) => a - b)
  const perWord = rates[Math.floor(rates.length * 0.25)] || 0.6
  // 1) the stream
  let st = []
  sung.forEach((s, i) => {
    if (!s.own && o.ownOnly) return
    const S = Math.max(2, Math.min(spans[i], nw[i] * perWord * (o.sungK || 1)))
    for (const c of s.chords) st.push({ chord: c.chord, b: s.start + c.frac * S, line: i, sec: s.sec })
  })
  st = st.filter((x, i) => i === 0 || x.chord !== st[i - 1].chord)
  const names = st.map((x) => x.chord)
  // 2) blocks: from each place, the loop (2–8 chords) that repeats the longest; a short loop wins a tie
  const blocks = []
  for (let i = 0; i < names.length;) {
    let best = { p: 1, n: 1 }
    for (let p = 1; p <= (o.maxP || 8); p++) {
      let n = p, miss = 0
      while (i + n < names.length) { if (names[i + n] === names[i + n - p]) n++; else if (++miss <= (o.miss ?? 0) && i + n + 1 < names.length) n++; else break }
      const reps = n / p
      if (reps >= 2 && n > best.n * (o.longer || 1.15)) best = { p, n }
    }
    if (best.n < 2) best = { p: 1, n: 1 }
    blocks.push({ i, p: best.p, n: Math.floor(best.n / best.p) * best.p || 1 })
    i += blocks[blocks.length - 1].n
  }
  // 3) each block's loop
  const bar = 4
  const snap = (x, g) => Math.max(g, Math.round(x / g) * g)
  const tl = []
  const put = (c, b, sec) => { if (b > 0) tl.push([c, b, sec]) }
  const startOf = (bi) => (bi < blocks.length ? Math.round(st[blocks[bi].i].b / (o.grid || 2)) * (o.grid || 2) : null)
  let prevLoop = null
  blocks.forEach((bk, bi) => {
    const items = st.slice(bk.i, bk.i + bk.n), p = bk.p, reps = bk.n / p
    const s0 = startOf(bi), next = startOf(bi + 1)
    let span = next != null ? next - s0 : null
    // loop length: the steps between repeats
    let C
    if (reps >= 2) {
      const starts = []; for (let k = 0; k < reps; k++) starts.push(items[k * p].b)
      const raw = (starts[starts.length - 1] - starts[0]) / (reps - 1)
      // whole rounds should fill the block when the next block is close
      const est = span && span > 0 ? span / reps : raw
      C = snap((raw + est) / 2, p >= 3 || raw >= 6 ? bar : 2)
    } else C = span && span > 0 ? Math.min(span, 16) : 8
    // places in the loop: the middle of all repeats, on half bars, in order
    const g = C / p >= 4 ? (o.inner || 2) : 2
    let pos = []
    for (let j = 0; j < p; j++) {
      const ph = []; for (let k = 0; k < reps; k++) { const it = items[k * p + j]; if (it) ph.push(it.b - (items[k * p].b)) }
      ph.sort((a, b) => a - b); pos.push(j === 0 ? 0 : Math.round(ph[Math.floor(ph.length / 2)] / g) * g)
    }
    if (o.even) pos = pos.map((_, j) => Math.floor(j * C / p / 2) * 2)
    for (let j = 1; j < p; j++) if (pos[j] <= pos[j - 1]) pos[j] = pos[j - 1] + 2
    if (pos[p - 1] >= C) { C = pos[p - 1] + 2 }
    const loop = items.slice(0, p).map((it, j) => [it.chord, (j + 1 < p ? pos[j + 1] : C) - pos[j]])
    // before the first block: the intro with this loop, ending where the block starts
    if (bi === 0 && s0 > 0) fill(loop, s0, 'Intro')
    if (span == null) span = Math.max(C * reps, 4)
    // a very long block gap = an instrumental part: keep the loop going
    fill(loop, span, items[0].sec && !/verse/i.test(items[0].sec) ? items[0].sec : '', true)
    prevLoop = loop
  })
  function fill(loop, beats, sec, fromStart) {
    const P = loop.reduce((a, x) => a + x[1], 0); let k = 0, done = 0
    let skip = fromStart ? 0 : (P - (beats % P)) % P
    while (done < beats) { const [c, b] = loop[k++ % loop.length]; const use = Math.min(b - Math.min(skip, b), beats - done); skip = Math.max(0, skip - b); if (use > 0) { put(c, use, sec); done += use } }
  }
  if (duration && prevLoop) { const endB = Math.round((duration - f.offset) / spb / 4) * 4, have = tl.reduce((a, x) => a + x[1], 0); if (endB - have >= 4) fill(prevLoop, endB - have, 'Outro', true) }
  for (let k = tl.length - 1; k > 0; k--) if (tl[k][0] === tl[k - 1][0] && tl[k][2] === tl[k - 1][2]) { tl[k - 1][1] += tl[k][1]; tl.splice(k, 1) }
  return { tl, bpm: f.bpm, offset: f.offset, blocks: blocks.map((b) => names.slice(b.i, b.i + b.p).join('-') + 'x' + b.n / b.p) }
}
