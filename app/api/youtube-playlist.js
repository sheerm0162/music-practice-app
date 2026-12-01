// "Paste your playlist link" in the online app (#147): a YouTube / YouTube Music playlist → the song list (CSV text).
// Logged-in users only. Needs YOUTUBE_API_KEY in Vercel (Settings → Environment Variables) – added by Sheer.
import { createClient } from '@supabase/supabase-js'
import { readPlaylist, knownFor } from './_youtube.js'

const SUPABASE_URL = 'https://kqsnwjtmtpkldgxmgzev.supabase.co'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })
  const { YOUTUBE_API_KEY: ytKey, SUPABASE_SERVICE_ROLE_KEY: dbKey } = process.env
  if (!ytKey || !dbKey) return res.status(500).json({ error: 'Not set up yet.' })
  const token = (req.headers.authorization || '').replace(/^Bearer /, '')
  const db = createClient(SUPABASE_URL, dbKey, { auth: { persistSession: false } })
  const { data, error } = token ? await db.auth.getUser(token) : { error: true }
  if (error || !data?.user) return res.status(401).json({ error: 'Log in first.' })
  try {
    const out = await readPlaylist(req.body?.url || '', ytKey, knownFor(token))
    if (out.error) return res.status(400).json(out)
    console.log('youtube-playlist', out.count, 'songs')
    res.status(200).json(out)
  } catch (e) {
    console.error('youtube-playlist failed', e)
    res.status(500).json({ error: "Couldn't reach YouTube. Try again." })
  }
}
