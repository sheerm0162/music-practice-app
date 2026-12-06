// Score a timeline against the real song: for every synced-lyrics line we can place, how far (seconds) is our line start
// from the real one. Plus our length vs the real length, and the chorus start.
// A timeline = [{chord, beats, line?: lrcIndex}] (line = this chord starts that lyric line).
export function score(tl, bpm, lrc, realSeconds) {
  const sec = 60 / bpm
  let t = 0
  const errs = []
  let first = null
  for (const x of tl) {
    if (x.line != null && lrc[x.line]) { if (first == null) first = lrc[x.line].t - t; errs.push(t + first - lrc[x.line].t) }
    t += x.beats * sec
  }
  const abs = errs.map(Math.abs).sort((a, b) => a - b)
  return {
    lines: errs.length,
    meanErr: abs.length ? +(abs.reduce((a, b) => a + b, 0) / abs.length).toFixed(1) : null,
    maxErr: abs.length ? +abs[abs.length - 1].toFixed(1) : null,
    length: Math.round(t), real: realSeconds || null,
  }
}
