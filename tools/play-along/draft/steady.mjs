// (v10) The song's real speed from the synced lyrics. Sung lines usually start every 2 bars, so:
// 1) scan speeds for the one where line starts sit best on a 2-bar grid (near the music site's BPM when it has one);
// 2) fine-tune: give each line its nearest half bar, then a straight-line fit (seconds = start + beat × beat length).
function phaseErr(times, bpm, G) {
  const P = G * 60 / bpm; let best = 1
  for (let k = 0; k < 40; k++) { const off = (k / 40) * P; const e = times.reduce((a, t) => { const x = (t - off) / P; return a + Math.abs(x - Math.round(x)) }, 0) / times.length; if (e < best) best = e }
  return best
}
export function fitTempo(times, hint, range = 0.08) {
  const lo = hint ? hint * (1 - range) : 66, hi = hint ? hint * (1 + range) : 150
  let b0 = null
  for (let b = lo; b <= hi; b += 0.02) { const e = phaseErr(times, b, 8); if (!b0 || e < b0.e) b0 = { b, e } }
  let spb = 60 / b0.b, off = times[0]
  // start: the phase that fits best on the 2-bar grid
  { const P = 8 * spb; let be = 9; for (let k = 0; k < 80; k++) { const o = times[0] - (k / 80) * P; const e = times.reduce((a, t) => { const x = (t - o) / P; return a + Math.abs(x - Math.round(x)) }, 0); if (e < be) { be = e; off = o } } }
  for (let it = 0; it < 4; it++) {
    const pos = times.map((t) => Math.round((t - off) / spb / 2) * 2)
    const n = pos.length, mx = pos.reduce((a, x) => a + x, 0) / n, my = times.reduce((a, x) => a + x, 0) / n
    let sxy = 0, sxx = 0; pos.forEach((x, i) => { sxy += (x - mx) * (times[i] - my); sxx += (x - mx) ** 2 })
    const nspb = sxy / sxx; if (Math.abs(60 / nspb - b0.b) / b0.b > 0.06) break // don't run away to another speed
    spb = nspb; off = my - spb * mx
  }
  const bar = 4 * spb; while (off - bar >= -0.05) off -= bar
  while (off < -0.05) off += bar
  return { bpm: 60 / spb, offset: off, fit: b0.e }
}

// (v15) The music site's speed can be the double or the half: try all three (and no hint), keep the best fit,
// then bring it to 60–140 (a fast song is counted in half time), fine-tuned again there.
export function fitTempo2(times, hint) {
  const cands = hint ? [hint, hint / 2, hint * 2].filter((b) => b >= 50 && b <= 210) : []
  let best = fitTempo(times, 0)
  for (const c of cands) { const f = fitTempo(times, c); if (f.fit < best.fit - 0.005) best = f }
  if (best.bpm > 140) { const h = fitTempo(times, best.bpm / 2, 0.015); best = { ...h, fit: best.fit } }
  return best
}
