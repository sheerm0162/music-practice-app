// Runs only in the local dev server (npm run dev), only from this computer (#136).
// My Profile → "Find chords for new songs": the app sends the songs users are missing (song_requests) here →
// we run tools/find_missing.py --app (Tab4u, slow and polite) → the app asks for progress every 3 s →
// at the end the app uploads data/shared-chords.json to the cloud, and users get the chords the next time they open the app.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const CSV = path.join(ROOT, 'data', 'imports', 'requests.csv')
const LOCAL = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])
const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`

let job = null // { done, total, found, error, last }

function start(songs) {
  fs.mkdirSync(path.dirname(CSV), { recursive: true })
  fs.writeFileSync(CSV, ['Track name,Artist name,ISRC', ...songs.map((s) => [s.title, s.artist, s.isrc].map(cell).join(','))].join('\n'))
  job = { done: false, total: songs.length, at: 0, found: 0, error: null, last: '' }
  const me = job
  const child = spawn('python3', [path.join(ROOT, 'tools', 'find_missing.py'), CSV, '--app'], { cwd: ROOT, env: { ...process.env, PYTHONUNBUFFERED: '1' } })
  let rest = ''
  child.stdout.on('data', (d) => {
    const all = (rest + d.toString('utf8')).split('\n')
    rest = all.pop()
    for (const line of all) {
      const m = /^PROGRESS: (\d+)\/(\d+) found (\d+)/.exec(line)
      if (m) [me.at, me.total, me.found] = [+m[1], +m[2], +m[3]]
      else if (/songs to search/.test(line)) me.total = parseInt(line, 10) || me.total
      else if (/site may be blocking/.test(line)) me.error = 'Tab4u stopped answering – try again later.'
      else if (line.startsWith('[')) me.last = line.replace(/^\[\d+\/\d+\]\s*/, '')
    }
  })
  child.stderr.on('data', (d) => { if (/Traceback/.test(d)) me.error ||= 'The search stopped with an error.' })
  child.on('close', (code) => {
    me.done = true
    if (code !== 0 && !me.error) me.error = 'The search stopped.'
  })
}

export default function songSearchPlugin() {
  return {
    name: 'song-search',
    configureServer(server) {
      server.middlewares.use('/api/song-search', (req, res) => {
        res.setHeader('Content-Type', 'application/json')
        const send = (code, body) => { res.statusCode = code; res.end(JSON.stringify(body)) }
        const fromUs = /^http:\/\/localhost(:\d+)?$/.test(req.headers.origin || '') || req.method === 'GET'
        if (!LOCAL.has(req.socket.remoteAddress) || !fromUs) return send(403, { error: 'Only from localhost' })
        if (req.method === 'GET' && req.url.startsWith('/shared')) {
          // The newest data/shared-chords.json (read fresh – an import would keep the old copy)
          const file = path.join(ROOT, 'data', 'shared-chords.json')
          return send(200, fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { songs: [] })
        }
        if (req.method === 'GET') return send(200, job || { idle: true })
        if (req.method !== 'POST') return send(405, { error: 'POST or GET' })
        if (job && !job.done) return send(409, { error: 'A search is already running.' })
        const parts = []
        req.on('data', (d) => parts.push(d))
        req.on('end', () => {
          try {
            const songs = JSON.parse(Buffer.concat(parts).toString('utf8')).songs
            if (!Array.isArray(songs) || !songs.length) return send(400, { error: 'No songs' })
            start(songs.slice(0, 1000).map(({ title, artist, isrc }) => ({ title: String(title), artist: String(artist), isrc: isrc ? String(isrc) : '' })))
            send(200, { ok: true })
          } catch (e) {
            send(400, { error: e.message })
          }
        })
      })
    },
  }
}
