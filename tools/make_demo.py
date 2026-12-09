"""Build the demo sample (decision #46): ~30 well-known songs from my data → app/src/demo/demo-data.json.

Same 5-file shape as the real data (playlist, manualChords, autoChords, foundLinks, linkFixes),
so the app reads it with the same code. Chord NAMES + links only (no lyrics, no sheets).
Run again after changing the list: python3 tools/make_demo.py
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
OUT = os.path.join(ROOT, "app", "src", "demo", "demo-data.json")

# Only Tab4u songs, so every demo song opens its chord page inside the app (#163).
# Picked for a good demo with the starter chords G C D Em Am:
# some playable now, many 1 chord away (→ "next chord to learn"), some harder.
DEMO = [
    # playable now
    "Shake It Off|Taylor Swift", "Brown Eyed Girl|Van Morrison", "When I Come Around|Green Day", "Where Is The Love?|Black Eyed Peas",
    # 1 chord away
    "Nagha Bashamaim (נגעה בשמים)|Mashina", "Riptide|Vance Joy", "Wish You Were Here|Pink Floyd",
    "Good Riddance (Time of Your Life)|Green Day", "Otherside|Red Hot Chili Peppers", "Live Forever (Remastered)|Oasis",
    "מה את מרגישה|Idan Amedi", "Girls Like You|Maroon 5", "Paparazzi|Lady Gaga",
    "על סבון וחיסכון|Jane Bordeaux", "Centuries|Fall Out Boy",
    # 2 chords away
    "Creep|Radiohead", "Dreams|Fleetwood Mac", "מתי נתנשק|Eviatar Banai", "Let It Be|The Beatles",
    "Paint It, Black|The Rolling Stones", "Eleanor Rigby|The Beatles", "Blank Space|Taylor Swift",
    "Let Her Go|Passenger", "Twist and Shout|The Beatles", "אוהב להיות בבית|Arik Einstein & Miki Gavrielov",
    # harder
    "Chasing Cars|Snow Patrol", "Just the Way You Are|Bruno Mars", "Easy On Me|Adele",
    "Sex On Fire|Kings of Leon", "Believer|Imagine Dragons", "Memories|Maroon 5",
    # (8 Dec) the hand-checked play-along songs ("best version" with feel, demo only)
    "Wonderwall|Oasis", "Stand by Me|Ben E. King",
]

# Songs taken from the hand-checked play-along versions (their chords + capo), not from the chord files
EXTRA = {
    "Wonderwall|Oasis": {"chords": ["Em7", "G", "Dsus4", "A7sus4", "Cadd9"], "capo": 2, "difficulty": "medium", "site": "Tab4u",
                         "url": "https://www.tab4u.com/tabs/songs/3396_Oasis_-_Wonderwall.html"},
    "Stand by Me|Ben E. King": {"chords": ["A", "F#m", "D", "E"], "capo": 0, "difficulty": "medium", "site": "Tab4u",
                                "url": "https://www.tab4u.com/tabs/songs/5496_Ben_E__King_-_Stand_by_Me.html"},
}


def load(name):
    with open(os.path.join(DATA, name), encoding="utf-8") as f:
        return json.load(f)


def main():
    auto = {s["title"] + "|" + s["artist"]: s for s in load("song-chords-auto.json")["songs"]}
    manual = {s["title"] + "|" + s["artist"]: s for s in load("song-chords.json")["songs"]}
    fixes = load("link-fixes.json")
    links = load("song-links.json")
    all_marks = load("guitar-marks.json") if os.path.exists(os.path.join(DATA, "guitar-marks.json")) else {}

    # Genre per song from my playlist export (for the guitar mark)
    with open(os.path.join(DATA, "playlist.txt"), encoding="utf-8", newline="") as f:
        lines = [l for l in f.read().replace("\r\n", "\r").replace("\n", "\r").split("\r") if l.strip()]
    header = lines[0].split("\t")
    n, a, g = header.index("Name"), header.index("Artist"), header.index("Genre")
    genre = {}
    for line in lines[1:]:
        c = line.split("\t")
        genre.setdefault(c[n] + "|" + c[a], c[g] if g < len(c) else "")

    play_along = json.load(open(os.path.join(ROOT, "app", "src", "demo", "playalong-best.json"), encoding="utf-8"))
    songs, demo_links, rows = [], {}, ["Name\tArtist\tGenre"]
    for key in DEMO:
        title, artist = key.split("|")
        src = EXTRA.get(key) or fixes.get(key) or manual.get(key) or auto.get(key)
        if not src or not src.get("chords"):
            raise SystemExit(f"No chords for {key}")
        # (8 Dec) the song page shows the same chords as the demo's play along (no two different answers)
        pa = play_along.get(key)
        chords = list(dict.fromkeys(c for c, *_ in pa["tl"])) if pa else src["chords"]
        songs.append({
            "title": title, "artist": artist, "chords": chords, "capo": pa.get("capo", 0) if pa else src.get("capo", 0),
            "difficulty": src.get("difficulty"), "url": src.get("url"), "site": src.get("site"),
        })
        link = links.get(key) or ({"site": src.get("site"), "url": src.get("url")} if src.get("url") else None)
        if link:
            demo_links[key] = {"site": link.get("site"), "url": link.get("url")}
        rows.append(f"{title}\t{artist}\t{genre.get(key, '')}")

    out = {
        "playlist": "\n".join(rows),
        "manualChords": {"songs": []},
        "autoChords": {"songs": songs},
        "foundLinks": demo_links,
        "linkFixes": {},
        "guitarMarks": {k: v for k, v in all_marks.items() if k in DEMO},  # #49
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print(f"Demo: {len(songs)} songs → {OUT}")


if __name__ == "__main__":
    main()
