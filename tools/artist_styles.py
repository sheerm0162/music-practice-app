"""Artist style tags from MusicBrainz (decision #49 – more guitar marks, step 1).

MusicBrainz = free, open music database (no key). Rules: max 1 request per second + a User-Agent.
For every artist in my playlist: search by name, take the result only if the name matches exactly,
keep its community tags ("hard rock", "bossa nova", ...).

Progress → tools/artist-styles.work.json (can stop + continue). Result → data/artist-styles.json
Run: python3 tools/artist_styles.py
"""
import json
import os
import re
import time
import unicodedata
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLAYLIST = os.path.join(ROOT, "data", "playlist.txt")
WORK = os.path.join(ROOT, "tools", "artist-styles.work.json")
OUT = os.path.join(ROOT, "data", "artist-styles.json")
UA = "GuitarPracticeTool/0.6 (personal learning project)"


def artists_in_playlist():
    with open(PLAYLIST, encoding="utf-8", newline="") as f:
        lines = [l for l in re.split(r"\r\n|\r|\n", f.read()) if l.strip()]
    header = lines[0].split("\t")
    a = header.index("Artist")
    names = set()
    for line in lines[1:]:
        cols = line.split("\t")
        if a < len(cols) and cols[a].strip():
            names.update(split_artists(cols[a]))
    return sorted(names)


def split_artists(text):
    # "A & B", "A, B & C", "A feat. B", "A x B" → each artist
    parts = re.split(r"\s*(?:,|&|\bfeat\.?|\bft\.?|\bx\b|\bwith\b)\s*", text, flags=re.I)
    return [p.strip() for p in parts if p.strip()]


def norm(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode() or s
    return re.sub(r"[^a-z0-9֐-׿]", "", re.sub(r"^the ", "", s.lower()))


def search(name):
    url = "https://musicbrainz.org/ws/2/artist/?" + urllib.parse.urlencode({"query": f'artist:"{name}" OR alias:"{name}"', "fmt": "json", "limit": 8})
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=20) as r:
        data = json.load(r)
    for art in data.get("artists", []):
        names = [art.get("name", ""), art.get("sort-name", "")] + [x.get("name", "") for x in art.get("aliases", []) or []]
        if any(norm(n) == norm(name) for n in names if n):
            tags = sorted(((t["name"], t.get("count", 0)) for t in art.get("tags", []) or []), key=lambda t: -t[1])
            return {"mbid": art["id"], "name": art.get("name"), "country": art.get("country"), "tags": tags}
    return None


def artists_to_check():
    """Only the artists we need: songs with an AI mark (data/guitar-ai-check.json) – to confirm "likely" marks.
    (MusicBrainz is slow for us – the whole playlist would take over an hour.)  --all = every artist."""
    import sys
    if "--all" in sys.argv:
        return artists_in_playlist()
    ai = json.load(open(os.path.join(ROOT, "data", "guitar-ai-check.json"), encoding="utf-8"))
    names = set()
    for key in ai:
        names.update(split_artists(key.split("|")[1]))
    return sorted(names)


def main():
    work = json.load(open(WORK, encoding="utf-8")) if os.path.exists(WORK) else {}
    todo = [a for a in artists_to_check() if a not in work]
    print(f"{len(work)} done, {len(todo)} to go")
    for i, name in enumerate(todo, 1):
        for attempt in range(8):
            try:
                work[name] = search(name)
                break
            except Exception as e:  # rate limit / network → wait and retry
                print("  retry", name, e)
                time.sleep(2 + 2 * attempt)
        time.sleep(2.5)  # MusicBrainz rule: max 1 request per second
        if i % 10 == 0:
            json.dump(work, open(WORK, "w", encoding="utf-8"), ensure_ascii=False)
            print(f"  {i}/{len(todo)}")
    json.dump(work, open(WORK, "w", encoding="utf-8"), ensure_ascii=False)
    found = {k: v for k, v in work.items() if v}
    json.dump(found, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    with_tags = sum(1 for v in found.values() if v["tags"])
    print(f"Done: {len(found)}/{len(work)} artists found, {with_tags} with style tags → {OUT}")


if __name__ == "__main__":
    main()
