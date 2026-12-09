// Plays every card of better.html start to end with a fake audio engine: counts notes per part, loudness, pattern used.
const fs = require('fs')
const html = fs.readFileSync('better.html', 'utf8'), js = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'))
let now = 0, hits = 0, gains = []
const prm = () => ({ value: 0, setValueAtTime(v) { gains.push(v) }, setTargetAtTime() {}, exponentialRampToValueAtTime() {} })
const node = () => new Proxy({}, { get: (t, k) => k === 'connect' ? (() => node()) : k === 'gain' || k === 'frequency' || k === 'Q' ? (t[k] ||= prm()) : k === 'start' ? () => { hits++ } : /^(stop|copyToChannel)$/.test(k) ? () => {} : t[k], set: (t, k, v) => (t[k] = v, true) })
global.window = { AudioContext: function () { return { sampleRate: 8000, state: 'running', get currentTime() { return now }, destination: node(), resume() {}, createGain: node, createBiquadFilter: node, createBufferSource: node, createOscillator: node, createConvolver: node, createDynamicsCompressor: node, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n), copyToChannel() {} }) } } }
global.AudioContext = global.window.AudioContext
let tickFn = null
global.setTimeout = (f, ms) => { if (f.name === 'tick') tickFn = f; else f(); return 0 }; global.clearTimeout = () => {}
const fakeEl = () => ({ style: {}, dataset: {}, children: [], append() {}, setAttribute() {}, querySelector: () => fakeEl(), querySelectorAll: () => [], scrollIntoView() {}, addEventListener() {}, classList: { toggle() {} } })
global.document = { getElementById: () => fakeEl(), createElement: () => fakeEl(), addEventListener() {} }
eval(js.replace('const SONGS', 'global.SONGS').replace(/\/\/ ===== UI =====[\s\S]*$/, ''))
let errors = 0
for (const song of SONGS) for (const kind of ['strum', 'pick']) {
  const per = {}; let lastIdx = -1, ended = false
  const ui = { bpm: () => song.bpm, kind: () => kind, strum: () => song.strum, pick: () => song.pick, click: () => false, countIn: () => false,
    show(idx, tl) { if (idx < lastIdx - 2) ended = true; else lastIdx = Math.max(lastIdx, idx) }, arrows(p) { if (!p || p.length < 16) throw new Error('bad pattern') }, done() {} }
  try {
    const beats = song.tl.reduce((a, x) => a + x[1], 0), secs = beats * 60 / song.bpm
    const t0 = now; start(song, 'new', ui)
    let prevSec = null
    for (let k = 0; now - t0 < secs + 1 && !ended; k++) {
      const before = hits; gains = []
      now += 0.05; tickFn && tickFn()
      const sec = song.tl[Math.max(0, lastIdx)][2]; const p = (per[sec] ||= { notes: 0, vmax: 0 })
      p.notes += hits - before; p.vmax = Math.max(p.vmax, ...gains.filter((g) => g > 0 && g < 2), 0)
    }
    stopAll()
    const parts = Object.entries(per).map(([s, p]) => `${s}:${p.notes}n/${p.vmax.toFixed(2)}`).join('  ')
    console.log((song.title + ' [' + kind + ']').padEnd(44), 'reached chord', lastIdx + 1, 'of', song.tl.length, '\n   ', parts)
    if (lastIdx + 1 < song.tl.length - 1) { errors++; console.log('   ERR did not reach the end') }
  } catch (e) { errors++; console.log('ERR', song.title, kind, e.stack.split('\n').slice(0, 3).join(' | ')) }
  now += 5
}
console.log('errors', errors)
