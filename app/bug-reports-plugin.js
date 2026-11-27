// Runs only in the local dev server (npm run dev): the "Get bug reports" button (My Profile) sends the reports here,
// and they are saved in ../bug-reports (not in Git): reports.json + one picture per report.
import fs from 'node:fs'
import path from 'node:path'

const DIR = path.resolve(import.meta.dirname, '../bug-reports')
const LOCAL = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])

function save(reports) {
  fs.mkdirSync(DIR, { recursive: true })
  const list = reports.map(({ id, created_at, user_id, message, info, screenshot }) => {
    const out = { id: Number(id), created_at, user_id, message, info }
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(screenshot || '')
    if (m && Number.isInteger(out.id)) {
      out.picture = `${out.id}.jpg`
      fs.writeFileSync(path.join(DIR, out.picture), Buffer.from(m[1], 'base64'))
    }
    return out
  })
  fs.writeFileSync(path.join(DIR, 'reports.json'), JSON.stringify(list, null, 1))
  return list.length
}

export default function bugReportsPlugin() {
  return {
    name: 'bug-reports',
    configureServer(server) {
      server.middlewares.use('/api/bug-reports', (req, res) => {
        res.setHeader('Content-Type', 'application/json')
        const fail = (code, error) => {
          res.statusCode = code
          res.end(JSON.stringify({ ok: false, error }))
        }
        // Only this computer, only from our own page
        const fromUs = /^http:\/\/localhost(:\d+)?$/.test(req.headers.origin || '')
        if (req.method !== 'POST' || !LOCAL.has(req.socket.remoteAddress) || !fromUs) return fail(403, 'Only from localhost')
        const parts = []
        req.on('data', (d) => parts.push(d))
        req.on('end', () => {
          try {
            res.end(JSON.stringify({ ok: true, saved: save(JSON.parse(Buffer.concat(parts).toString('utf8'))) }))
          } catch (e) {
            fail(400, e.message)
          }
        })
      })
    },
  }
}
