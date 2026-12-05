// Option D (#126) – runs only in the local dev server (npm run dev), only from this computer.
// The setup's "Paste your playlist link" box sends the link here → we run tools/tmm_export.py --auto
// (TuneMyMusic, in its own browser window) → the app asks for progress every 2 s → gets the CSV text at the end.
// Personal use only (TuneMyMusic's terms) – the online app never has this.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { readPlaylist, knownFor } from './api/_youtube.js'
import { readApplePlaylist } from './api/_applemusic.js'
import { loadEnv } from 'vite'

const ROOT = path.resolve(import.meta.dirname, '..')
const SCRIPT = path.join(ROOT, 'tools', 'tmm_export.py')
const OUT = path.join(ROOT, 'data', 'imports')
const LOCAL = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])
const LINK = /^https:\/\/(open\.spotify\.com\/(intl-[a-z-]+\/)?playlist\/[A-Za-z0-9]+|music\.apple\.com\/[a-z]{2}\/playlist\/[^\s?#]+\/pl\.[A-Za-z0-9.-]+)(\?[^\s]*)?$/

let job = null // one at a time: { lines, done, error, file }

// A link exported in the last day → reuse its file (fast tests, and TuneMyMusic's free tracks last longer – #131)
const LINKS = path.join(OUT, 'links.json')
const DAY = 24 * 3600 * 1000
const clean = (url) => url.split('?')[0].replace(/\/$/, '')
function readLinks() {
  try { return JSON.parse(fs.readFileSync(LINKS, 'utf8')) } catch { return {} }
}
function recent(url) {
  const hit = readLinks()[clean(url)]
  return hit && Date.now() - hit.at < DAY && fs.existsSync(path.join(OUT, hit.file)) ? path.join(OUT, hit.file) : null
}
function remember(url, file) {
  const all = readLinks()
  all[clean(url)] = { file: path.basename(file), at: Date.now() }
  fs.writeFileSync(LINKS, JSON.stringify(all, null, 1))
}

function start(url) {
  const saved = recent(url)
  if (saved) {
    job = { lines: ['✓ Used the copy of this playlist from earlier today'], done: true, error: null, file: saved }
    return
  }
  job = { lines: [], done: false, error: null, file: null, started: Date.now() }
  const me = job
  const child = spawn('python3', [SCRIPT, url, '--auto', '--out', OUT], { cwd: ROOT, env: { ...process.env, PYTHONUNBUFFERED: '1' } })
  let rest = '' // output can arrive cut in the middle of a line → keep the unfinished part for the next piece
  const read = (d) => {
    const all = (rest + d.toString('utf8')).split('\n')
    rest = all.pop()
    for (const line of all.map((l) => l.trim()).filter(Boolean)) {
      if (line.startsWith('SAVED: ')) me.file = line.slice(7)
      else if (line.startsWith('FAILED: ')) me.error = `Got stuck at: ${line.slice(8)}`
      else if (line.startsWith('✓') || line.startsWith('…') || line.startsWith('✋')) me.lines.push(line)
    }
  }
  child.stdout.on('data', read)
  child.stderr.on('data', (d) => { if (/Traceback|Error/.test(d)) me.error ||= 'The script stopped with an error.' })
  child.on('close', (code) => {
    if (rest.trim()) read('\n')
    // Safety net: the newest CSV saved in data/imports since this run started (the 1st real run missed the SAVED line)
    if (!me.file) {
      const fresh = fs.readdirSync(OUT).filter((f) => f.endsWith('.csv')).map((f) => path.join(OUT, f))
        .filter((f) => fs.statSync(f).mtimeMs >= me.started).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)
      if (fresh[0]) me.file = fresh[0]
    }
    me.done = true
    if (me.file && code === 0) remember(url, me.file)
    if (code !== 0 && !me.error) me.error = code === 3 ? 'No file arrived from TuneMyMusic.' : 'The script stopped.'
  })
}

// Localhost copy of the online /api/youtube-playlist (#147): YOUTUBE_API_KEY from app/.env.local (Sheer adds it – optional)
function youtubeDev(server) {
  server.middlewares.use('/api/youtube-playlist', (req, res) => {
    res.setHeader('Content-Type', 'application/json')
    const send = (code, body) => { res.statusCode = code; res.end(JSON.stringify(body)) }
    const fromUs = /^http:\/\/localhost(:\d+)?$/.test(req.headers.origin || '')
    if (req.method !== 'POST' || !LOCAL.has(req.socket.remoteAddress) || !fromUs) return send(403, { error: 'Only from localhost' })
    const key = loadEnv('development', process.cwd(), 'YOUTUBE_').YOUTUBE_API_KEY // only YOUTUBE_* names are read
    if (!key) return send(500, { error: 'Add YOUTUBE_API_KEY to app/.env.local to use YouTube links on this computer.' })
    const parts = []
    req.on('data', (d) => parts.push(d))
    req.on('end', async () => {
      try {
        const token = (req.headers.authorization || '').replace(/^Bearer /, '')
        const out = await readPlaylist(JSON.parse(Buffer.concat(parts).toString('utf8')).url || '', key, knownFor(token))
        send(out.error ? 400 : 200, out)
      } catch (e) {
        send(500, { error: e.message })
      }
    })
  })
}

// (#274) Localhost copy of the online /api/apple-playlist (#263): the same one read of the public share page,
// so the Apple Music link (and its 300-song limit) works on my computer like for every user
function appleDev(server) {
  server.middlewares.use('/api/apple-playlist', (req, res) => {
    res.setHeader('Content-Type', 'application/json')
    const send = (code, body) => { res.statusCode = code; res.end(JSON.stringify(body)) }
    const fromUs = /^http:\/\/localhost(:\d+)?$/.test(req.headers.origin || '')
    if (req.method !== 'POST' || !LOCAL.has(req.socket.remoteAddress) || !fromUs) return send(403, { error: 'Only from localhost' })
    const parts = []
    req.on('data', (d) => parts.push(d))
    req.on('end', async () => {
      try {
        const out = await readApplePlaylist(JSON.parse(Buffer.concat(parts).toString('utf8')).url || '')
        if (out.error) return send(400, { error: out.error, fallback: !!out.fallback })
        send(200, out)
      } catch {
        send(500, { error: "We couldn't read this link. Use a file instead.", fallback: true })
      }
    })
  })
}

export default function tmmPlugin() {
  return {
    name: 'tmm-link',
    configureServer(server) {
      youtubeDev(server)
      appleDev(server)
      server.middlewares.use('/api/tmm', (req, res) => {
        res.setHeader('Content-Type', 'application/json')
        const send = (code, body) => { res.statusCode = code; res.end(JSON.stringify(body)) }
        const fromUs = /^http:\/\/localhost(:\d+)?$/.test(req.headers.origin || '') || req.method === 'GET'
        if (!LOCAL.has(req.socket.remoteAddress) || !fromUs) return send(403, { error: 'Only from localhost' })

        if (req.method === 'GET') {
          if (!job) return send(200, { idle: true })
          const out = { lines: job.lines, done: job.done, error: job.error, file: job.file && path.basename(job.file) }
          // The file must be one the script saved in data/imports – never any other path
          if (job.done && job.file && path.dirname(path.resolve(job.file)) === OUT) out.csv = fs.readFileSync(job.file, 'utf8')
          return send(200, out)
        }
        if (req.method !== 'POST') return send(405, { error: 'POST or GET' })
        const parts = []
        req.on('data', (d) => parts.push(d))
        req.on('end', () => {
          try {
            const url = String(JSON.parse(Buffer.concat(parts).toString('utf8')).url || '').trim()
            if (!LINK.test(url)) return send(400, { error: 'Paste a Spotify or Apple Music playlist link.' })
            if (job && !job.done) return send(409, { error: 'Already getting a playlist – wait for it to finish.' })
            start(url)
            send(200, { ok: true })
          } catch (e) {
            send(400, { error: e.message })
          }
        })
      })
    },
  }
}
