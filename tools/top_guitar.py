"""Most-played guitar songs (#178) – to find popular songs missing from our lists.
Hebrew: Tab4u categories sorted by views ("הנצפים ביותר"), taken in turns by rank. English: Chordie's ranked top lists
+ the English songs in those Tab4u lists. Only song + artist names are kept (no lyrics, no chords).
Writes data/popular/top-guitar-{hebrew,english}.csv (all) and data/imports/top-guitar-{hebrew,english}-new.csv (not in our lists).
Run: python3 tools/top_guitar.py [--max 2000]
"""
import csv
import html
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = {"User-Agent": "GuitarPracticeTool/0.6 (personal learning project)"}
MAX = int(sys.argv[sys.argv.index("--max") + 1]) if "--max" in sys.argv else 2000
# (Sheer, 2 Dec) top 10,000: more pages per category (100 songs a page); files get a "-10000" ending so the 2,000 lists stay
PAGES = max(8, MAX // 300)
TAG = "" if MAX == 2000 else f"-{MAX}"
HEB = re.compile(r"[֐-׿]")
# זמר עברי, רוק ישראלי, מזרחי, שירים מוכרים, ים תיכוני, קלים לגיטרה, מרגשים, אהבה, מדורות, להקות צבאיות, אירוויזיון
TAB4U_CATS = [117, 118, 21, 12, 34, 123, 50, 3, 56, 23, 5]
CHORDIE_CATS = ["Rock", "Blues", "Absolute Beginner", "Country & Western"]
LISTS = ["popular-all.csv", "popular-all-2.csv", "popular-all-3.csv", "popular-all-4.csv", "popular-hebrew-4.csv",
         "My Apple Music Library.csv", "requests.csv"]


def get(url, pause):
    time.sleep(pause)
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        page = r.read().decode("utf-8", "ignore")
    if re.search(r"Just a moment|cf-chl|Access denied|unusual traffic", page[:20000], re.I):
        raise SystemExit("bot check at " + url + " – stopping")
    return page


def tab4u_cat(cat, pages=8):
    out = []
    for p in range(pages):
        page = get(f"https://www.tab4u.com/resultsSimple?tab=songs&q=&cat={cat}&n=100&sort=views&s={p * 100}", 5)
        new = 0
        for href in dict.fromkeys(re.findall(r'href="(tabs/songs/[^"]+)"', page)):
            m = re.match(r"\d+_(.+?)_-_(.+)\.html$", html.unescape(urllib.parse.unquote(href.rsplit("/", 1)[-1])))
            if m and (m[2], m[1]) not in out:
                out.append((m[2].replace("_", " ").strip(), m[1].replace("_", " ").strip()))
                new += 1
        if new < 50:
            break
    return out


def chordie_cat(cat):
    out = []
    for p in range(1, 41):
        page = get("https://www.chordie.com/topsongs.php?" + urllib.parse.urlencode({"cat": cat, "page": p}), 10)
        rows = re.findall(r'class="discovery-song-label" href="/source-songs/\d+/">([\s\S]*?)<span class="discovery-song-artist">([\s\S]*?)</span>', page)
        out += [(html.unescape(t).strip(), html.unescape(a).strip()) for t, a in rows]
        if not rows or 'rel="next"' not in page:
            break
    return out


def turns(lists):
    """Rank 1 of every list, then rank 2 ... – no repeats."""
    seen, out = set(), []
    for i in range(max(map(len, lists), default=0)):
        for lst in lists:
            if i < len(lst) and norm(*lst[i]) not in seen:
                seen.add(norm(*lst[i]))
                out.append(lst[i])
    return out


def norm(t, a):
    n = lambda x: re.sub(r"[^a-z0-9֐-׿]", "", re.sub(r"\(.*?\)|\[.*?\]|\s-\s.*$", "", x).lower())
    return n(t) + "|" + n(a)


def ours():
    have = set()
    for name in LISTS:
        f = ROOT / "data" / "imports" / name
        if f.exists():
            rows = csv.reader(f.open(encoding="utf-8-sig"))
            next(rows, None)
            have |= {norm(r[0], r[1]) for r in rows if len(r) >= 2}
    return have


def title_only(have):
    """Our titles alone, to catch the same song under another artist spelling ('Eyal Golan' / 'אייל גולן')."""
    return {h.split("|")[0] for h in have}


def write(path, rows):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["Track name", "Artist name"])
        w.writerows(rows)


def main():
    t4u = [tab4u_cat(c, PAGES) for c in TAB4U_CATS]
    print("Tab4u:", [len(x) for x in t4u], flush=True)
    cho = [chordie_cat(c) for c in CHORDIE_CATS]
    print("Chordie:", [len(x) for x in cho], flush=True)
    t4u_all = turns(t4u)
    hebrew = [s for s in t4u_all if HEB.search(s[0] + s[1])][:MAX]
    english = turns(cho + [[s for s in t4u_all if not HEB.search(s[0] + s[1])]])[:MAX]
    have = ours()
    titles = title_only(have)
    for name, rows in (("hebrew", hebrew), ("english", english)):
        new = [s for s in rows if norm(*s) not in have and norm(s[0], "")[:-1] not in titles]
        write(ROOT / "data" / "popular" / f"top-guitar-{name}{TAG}.csv", rows)
        write(ROOT / "data" / "imports" / f"top-guitar-{name}{TAG}-new.csv", new)
        print(f"{name}: {len(rows)} top songs, {len(new)} not in our lists", flush=True)


if __name__ == "__main__":
    main()
