// (#263) "Paste your Apple Music playlist link" in the online app → the song list (CSV text). Logged-in users only.
// One plain read of the playlist's public share page (see _applemusic.js); any "no" from Apple → the app's file flow.
import { createClient } from '@supabase/supabase-js'
import { readApplePlaylist } from './_applemusic.js'

const SUPABASE_URL = 'https://kqsnwjtmtpkldgxmgzev.supabase.co'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })
  const dbKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!dbKey) return res.status(500).json({ error: 'Not set up yet.', fallback: true })
  const token = (req.headers.authorization || '').replace(/^Bearer /, '')
  const db = createClient(SUPABASE_URL, dbKey, { auth: { persistSession: false } })
  const { data, error } = token ? await db.auth.getUser(token) : { error: true }
  if (error || !data?.user) return res.status(401).json({ error: 'Log in first.' })
  try {
    const out = await readApplePlaylist(req.body?.url || '')
    if (out.error) {
      if (out.fallback) console.log('apple-playlist: no read', out.status || '')
      return res.status(400).json({ error: out.error, fallback: !!out.fallback })
    }
    console.log('apple-playlist', out.count, 'songs', out.capped ? '(page limit)' : '')
    res.status(200).json(out)
  } catch (e) {
    console.error('apple-playlist failed', e)
    res.status(500).json({ error: "We couldn't read this link. Use a file instead.", fallback: true })
  }
}
