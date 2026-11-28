"""Find chords for a friend's songs we don't have yet (Friends step 3): Tab4u only (#55, #65).
Adds chord NAMES + link to data/shared-chords.json. Nothing says whose playlist a song came from.
Songs tried before are skipped (tools/find-missing.work.json); --again tries them again.
Run: python3 tools/find_missing.py "<tunemymusic.csv>"
--app: run from the app's "Find chords for new songs" button (#136): progress lines, the data file is written only at the end
(writing it after every song would reload the app in the browser).
"""
import json
import subprocess
import sys
import time
from pathlib import Path

import fetch_chords
import find_links

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "shared-chords.json"
WORK = ROOT / "tools" / "find-missing.work.json"
PAUSE = 3
# Slow mode for big lists (#154): --limit N = stop after N songs, --pause S = seconds between requests
def flag(name, default):
    return type(default)(sys.argv[sys.argv.index(name) + 1]) if name in sys.argv else default
LIMIT = flag("--limit", 0)
PAUSE = flag("--pause", PAUSE)
for m in (find_links, fetch_chords):
    m.HEADERS = {"User-Agent": "GuitarPracticeTool/0.6 (personal learning project)"}


APP = "--app" in sys.argv


def save(songs, tried, final=False):
    if not APP or final:
        OUT.write_text(json.dumps({"_about": "Chord NAMES only (no lyrics) + link, for other users' songs.",
                               "songs": songs}, ensure_ascii=False, indent=1))
    WORK.write_text(json.dumps(sorted(tried), ensure_ascii=False))


def main():
    r = subprocess.run(["node", str(ROOT / "tools" / "find_missing.mjs"), sys.argv[1]], capture_output=True, text=True, check=True)
    print(r.stderr.strip(), flush=True)
    songs = json.loads(OUT.read_text())["songs"] if OUT.exists() else []
    tried = set(json.loads(WORK.read_text())) if WORK.exists() and "--again" not in sys.argv else set()
    todo = [s for s in json.loads(r.stdout) if s["title"] + "|" + s["artist"] not in tried]
    print(len(todo), "songs to search", flush=True)
    errors = 0
    found = 0
    if LIMIT:
        todo = todo[:LIMIT]
    for i, s in enumerate(todo, 1):
        if APP:
            print(f"PROGRESS: {i - 1}/{len(todo)} found {found}", flush=True)
        try:
            link = find_links.search_tab4u(s["title"], s["artist"])
            time.sleep(PAUSE)
            if link:
                chords, capo = fetch_chords.chords_from_tab4u(fetch_chords.fetch(link["url"]))
                time.sleep(PAUSE)
                if chords:
                    songs.append({**s, "chords": chords, "capo": capo, "difficulty": fetch_chords.difficulty(chords),
                                  "url": link["url"], "site": "Tab4u", "source": "auto"})
                    found += 1
                    print(f"[{i}/{len(todo)}] {s['title']} – {s['artist']} -> {link['matchedArtist']}: {' '.join(chords[:8])}", flush=True)
            tried.add(s["title"] + "|" + s["artist"])
            errors = 0
        except Exception as e:
            errors += 1
            print("  ! ", s["title"], e, flush=True)
            time.sleep(10)
            if errors >= 5:
                print("5 errors in a row - the site may be blocking us, stopping.")
                break
        save(songs, tried)
    save(songs, tried, final=True)
    if APP:
        print(f"PROGRESS: {len(todo)}/{len(todo)} found {found}", flush=True)
    print(f"Done. {len(songs)} songs in {OUT.name}")


if __name__ == "__main__":
    main()
