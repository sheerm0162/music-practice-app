"""Find chords for a friend's songs we don't have yet (Friends step 3): Tab4u only (#55, #65).
Adds chord NAMES + link to data/shared-chords.json. Nothing says whose playlist a song came from.
Songs tried before are skipped (tools/find-missing.work.json); --again tries them again.
Medleys (#158): a Hebrew title like "לבחור נכון & פוליטיקה וסקס" is 2 songs → each part is searched, chords are joined.
Covers (#159): a Hebrew song not found by its artist (Eden Hason's "ציפור מדבר" is Atniks' song) → if every Tab4u
song with exactly that name is by ONE artist, that's the original: its chords are used, marked "cover".
--retry-hebrew (or --medleys): try again the Hebrew songs (+ English remixes) searched before without these rules (#158-#160).
Run: python3 tools/find_missing.py "<tunemymusic.csv>"
--app: run from the app's "Find chords for new songs" button (#136): progress lines, the data file is written only at the end
(writing it after every song would reload the app in the browser).
"""
import json
import re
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
# Separate files for a 2nd run at the same time (#170): --out data/x.json --work tools/x.work.json
OUT = ROOT / flag("--out", "") if "--out" in sys.argv else OUT
WORK = ROOT / flag("--work", "") if "--work" in sys.argv else WORK
for m in (find_links, fetch_chords):
    m.HEADERS = {"User-Agent": "GuitarPracticeTool/0.6 (personal learning project)"}


APP = "--app" in sys.argv
MEDLEYS = "--medleys" in sys.argv or "--retry-hebrew" in sys.argv
SPLIT = re.compile(r"\s(?:&|\+|/)\s")


def parts(title):
    """Hebrew medley "A & B" / "A + B" / "A / B" → ["A", "B"]. English titles keep "&" ("Head & Heart" is one song)."""
    if not re.search(r"[\u0590-\u05FF]", title):
        return []
    p = [x.strip() for x in SPLIT.split(title) if x.strip()]
    return p if len(p) > 1 else []


def search_cover(title):
    """The original of a Hebrew cover: all exact-name results by one artist → that song. Short names (< 6 letters) skipped."""
    if not re.search(r"[\u0590-\u05FF]", title) or len(find_links.norm(find_links.clean_title(title))) < 6:
        return None
    hits = [(song, a, url) for song, a, url in find_links.tab4u_results(find_links.clean_title(title))
            if find_links.titles_match(title, song, spelling=False)]
    if hits and len({find_links.norm(a) for _, a, _ in hits}) == 1:
        return {"site": "Tab4u", "url": hits[0][2], "matchedArtist": hits[0][1] + " (original)", "cover": True}
    return None


def find(title, artist):
    """→ (chords, capo, url, matched artist) or None. A medley: every part found adds its chords (first part's link)."""
    found = None
    for t in parts(title) or [title]:
        link = find_links.search_tab4u(t, artist)
        time.sleep(PAUSE)
        if not link:
            link = search_cover(t)
            time.sleep(PAUSE)
        if not link:
            continue
        chords, capo = fetch_chords.chords_from_tab4u(fetch_chords.fetch(link["url"]))
        time.sleep(PAUSE)
        if not chords:
            continue
        if not found:
            found = (list(chords), capo, link["url"], link["matchedArtist"], bool(link.get("cover")))
        else:
            found[0].extend(c for c in chords if c not in found[0])
    return found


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
    def wanted(s):
        done = s["title"] + "|" + s["artist"] in tried
        retry = re.search(r"[\u0590-\u05FF]", s["title"] + s["artist"]) or re.search(r"remix|rmx|edit|sped|slowed|prod", s["title"], re.I)
        return (done and bool(retry)) if MEDLEYS else not done
    todo = [s for s in json.loads(r.stdout) if wanted(s)]
    print(len(todo), "songs to search", flush=True)
    errors = 0
    found = 0
    if LIMIT:
        todo = todo[:LIMIT]
    for i, s in enumerate(todo, 1):
        if APP:
            print(f"PROGRESS: {i - 1}/{len(todo)} found {found}", flush=True)
        try:
            hit = find(s["title"], s["artist"])
            if hit:
                chords, capo, url, matched, cover = hit
                songs.append({**s, "chords": chords, "capo": capo, "difficulty": fetch_chords.difficulty(chords),
                              "url": url, "site": "Tab4u", "source": "auto", **({"cover": True} if cover else {})})
                found += 1
                print(f"[{i}/{len(todo)}] {s['title']} – {s['artist']} -> {matched}: {' '.join(chords[:8])}", flush=True)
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
