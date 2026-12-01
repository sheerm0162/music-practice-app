"""Find chords for missing songs through the artist's page on Tab4u (#177).
1. Artist pages: each artist's Tab4u song list is read once and matched to ALL their missing songs (loose name match,
   so spelling differences and English-letter titles like 'Im Mutar Lachlom' still match).
2. English -> Hebrew artist names: 'eyal golan' -> 'אייל גולן', learned from songs we already found on Tab4u
   (the Tab4u link has the Hebrew artist name), plus known Tab4u artists that sound the same.
3. Cleaner titles: 'live', 'feat.', 'remix', 'acoustic', '- Pt. 1' ... are removed before matching.
Missing = songs in the lists (data/imports/*.csv) without chords in shared-chords.json / shared-chords-4.json.
Output: data/shared-chords-artist.json (merge with tools/merge_chords.py). Artists tried: tools/find-by-artist.work.json.
Run: python3 tools/find_by_artist.py [--pause 10] [--limit N artists]
Stops on 5 errors in a row (the site may be blocking us).
"""
import csv
import json
import re
import sys
import time
from collections import defaultdict
from pathlib import Path

import fetch_chords
import find_links as fl
from find_more import RAP

ROOT = Path(__file__).resolve().parent.parent
LISTS = ["popular-all.csv", "popular-all-2.csv", "popular-all-3.csv", "popular-all-4.csv", "popular-hebrew-4.csv",
         "My Apple Music Library.csv", "requests.csv"]
LIBRARY = [ROOT / "data" / "shared-chords.json", ROOT / "data" / "shared-chords-4.json"]


def flag(name, default):
    return type(default)(sys.argv[sys.argv.index(name) + 1]) if name in sys.argv else default


PAUSE = flag("--pause", 10)
LIMIT = flag("--limit", 0)
OUT = ROOT / flag("--out", "data/shared-chords-artist.json")
WORK = ROOT / flag("--work", "tools/find-by-artist.work.json")
UA = {"User-Agent": "GuitarPracticeTool/0.6 (personal learning project)"}
fl.HEADERS = fetch_chords.HEADERS = UA
fl.PAUSE = PAUSE
HEB = re.compile(r"[֐-׿]")
# 3. Extra words to drop (clean_title already drops (...) [...] ' - ...' and Hebrew 'live')
EXTRA = re.compile(r"\b(?:feat\.?|ft\.?)\s.*$|\b(?:live|acoustic|remix|remaster(?:ed)?|radio edit|version|pt\.?\s*\d+|part\s*\d+)\b"
                   r"|גרסה אקוסטית|אקוסטי|רמיקס|גרסת\s+\S+", re.I)


def clean(title):
    t = EXTRA.sub(" ", fl.clean_title(title) or title)
    return re.sub(r"\s+", " ", t).strip(" -,&") or title


def key(t, a):
    return t.strip().lower() + "|" + a.strip().lower()


def library():
    songs = []
    for f in LIBRARY:
        if f.exists():
            d = json.loads(f.read_text())
            songs += d["songs"] if isinstance(d, dict) else d
    return [s for s in songs if s.get("chords")]


def missing(have):
    out = {}
    for name in LISTS:
        f = ROOT / "data" / "imports" / name
        if not f.exists():
            continue
        rows = csv.reader(f.open(encoding="utf-8-sig"))
        next(rows, None)
        for r in rows:
            if len(r) >= 2 and r[0].strip() and key(r[0], r[1]) not in have:
                out.setdefault(key(r[0], r[1]), {"title": r[0].strip(), "artist": r[1].strip()})
    return list(out.values())


def name_map(songs):
    """2. Playlist artist -> Tab4u artist names (most songs first), from the Tab4u links we already have."""
    seen = defaultdict(lambda: defaultdict(int))
    known_url = {}
    for s in songs:
        if s.get("site") == "Tab4u" and s.get("url"):
            names = fl.tab4u_names_from_url(s["url"])
            if names:
                seen[s["artist"].strip().lower()][names[0]] += 1
                known_url.setdefault(names[0], s["url"])
    return {a: sorted(n, key=n.get, reverse=True) for a, n in seen.items()}, known_url


def tab4u_names(artist, names, known_url):
    """Up to 2 Tab4u names for this artist. Learned names are split into single artists ('אייל גולן וזוהר ארגוב' ->
    'אייל גולן'); one that sounds like the artist comes first (a cover's original artist only if nothing else)."""
    learned = list(names.get(artist.lower(), []))
    for part in fl.artist_parts(artist):
        learned += names.get(part.lower(), [])
    parts = list(dict.fromkeys(p for n in learned for p in fl.artist_parts(n)))
    sounds = [p for p in parts if fl.artist_score(artist, p) >= fl.ARTIST_MIN]
    if not sounds:
        sounds = sorted((n for n in known_url if fl.artist_score(artist, n) >= fl.ARTIST_MIN and len(fl.artist_parts(n)) == 1),
                        key=lambda n: -fl.artist_score(artist, n))[:1]
    # + the full Tab4u names that include one of them ("נצ'י נצ' (רביד פלוטניק)"), never another artist alone
    full = [n for n in learned if any(p in fl.artist_parts(n) for p in sounds)]
    out = sounds + full + fl.artist_parts(artist)
    return list(dict.fromkeys(out))[:3]


def translit_score(a, b):
    """'Im Mutar Lachlom' vs 'אם מותר לחלום': English 'ch'/'kh' is often ח, which the sound skeleton drops."""
    if bool(HEB.search(a)) == bool(HEB.search(b)):
        return 0.0
    latin, heb = (a, b) if HEB.search(b) else (b, a)
    sh = fl.skeleton(heb)
    if len(sh) < 4:
        return 0.0
    variants = {latin, re.sub(r"ch|kh", "", latin, flags=re.I), re.sub(r"ch|kh", "h", latin, flags=re.I)}
    return max(fl.difflib.SequenceMatcher(None, fl.skeleton(v), sh).ratio() for v in variants)


PAGES = {}  # Tab4u name -> all its songs


def artist_songs(name, known_url=None):
    """All songs of a Tab4u artist. The page shows 40 songs; the next ones are at ?s=40, ?s=80 ... (allowed by robots.txt)."""
    if name in PAGES:
        return PAGES[name]
    songs = []
    base = fl.tab4u_artist_url(name, known_url)
    for s in range(0, 2000, 40) if base else []:
        page = fl.fetch(base if s == 0 else f"{base}?s={s}&sort=views")
        time.sleep(PAUSE)
        more = [(fl.html.unescape(t).strip(), "https://www.tab4u.com/tabs/songs/" + fl.html.unescape(h)) for h, t in re.findall(
            r'href="\.\./songs/([^"]+)"[^>]*>\s*<span class=\'songNameInArtList\'>(.*?)</span>', page)]
        new = [x for x in more if x not in songs]
        songs += new
        if len(more) < 40 or not new:
            break
    PAGES[name] = songs
    return songs


def same_size(a, b):
    """'תחזרי' is not 'תחזרי תחזרי': a name that is only the start of the other must be at least 70% of its length."""
    x, y = sorted((len(fl.norm(fl.clean_title(a) or a)), len(fl.norm(fl.clean_title(b) or b))))
    return y == 0 or x / y >= 0.7


def best_match(title, page_songs):
    """1. The artist's song with the closest name (>= 0.85), or None."""
    tries = list(dict.fromkeys([title, clean(title)] + fl.hebrew_alternatives(clean(title))))
    best = None
    for song, url in page_songs:
        score = max(max(fl.loose_title_score(t, song) if same_size(t, song) else 0, translit_score(t, song)) for t in tries)
        if score >= 0.85 and (best is None or score > best[0]):
            best = (score, song, url)
    return best


def main():
    songs = library()
    have = {key(s["title"], s["artist"]) for s in songs}
    names, known_url = name_map(songs)
    todo = missing(have)
    by_artist = defaultdict(list)
    for s in todo:
        if fl.artist_parts(s["artist"])[0].strip().lower() not in RAP:
            by_artist[s["artist"].lower()].append(s)
    tried = set(json.loads(WORK.read_text())) if WORK.exists() else set()
    found_songs = json.loads(OUT.read_text())["songs"] if OUT.exists() else []
    artists = sorted((a for a in by_artist if a not in tried), key=lambda a: -len(by_artist[a]))
    if LIMIT:
        artists = artists[:LIMIT]
    print(f"{len(todo)} missing songs, {len(artists)} artists to try ({PAUSE} s between requests)", flush=True)
    errors = found = 0
    for i, artist in enumerate(artists, 1):
        try:
            for name in tab4u_names(artist, names, known_url):
                page_songs = artist_songs(name, known_url.get(name))
                if not page_songs:
                    continue
                for s in by_artist[artist]:
                    if any(key(x["title"], x["artist"]) == key(s["title"], s["artist"]) for x in found_songs):
                        continue
                    hit = best_match(s["title"], page_songs)
                    if not hit:
                        continue
                    chords, capo = fetch_chords.chords_from_tab4u(fetch_chords.fetch(hit[2]))
                    time.sleep(PAUSE)
                    if not chords or len(chords) < 3:
                        continue
                    found_songs.append({**s, "chords": list(chords), "capo": capo, "difficulty": fetch_chords.difficulty(chords),
                                        "url": hit[2], "site": "Tab4u", "source": "auto"})
                    found += 1
                    print(f"[{i}/{len(artists)}] {s['title']} – {artist} -> {name}: {hit[1]} | {' '.join(chords[:6])}", flush=True)
                break  # the first name with an artist page is the artist
            tried.add(artist)
            errors = 0
        except Exception as e:
            errors += 1
            print("  ! ", artist, e, flush=True)
            time.sleep(30)
            if errors >= 5:
                print("5 errors in a row - the site may be blocking us, stopping.")
                break
        OUT.write_text(json.dumps({"_about": "Chord NAMES only (no lyrics) + link, for other users' songs.",
                                   "songs": found_songs}, ensure_ascii=False, indent=1))
        WORK.write_text(json.dumps(sorted(tried), ensure_ascii=False))
    print(f"Done. {found} found this run, {len(found_songs)} songs in {OUT.name}")


if __name__ == "__main__":
    main()
