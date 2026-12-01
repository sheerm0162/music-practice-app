"""Lists 5 (#197): 1,000 more Hebrew + 1,000 more English songs that are in none of our lists yet.
Hebrew: Tab4u categories sorted by views (the same as #178), the songs after the ones we already took.
English: Spotify's all-time daily chart totals for the US + UK (kworb.net, robots allow), by streams; rap skipped.
Only song + artist names are kept. Writes data/imports/popular-hebrew-5.csv + popular-all-5.csv.
Run: python3 tools/more_lists.py [--count 1000]
"""
import html
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from top_guitar import HEB, ROOT, TAB4U_CATS, get, norm, ours, tab4u_cat, title_only, turns, write  # noqa: E402
from find_more import RAP  # noqa: E402

COUNT = int(sys.argv[sys.argv.index("--count") + 1]) if "--count" in sys.argv else 1000
DONE = ["popular/top-guitar-hebrew.csv", "popular/top-guitar-english.csv",
        "imports/top-guitar-hebrew-new.csv", "imports/top-guitar-english-new.csv"]


def read(path):
    f = ROOT / "data" / path
    if not f.exists():
        return []
    import csv
    rows = csv.reader(f.open(encoding="utf-8-sig"))
    next(rows, None)
    return [(r[0], r[1]) for r in rows if len(r) >= 2]


def kworb(country):
    page = get(f"https://kworb.net/spotify/country/{country}_daily_totals.html", 3)
    out = []
    for a, t in re.findall(r'<td class="text mp"><div><a href="[^"]*">(.*?)</a> - <a href="[^"]*">(.*?)</a></div></td>', page):
        out.append((html.unescape(t).strip(), html.unescape(a).strip()))
    return out


def fresh(rows, have, titles, n, keep=lambda s: True):
    out, seen = [], set()
    for s in rows:
        k = norm(*s)
        if k in have or k in seen or norm(s[0], "")[:-1] in titles or not keep(s):
            continue
        seen.add(k)
        out.append(s)
        if len(out) >= n:
            break
    return out


def main():
    have = ours() | {norm(*s) for p in DONE for s in read(p)}
    titles = title_only(have)
    t4u = turns([tab4u_cat(c, pages=20) for c in TAB4U_CATS])  # deeper than #178's 8 pages – 8 gave only 680 new
    hebrew = fresh([s for s in t4u if HEB.search(s[0] + s[1])], have, titles, COUNT)
    eng_rows = turns([kworb("us"), kworb("gb")])
    english = fresh(eng_rows, have, titles, COUNT,
                    lambda s: not HEB.search(s[0] + s[1]) and s[1].split(",")[0].strip().lower() not in RAP)
    write(ROOT / "data" / "imports" / "popular-hebrew-5.csv", hebrew)
    write(ROOT / "data" / "imports" / "popular-all-5.csv", english)
    print(f"Tab4u rows {len(t4u)} → Hebrew new {len(hebrew)} · US+UK rows {len(eng_rows)} → English new {len(english)}", flush=True)


if __name__ == "__main__":
    main()
