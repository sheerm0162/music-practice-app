"""
Second search for songs Tab4u didn't have (#169). Link + chord NAMES only (no lyrics) → data/shared-chords.json.

English songs: Chordie, then Chords-and-tabs.net. Both allow programs to search (robots.txt) and their terms
don't forbid it. Test 1 Dec: 7 of 20 found (70% of pop songs). Neither page can open inside the app (frame
blocked) → the app shows the chord names + an "Open on …" link.
  - Chordie: the link is the CHORD SHEET itself (/source-songs/…), and the chords are read from that same sheet.
  - Rap artists are skipped (almost never played on guitar). Results with fewer than 3 chords are skipped.
Hebrew songs: a year at the end of the title ("זרה 2026" → "זרה") is removed and Tab4u is searched again.

Polite: one request at a time, 10 s apart, an honest name, STOPS at the first sign of a block.
Run:  python3 tools/find_more.py              (lists 1–3)
      python3 tools/find_more.py --limit 5    (test)
Songs already tried are skipped (tools/find-more.work.json) → safe to stop and run again.
"""
import html
import json
import re
import unicodedata
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

import fetch_chords
import find_links

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "shared-chords.json"
WORK = ROOT / "tools" / "find-more.work.json"
LISTS = [ROOT / "data" / "imports" / f for f in ("popular-all.csv", "popular-all-2.csv", "popular-all-3.csv")]
UA = {"User-Agent": "GuitarPracticeTool/0.6 (personal learning project)"}


def flag(name, default):
    return type(default)(sys.argv[sys.argv.index(name) + 1]) if name in sys.argv else default


PAUSE = flag("--pause", 10.0)
LIMIT = flag("--limit", 0)
FILES = [Path(a) for a in sys.argv[1:] if a.endswith(".csv") and not a.startswith("tools/")] or LISTS
MIN_CHORDS = 3  # (#228) or fewer chords written >= MIN_MARKS times (a whole 1–2 chord song)
MIN_MARKS = 8
# Separate files for a 2nd run at the same time (#170): --out data/x.json --work tools/x.work.json
OUT = ROOT / flag("--out", "") if "--out" in sys.argv else OUT
WORK = ROOT / flag("--work", "") if "--work" in sys.argv else WORK

# Rap / hip-hop artists – songs without a guitar part, not worth a request
RAP = {"drake", "kanye west", "ye", "eminem", "travis scott", "kendrick lamar", "juice wrld", "j. cole", "tyler, the creator",
       "future", "21 savage", "lil baby", "lil uzi vert", "playboi carti", "xxxtentacion", "lil wayne", "nicki minaj",
       "metro boomin", "don toliver", "pop smoke", "a$ap rocky", "young thug", "gunna", "cardi b", "jack harlow",
       "polo g", "roddy ricch", "dababy", "nav", "offset", "quavo", "migos", "ken carson", "yeat", "central cee",
       "lil tecca", "trippie redd", "50 cent", "snoop dogg", "dr. dre", "jay-z", "tory lanez", "lil durk",
       "youngboy never broke again", "kodak black", "rod wave", "chief keef", "lil peep", "denzel curry", "jid",
       "sleepy hallow", "fivio foreign", "lil nas x", "blocboy jb", "kid cudi", "mac miller", "a boogie wit da hoodie",
       "moneybagg yo", "nle choppa", "lil mosey", "tyga", "big sean", "pusha t", "rick ross", "meek mill", "baby keem"}

# Version words that sites don't use: 'Innocent (Taylor's Version)', 'The Chain - 2004 Remaster', 'Slow Dancing (Piano Ver.)'
EXTRA = re.compile(r"\s*\((?:taylor['’]s version|from the vault|[^)]*\bver(?:sion|\.)|[^)]*remaster(?:ed)?)\)"
                   r"|\s+-\s+(?:\d{4}\s+)?(?:remaster(?:ed)?|single version|radio edit|[^-]*\bver(?:sion|\.)).*$", re.I)
YEAR = re.compile(r"\s*(?:-\s*)?(?:גרסת\s*)?(?:19|20)\d\d\s*$")


class Blocked(Exception):
    pass


def get(url, data=None):
    time.sleep(PAUSE)
    req = urllib.request.Request(url, headers=UA, data=data)
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            page = r.read().decode("utf-8", "ignore")
    except urllib.error.HTTPError as e:
        if e.code in (403, 429, 503):
            raise Blocked(f"HTTP {e.code} at {url}")
        if e.code == 404:
            return ""
        raise
    if re.search(r"Just a moment|cf-chl|Access denied|unusual traffic", page[:20000], re.I):
        raise Blocked("a bot check at " + url)
    return page


# Chordie lists every artist; 0.8 let 'BTS' match 'Bush' (#181) → stricter here
CHORDIE_ARTIST_MIN = 0.9


def chordie(title, artist):
    """Chordie: the matching search result → its chord sheet (/source-songs/…) → chords from that sheet."""
    page = get("https://www.chordie.com/search/?query=" + urllib.parse.quote_plus(find_links.clean_title(title)))
    for href, t, a in re.findall(r'class="search-result-title search-result-song-link" href="(/source-songs/\d+/)"[^>]*>'
                                 r'\s*<span id="[^"]*">(.*?)</span>\s*<span class="search-result-artist">(.*?)</span>', page, re.S):
        if find_links.titles_match(title, html.unescape(t)) and find_links.artist_score(artist, html.unescape(a)) >= CHORDIE_ARTIST_MIN:
            url = "https://www.chordie.com" + href
            marks = re.findall(r'<span class="chord">(.*?)</span>', get(url))
            chords = fetch_chords.unique(marks)
            if len(chords) >= MIN_CHORDS or (chords and len(marks) >= MIN_MARKS):  # (#228)
                return {"site": "Chordie", "url": url, "chords": chords, "capo": 0}
            return None  # the best match is too thin – don't guess another version
    return None


def slug(s):
    # (#209) accents → plain letters first: "Beyoncé" was "beyonc", so beyonce-halo never matched
    s = "".join(c for c in unicodedata.normalize("NFD", s) if not unicodedata.combining(c))
    s = re.sub(r"['’`]", "", s)  # (#215) "Don't" → dont: the sites drop apostrophes ("taylor-swift-dont-blame-me")
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def chords_and_tabs(title, artist):
    """Chords-and-tabs: search → a link named '<artist>-<title>' → chords from that page (<sup>/<b> in the song)."""
    q = find_links.clean_title(title)
    page = get("https://www.chords-and-tabs.net/songs/search/" + urllib.parse.quote_plus(re.sub(r"['’`]", "", q)))  # (#215)
    a1, t1 = slug(find_links.artist_parts(artist)[0]), slug(q)
    names = {a1, slug(re.sub(r"\s*&\s*", " and ", artist))}  # (#215) 'Jack & Jack' → jack-and-jack
    for href in dict.fromkeys(re.findall(r'href="(/song/name/[^"]+)"', page)):
        name = href.rsplit("/", 1)[1]
        if any(name.startswith(a + "-") and re.sub(r"-\d+$", "", name[len(a) + 1:]) == t1 for a in names):
            url = "https://www.chords-and-tabs.net" + href
            body = " ".join(re.findall(r'<div class="song">(.*?)</div>', get(url), re.S))
            marks = re.findall(r"<(?:sup|b)>(.*?)</(?:sup|b)>", body)
            chords = fetch_chords.unique(marks)
            if len(chords) >= MIN_CHORDS or (chords and len(marks) >= MIN_MARKS):  # (#228)
                return {"site": "Chords-and-tabs", "url": url, "chords": chords, "capo": 0}
    return None


def tab4u_without_year(title, artist):
    plain = YEAR.sub("", title)
    if plain == title:
        return None
    time.sleep(PAUSE)
    link = find_links.search_tab4u(plain, artist)
    if not link:
        return None
    chords, capo = fetch_chords.chords_from_tab4u(get(link["url"]))
    return {"site": "Tab4u", "url": link["url"], "chords": chords, "capo": capo} if len(chords) >= MIN_CHORDS else None


def find(s):
    title, artist = s["title"], s["artist"]
    if re.search(r"[֐-׿]", title + artist):
        return tab4u_without_year(title, artist)
    if find_links.artist_parts(artist)[0].strip().lower() in RAP:
        return None
    clean = EXTRA.sub("", title).strip() or title
    return chordie(clean, artist) or chords_and_tabs(clean, artist)


def main():
    songs = json.loads(OUT.read_text())["songs"] if OUT.exists() else []
    tried = set(json.loads(WORK.read_text())) if WORK.exists() else set()
    todo, seen = [], set()
    for f in FILES:
        r = subprocess.run(["node", str(ROOT / "tools" / "find_missing.mjs"), str(f)], capture_output=True, text=True, check=True)
        for s in json.loads(r.stdout):
            key = s["title"] + "|" + s["artist"]
            if key not in tried and key not in seen:
                seen.add(key)
                todo.append(s)
    if LIMIT:
        todo = todo[:LIMIT]
    print(f"{len(todo)} songs to try ({PAUSE:.0f} s between requests)", flush=True)
    found = errors = 0
    for i, s in enumerate(todo, 1):
        key = s["title"] + "|" + s["artist"]
        try:
            hit = find(s)
            if hit:
                songs.append({**s, "chords": hit["chords"], "capo": hit["capo"], "difficulty": fetch_chords.difficulty(hit["chords"]),
                              "url": hit["url"], "site": hit["site"], "source": "auto"})
                found += 1
                print(f"[{i}/{len(todo)}] {s['title']} – {s['artist']} -> {hit['site']}: {' '.join(hit['chords'][:8])}", flush=True)
            tried.add(key)
            errors = 0
        except Blocked as e:
            print(f"STOPPED at [{i}/{len(todo)}]: {e}. Not working around it.", flush=True)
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
    print(f"Done. Found {found}. {len(songs)} songs in {OUT.name}", flush=True)


if __name__ == "__main__":
    main()
