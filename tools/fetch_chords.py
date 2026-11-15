"""
Get the CHORD NAMES (only - no lyrics) for every song that has a chord-page link.

Reads:  data/song-links.json   (links found by tools/find_links.py)
        data/song-chords.json  (the 40 songs we did by hand - those are skipped)
Writes: data/song-chords-auto.json  { "songs": [ {title, artist, chords, capo, difficulty, url, site} ] }

Progress is saved to tools/song-chords-auto.work.json while running, so the script can
stop and continue later; the app's file is written only at the end.

Run:  python3 tools/fetch_chords.py            (all songs)
      python3 tools/fetch_chords.py --limit 10 (test on 10 songs)
"""

import html
import json
import re
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LINKS = ROOT / "data" / "song-links.json"
MANUAL = ROOT / "data" / "song-chords.json"
OUT = ROOT / "data" / "song-chords-auto.json"
WORK = ROOT / "tools" / "song-chords-auto.work.json"

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
                  "(KHTML, like Gecko) Chrome/124 Safari/537.36"
}
PAUSE = 1.0  # seconds between requests - be polite to the websites

# Chords a beginner plays without a barre ("open" chords).
OPEN_CHORDS = {
    "C", "D", "E", "G", "A", "Am", "Em", "Dm",
    "A7", "B7", "C7", "D7", "E7", "G7", "Am7", "Em7", "Dm7", "Cmaj7", "Fmaj7", "Gmaj7",
    "Cadd9", "Dsus2", "Dsus4", "Asus2", "Asus4", "Esus4", "Gsus4", "E5", "A5", "D5",
}
# A real chord name: root + optional quality/numbers + optional bass note. ('Come' is NOT a chord.)
CHORD_RE = re.compile(
    r"^[A-G][#b]?(?:m|maj|min|dim|aug|sus|add|M|\+|°)*\d*"
    r"(?:(?:sus|add|maj|b|#|\+|-)?\d+)*\+?(?:/[A-G][#b]?)?$")


def basic(chord):
    """Beginner version of a chord: 'Am7'->'Am', 'D9'->'D', 'F#m/C#'->'F#m', 'Ebdim7'->'Ebdim'."""
    m = re.match(r"^([A-G][#b]?)(.*)$", chord.split("/")[0])
    root, rest = m.group(1), m.group(2)
    if rest.startswith(("dim", "°")):
        return root + "dim"
    if rest.startswith("m") and not rest.startswith("maj"):
        return root + "m"
    return root


def fetch(url):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.read().decode("utf-8", "ignore")


def unique(chords):
    """Keep order of first appearance, remove repeats and non-chords."""
    out = []
    for c in chords:
        c = html.unescape(c).strip()
        if CHORD_RE.match(c) and c not in out:
            out.append(c)
    return out


def chords_from_tab4u(page):
    chords = re.findall(r'class="c_C">(.*?)</span>', page)
    capo = re.search(r"קאפו\s*(?:על\s*)?(\d+)|[Cc]apo\s*(\d+)", page)
    return unique(chords), int(next(g for g in capo.groups() if g)) if capo else 0


def chords_from_ug(page):
    m = re.search(r'class="js-store" data-content="([^"]+)"', page)
    if not m:
        return [], 0
    tab = json.loads(html.unescape(m.group(1)))["store"]["page"]["data"]["tab_view"]
    content = tab.get("wiki_tab", {}).get("content", "")
    capo = (tab.get("meta") or {}).get("capo") or 0
    return unique(re.findall(r"\[ch\](.*?)\[/ch\]", content)), int(capo)


def difficulty(chords):
    """Based on the BASIC chords: easy = only open chords (max 5) · hard = many chords or
    3+ barre chords · else medium."""
    simple = {basic(c) for c in chords}
    barre = [c for c in simple if c not in OPEN_CHORDS]
    if not barre and len(simple) <= 5:
        return "easy"
    if len(simple) > 8 or len(barre) >= 3:
        return "hard"
    return "medium"


def main():
    limit = int(sys.argv[sys.argv.index("--limit") + 1]) if "--limit" in sys.argv else None
    links = json.loads(LINKS.read_text())
    manual = {s["title"] + "|" + s["artist"] for s in json.loads(MANUAL.read_text())["songs"]}

    done = {}
    for f in (OUT, WORK):
        if f.exists():
            for s in json.loads(f.read_text())["songs"]:
                done[s["title"] + "|" + s["artist"]] = s

    todo = [(k, v) for k, v in links.items() if v.get("url") and k not in manual and k not in done]
    if limit:
        todo = todo[:limit]
    print(f"{len(todo)} songs to read")

    for i, (key, link) in enumerate(todo, 1):
        title, artist = key.split("|", 1)
        try:
            page = fetch(link["url"])
            chords, capo = chords_from_tab4u(page) if link["site"] == "Tab4u" else chords_from_ug(page)
        except Exception as e:  # network error etc. - skip, try again next run
            print(f"  ! error for {title}: {e}")
            time.sleep(PAUSE)
            continue
        time.sleep(PAUSE)
        if not chords:
            print(f"[{i}/{len(todo)}] no chords on page   {title} – {artist}")
            continue
        done[key] = {"title": title, "artist": artist, "chords": chords, "capo": capo,
                     "difficulty": difficulty(chords), "url": link["url"], "site": link["site"],
                     "source": "auto"}
        WORK.write_text(json.dumps({"songs": list(done.values())}, ensure_ascii=False, indent=1))
        print(f"[{i}/{len(todo)}] {difficulty(chords):<6} {title} – {artist}: {' '.join(chords)}")

    OUT.write_text(json.dumps({"_about": "Chord NAMES only (no lyrics), read automatically from the "
                               "linked Tab4u / Ultimate Guitar page. Private use only.",
                               "songs": list(done.values())}, ensure_ascii=False, indent=1))
    if WORK.exists():
        WORK.unlink()
    print(f"\nDone. {len(done)} songs with chords in {OUT.name}")


if __name__ == "__main__":
    main()
