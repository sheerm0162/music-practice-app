# Play Your List 🎸

**A guitar-practice web app that turns your own playlist into a learning path.**

Most guitar apps teach you *their* songs. Play Your List starts from the songs you already love: it finds their chords, shows which ones you can play today, and tells you the one chord that unlocks the most new songs.

**Live app:** https://guitar-kjdlmuuxl4jg.vercel.app · **Case study:** [/case-study](https://guitar-kjdlmuuxl4jg.vercel.app/case-study) (no login)

<p>
  <img src="app/public/case-study/home.png" width="190" alt="Home – my week, my streak, the next chord to learn" />
  <img src="app/public/case-study/bychord.png" width="190" alt="Learn a chord – diagram and the songs it unlocks" />
  <img src="app/public/case-study/practice.png" width="190" alt="Practice – songs I can play now, easiest first" />
  <img src="app/public/case-study/song.png" width="190" alt="Song page – chords I know vs. missing" />
</p>

## Why this repo is interesting

This is a learning project in **product building**: I built it step by step with an AI pair-programmer (Claude) to practice the PM side of the job – scoping, deciding, testing with real users and writing down the *why*. The code is the result; the docs are the process.

### Start here

| Document | What you'll find |
|---|---|
| **[Decisions log](docs/01-decisions.md)** | 150 product & technical decisions, each with the date and *why* – the best single view of how the product evolved |
| [Project brief](docs/00-project-brief.md) | The original idea, differentiator and 3-phase roadmap |
| [Problem & user](docs/02-problem-and-user.md) · [MVP scope](docs/03-mvp-scope.md) | Who it's for and what v0.1 had to prove |
| [Progress](docs/00-progress.md) | The running "where we stopped" log, phase by phase |

### Decisions worth reading

A few entries from the [decisions log](docs/01-decisions.md) that show the trade-offs:

- **#1, #6 – Start small.** A web app instead of an iPhone app, and a real playlist through an exported file instead of a paid Apple Music integration: test the core value first.
- **#135 – "Next chord to learn" weighs difficulty.** Ranked by songs unlocked × how easy the chord is, so beginners get A or E before F.
- **#133 – Easiest first.** The playlist is sorted by how far each song is from playable.
- **#137, #144 – A 24/7 chord search on a free server**, and the bug found in production logs (song names with brackets made it search the same 6 songs in a loop).
- **#141 – Checking the rules before building.** Every candidate chord site was checked for frame blocking, terms and robots.txt; none allowed it, so the feature wasn't built.
- **#146 – Solving cold start.** Pre-loading chords for Israel's 2,000 most-streamed songs, so new users get value on day one.
- **#147, #149 – Official APIs only.** YouTube playlists through the official API; Spotify and Apple through a guided export, not scraping.

### Feature scopes

Each version was scoped before building, with a success goal:
[v0.2 login & cloud](docs/06-v0.2-scope.md) · [v0.3 chord diagrams](docs/07-chord-diagrams-scope.md) · [v0.4 capo](docs/08-capo-scope.md) · [v0.5 guitar type](docs/09-guitar-type-scope.md) · [v0.6 not-a-guitar-song (parked)](docs/10-not-guitar-scope.md) · [Welcome setup](docs/13-welcome-setup-scope.md) · [Screens](docs/04-screens.md)

## How it works

| Part | Tech |
|---|---|
| App | React 19 + Vite, installable on the phone's home screen |
| Login & data | Supabase (email code login, Postgres with row-level security – users only see their own data) |
| Server | Vercel functions (free plan): chord search for missing songs (on demand + a daily cron), YouTube playlist import |
| Sound | Web Audio API – metronome and strumming/picking patterns with a lookahead scheduler |

Folders: `app/` the web app and server functions · `supabase/` database setup (SQL) · `tools/` data scripts · `docs/` product documents.

**Not in this repo:** the chord data (`data/`) collected from chord sites stays private, out of respect for those sites' terms. So the app won't build from a fresh clone without it.

---

Built by Sheer as a product-building learning project, with [Claude Code](https://claude.com/claude-code).
