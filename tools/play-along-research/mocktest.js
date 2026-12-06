const fs = require('fs')
const node = () => new Proxy({}, { get: (t, k) => k === 'connect' ? (() => node()) : k === 'gain' || k === 'frequency' || k === 'Q' ? { value: 0, setValueAtTime() {}, setTargetAtTime() {}, exponentialRampToValueAtTime() {} } : typeof k === 'string' && /^(start|stop|copyToChannel)$/.test(k) ? () => {} : t[k], set: (t, k, v) => (t[k] = v, true) })
let now = 0
global.window = { AudioContext: function () { return { sampleRate: 8000, state: 'running', get currentTime() { return now }, destination: node(), resume() {}, createGain: node, createBiquadFilter: node, createBufferSource: node, createOscillator: node, createConvolver: node, createDynamicsCompressor: node, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n), copyToChannel() {} }) } } }
global.setTimeout = (f, ms) => 0; global.clearTimeout = () => {}
const els = []
const fakeEl = () => { const e = { style: {}, dataset: {}, children: [], append(c) { this.children.push(c) }, setAttribute() {}, querySelector: (s) => fakeEl(), querySelectorAll: () => [], scrollIntoView() {} }; return e }
global.document = { getElementById: () => fakeEl(), createElement: () => fakeEl(), addEventListener() {} }
eval(fs.readFileSync('songs.js', 'utf8').replace('const SONGS', 'global.SONGS') + fs.readFileSync('player.js', 'utf8').replace(/\/\/ ===== UI =====[\s\S]*$/, ''))
let errors = 0
for (const song of SONGS) for (const mode of ['now', 'new']) for (const kind of ['strum', 'pick']) {
  const ui = { bpm: () => song.bpm, kind: () => kind, strum: () => song.strum, pick: () => song.pick, click: () => true, show() {}, arrows() {}, done() {} }
  try { start(song, mode, ui); for (let k = 0; k < 200; k++) { now += 0.2 } } catch (e) { errors++; console.log('ERR', song.title, mode, kind, e.message) }
  stopAll()
}
// drive the scheduler by calling tick manually many times
for (const song of SONGS) for (const kind of ['strum', 'pick']) {
  let shown = 0
  const ui = { bpm: () => song.bpm, kind: () => kind, strum: () => song.strum, pick: () => song.pick, click: () => false, show() { shown++ }, arrows(p, at) { if (!p || p.length < 16 || at < 0) throw new Error("bad arrows") }, done() {} }
  try {
    let tickFn = null
    global.setTimeout = (f, ms) => { if (ms === 50) tickFn = f; else f(); return 0 }
    start(song, 'new', ui); for (let k = 0; k < 400; k++) { now += 0.05; tickFn && tickFn() }
    stopAll()
  } catch (e) { errors++; console.log('ERR2', song.title, kind, e.stack.split('\n').slice(0, 3).join(' | ')) }
  if (!shown) { errors++; console.log('NO STEPS', song.title, kind) }
}
console.log('errors', errors)
