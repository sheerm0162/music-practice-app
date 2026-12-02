"""Search again the "Yes / Maybe playable" songs that never had a fair search (Sheer, 2 Dec):
1. Rap artists that do have guitar songs (XXXTENTACION, Mac Miller, Lil Nas X…) – find_more.py skips all rap.
2. Titles with extra words the sites don't use ('- Prod. By Triangle', '- Live', '(עם מרגי)') – searched by the clean
   "Search title", but saved under the ORIGINAL title + artist so the app matches it to the playlist song.
Input: the songs-guitar-possible.csv file (Guitar, Language, Song, Artist, Search title, …, Status, …).
Output: data/shared-chords-6.json (merge with tools/merge_chords.py). Tried songs: tools/find-yes-maybe.work.json.
Run: python3 tools/find_yes_maybe.py <csv> [--pause 12]. Stops if a site blocks us – never works around it.
"""
import csv
import json
import re
import sys
import time
from pathlib import Path

import fetch_chords
import find_links
import find_missing
import find_more

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "shared-chords-6.json"
WORK = ROOT / "tools" / "find-yes-maybe.work.json"
PAUSE = float(sys.argv[sys.argv.index("--pause") + 1]) if "--pause" in sys.argv else 12.0
find_more.PAUSE = find_missing.PAUSE = PAUSE
HEBREW = re.compile(r"[֐-׿]")


def have():
    keys = set()
    for f in ["shared-chords.json", "shared-chords-5.json", "song-chords.json"]:
        p = ROOT / "data" / f
        if p.exists():
            keys |= {s["title"] + "|" + s["artist"] for s in json.loads(p.read_text())["songs"]}
    return keys


def main():
    rows = list(csv.DictReader(open(sys.argv[1], encoding="utf-8-sig")))
    songs = json.loads(OUT.read_text())["songs"] if OUT.exists() else []
    tried = set(json.loads(WORK.read_text())) if WORK.exists() else set()
    done = have() | {s["title"] + "|" + s["artist"] for s in songs}
    apos = re.compile(r"['’`]")  # (#215) apostrophe titles never matched on Chords-and-tabs before the fix
    todo = [r for r in rows if (r["Status"].startswith("Rap") or (r["Search title"] and r["Search title"] != r["Song"])
                                or (r["Language"] == "English" and apos.search(r["Search title"] or r["Song"]))
                                or (r["Language"] == "English" and r["Status"] == "Not found"))
            and r["Song"] + "|" + r["Artist"] not in done | tried]
    print(f"{len(todo)} songs to try ({PAUSE:.0f} s between requests)", flush=True)
    found = 0
    for i, r in enumerate(todo, 1):
        title, artist, q = r["Song"], r["Artist"], r["Search title"] or r["Song"]
        key = title + "|" + artist
        try:
            if HEBREW.search(q + artist):
                f = find_missing.find(q, artist)
                hit = f and {"chords": f[0], "capo": f[1], "url": f[2], "site": "Tab4u"}
            else:
                clean = find_more.EXTRA.sub("", q).strip() or q
                # (#215) Chordie already said no to the "Not found" songs → Chords-and-tabs only (it found 8 of 12 in a hand check)
                hit = (find_more.chordie(clean, artist) if r["Status"].startswith("Rap") else None) or find_more.chords_and_tabs(clean, artist)
        except find_more.Blocked as e:
            print(f"STOPPED at [{i}/{len(todo)}]: {e}. Not working around it.", flush=True)
            break
        except Exception as e:  # one bad page – go on
            print("  ! ", title, e, flush=True)
            time.sleep(PAUSE)
            continue
        if hit:
            songs.append({"title": title, "artist": artist, "chords": hit["chords"], "capo": hit["capo"],
                          "difficulty": fetch_chords.difficulty(hit["chords"]), "url": hit["url"], "site": hit["site"], "source": "auto"})
            found += 1
            print(f"[{i}/{len(todo)}] {title} – {artist} (searched: {q}) -> {hit['site']}: {' '.join(hit['chords'][:8])}", flush=True)
        tried.add(key)
        OUT.write_text(json.dumps({"_about": "Chord NAMES only (no lyrics) + link, for other users' songs.", "songs": songs}, ensure_ascii=False, indent=1))
        WORK.write_text(json.dumps(sorted(tried), ensure_ascii=False))
    print(f"Done. Found {found}. {len(songs)} songs in {OUT.name}", flush=True)


if __name__ == "__main__":
    main()
