"""
English songs that Tab4u didn't have → look for them on Ultimate Guitar (#168).
Saves the link + chord NAMES only (no lyrics) to data/shared-chords.json, like the Tab4u search.

Sheer's decision (2026-11-30), knowing the risk: Ultimate Guitar's terms and robots.txt don't allow
automatic search (that's why it was off since #55). So: slow (30 s between requests by default),
only English songs Tab4u didn't have, and it STOPS at the first sign of a block – never works around it.

Run:  python3 tools/find_ug.py                       (lists 1–3, 30 s pause)
      python3 tools/find_ug.py --limit 5             (test with 5 songs)
      python3 tools/find_ug.py --pause 45 data/imports/popular-all-3.csv
Songs already tried are skipped (tools/find-ug.work.json) → safe to stop and run again.
"""
import json
import re
import subprocess
import sys
import time
import urllib.error
from pathlib import Path

import fetch_chords
import find_links

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "shared-chords.json"
WORK = ROOT / "tools" / "find-ug.work.json"
LISTS = [ROOT / "data" / "imports" / f for f in ("popular-all.csv", "popular-all-2.csv", "popular-all-3.csv")]


def flag(name, default):
    return type(default)(sys.argv[sys.argv.index(name) + 1]) if name in sys.argv else default


PAUSE = flag("--pause", 30.0)
LIMIT = flag("--limit", 0)
FILES = [Path(a) for a in sys.argv[1:] if a.endswith(".csv")] or LISTS


class Blocked(Exception):
    pass


# Only in this tool: Ultimate Guitar search on (decision #168). Every page is checked for a block first.
find_links.UG_SEARCH_ALLOWED = True
_fetch = find_links.fetch


def careful_fetch(url):
    try:
        page = _fetch(url)
    except urllib.error.HTTPError as e:
        if e.code in (403, 429, 503):
            raise Blocked(f"HTTP {e.code}")
        raise
    if re.search(r"Just a moment|cf-chl|captcha|Access denied|unusual traffic", page[:20000], re.I):
        raise Blocked("a bot check / block page")
    return page


find_links.fetch = careful_fetch
fetch_chords.fetch = careful_fetch

hebrew = lambda s: re.search(r"[֐-׿]", s)


def main():
    songs = json.loads(OUT.read_text())["songs"] if OUT.exists() else []
    tried = set(json.loads(WORK.read_text())) if WORK.exists() else set()
    todo, seen = [], set()
    for f in FILES:
        r = subprocess.run(["node", str(ROOT / "tools" / "find_missing.mjs"), str(f)], capture_output=True, text=True, check=True)
        for s in json.loads(r.stdout):
            key = s["title"] + "|" + s["artist"]
            if key in tried or key in seen or hebrew(s["title"] + s["artist"]):
                continue
            seen.add(key)
            todo.append(s)
    if LIMIT:
        todo = todo[:LIMIT]
    print(f"{len(todo)} English songs to look for on Ultimate Guitar ({PAUSE:.0f} s between requests)", flush=True)
    found = errors = 0
    for i, s in enumerate(todo, 1):
        key = s["title"] + "|" + s["artist"]
        try:
            link = find_links.search_ug(s["title"], s["artist"])
            time.sleep(PAUSE)
            if link:
                chords, capo = fetch_chords.chords_from_ug(fetch_chords.fetch(link["url"]))
                time.sleep(PAUSE)
                if chords:
                    songs.append({**s, "chords": chords, "capo": capo, "difficulty": fetch_chords.difficulty(chords),
                                  "url": link["url"], "site": "Ultimate Guitar", "source": "auto"})
                    found += 1
                    print(f"[{i}/{len(todo)}] {s['title']} – {s['artist']} -> {' '.join(chords[:8])}", flush=True)
            tried.add(key)
            errors = 0
        except Blocked as e:
            print(f"STOPPED at [{i}/{len(todo)}]: Ultimate Guitar shows {e}. Not working around it.", flush=True)
            break
        except Exception as e:
            errors += 1
            print("  ! ", s["title"], e, flush=True)
            time.sleep(PAUSE)
            if errors >= 5:
                print("5 errors in a row – stopping.", flush=True)
                break
        OUT.write_text(json.dumps({"_about": "Chord NAMES only (no lyrics) + link, for other users' songs.",
                                   "songs": songs}, ensure_ascii=False, indent=1))
        WORK.write_text(json.dumps(sorted(tried), ensure_ascii=False))
    print(f"Done. Found {found} on Ultimate Guitar. {len(songs)} songs in {OUT.name}", flush=True)


if __name__ == "__main__":
    main()
