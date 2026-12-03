"""A big English top list (Sheer, 2 Dec): Billboard Year-End Hot 100, 1960–2025, from Wikipedia's API (open data,
song + artist names only). Tab4u's lists have only ~30 English songs and Chordie's ~190.
Order: no. 1 of every year, then no. 2 … (so each decade is covered early). Writes data/popular/top-english-billboard.csv
and data/imports/top-english-missing.json (songs without chords in our library, for a search run).
Run: python3 tools/top_english.py"""
import csv, json, re, subprocess, time, urllib.parse, urllib.request
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
UA = {"User-Agent": "GuitarPracticeTool/0.6 (personal learning project)"}

def wikitext(page):
    url = "https://en.wikipedia.org/w/api.php?" + urllib.parse.urlencode({"action": "parse", "page": page, "prop": "wikitext", "format": "json", "formatversion": 2, "redirects": 1})
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        return json.load(r).get("parse", {}).get("wikitext", "")

def plain(cell):
    cell = re.sub(r"^\s*(?:[a-z-]+=[^|]*\|\s*)+", "", cell)  # table code before the name: 'rowspan=2| ', 'data-sort-value=Flack| '
    cell = re.sub(r"<ref[\s\S]*?(?:/>|</ref>)|\{\{[^{}]*\}\}|<[^>]+>", "", cell)
    cell = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", cell)
    return re.sub(r"\s+", " ", cell.replace('"', "").replace("''", "")).strip()

def year(y):
    rows = []
    for line in wikitext(f"Billboard Year-End Hot 100 singles of {y}").split("\n|-"):
        line = line.strip().lstrip("|").strip()
        line = re.sub(r'^scope="row"\s*\|\s*', "", re.sub(r"<!--[\s\S]*?-->", "", line))  # 2021+: '| scope="row" | 1'
        parts = [p.strip() for p in re.split(r"\s*\|\|\s*|\n\|\s*", line)]
        if len(parts) >= 3 and re.fullmatch(r"\d{1,3}", parts[0]):
            title, artist = plain(parts[1]), plain(parts[2])
            artist = re.sub(r"\s+(?:featuring|feat\.|with)\s.*$", "", artist, flags=re.I)  # main artist
            if title and artist: rows.append((int(parts[0]), title.split(" / ")[0], artist))
    return rows

# Each year is kept in data/popular/billboard/ so a rerun only asks for the missing years. Polite: 6 s between pages;
# "429 Too Many Requests" → wait 10 minutes and go on (Wikipedia asks for this), at most 3 times.
CACHE = ROOT / "data" / "popular" / "billboard"; CACHE.mkdir(parents=True, exist_ok=True)
years, waits = {}, 0
for y in range(1960, 2026):
    f = CACHE / f"{y}.json"
    if f.exists() and json.loads(f.read_text()):
        years[y] = [tuple(r) for r in json.loads(f.read_text())]; continue
    while True:
        try: years[y] = year(y); break
        except Exception as e:
            if "429" in str(e) and waits < 3: waits += 1; print(y, "429 – waiting 10 min", flush=True); time.sleep(600); continue
            print(y, "failed", e, flush=True); years[y] = []; break
    if years[y]: f.write_text(json.dumps(years[y], ensure_ascii=False))
    print(y, len(years[y]), flush=True)
    time.sleep(6)
seen, out = set(), []
for rank in range(1, 101):
    for y in sorted(years):
        for r, t, a in years[y]:
            if r == rank and (t.lower(), a.lower()) not in seen:
                seen.add((t.lower(), a.lower())); out.append({"title": t, "artist": a, "year": y, "rank": r})
p = ROOT / "data" / "popular" / "top-english-billboard.csv"
with p.open("w", newline="") as f:
    w = csv.writer(f); w.writerow(["title", "artist", "year", "rank"]); w.writerows([[s["title"], s["artist"], s["year"], s["rank"]] for s in out])
print(len(out), "songs →", p)
