# Play Your List 🎸

**A guitar-practice web app that turns your own playlist into a learning path.**

It finds the chords of the songs you love, shows which ones you can play today, and tells you the one chord that unlocks the most new songs.

**[Try the demo](https://guitar-kjdlmuuxl4jg.vercel.app/demo)** (no sign-up) · **[Case study](https://guitar-kjdlmuuxl4jg.vercel.app/case-study)**

<p>
  <img src="app/public/case-study/home.png" width="160" alt="Home – streak, today's practice, next chord" />
  <img src="app/public/case-study/playlist.png" width="160" alt="My playlist – easiest first" />
  <img src="app/public/case-study/song.png" width="160" alt="Song page – chords and Play along" />
</p>

## My role

Product owner from idea to launch: discovery, scope, priorities, UX, testing and data. Built with [Claude Code](https://claude.com/claude-code) as my engineer. The code is the result; the docs are the process.

## Numbers

- 94% of my 1,217-song playlist matched with chords
- 23,000 songs in the shared chord library
- 14 days from idea to a live web app
- 280+ product decisions logged, each with its *why*

## Read the process

- **[Decisions log](docs/01-decisions.md)** – every product and technical decision, with the date and reason
- [Project brief](docs/00-project-brief.md) · [Problem & user](docs/02-problem-and-user.md) · [MVP scope](docs/03-mvp-scope.md)
- [Progress log](docs/00-progress.md)

## Stack

React + Vite (installable PWA) · Supabase (login, Postgres with row-level security) · Vercel functions (chord search, playlist import) · Web Audio API (metronome, strumming, Play along – in the demo, all 33 songs play like the record, checked bar by bar against the recording).

Folders: `app/` web app and server · `supabase/` SQL · `tools/` data scripts · `docs/` product documents.

**Not in this repo:** the chord data (`data/`) stays private, out of respect for the chord sites' terms, so the app won't build from a fresh clone.
