"""Combine the guitar-mark sources into data/guitar-marks.json (decision #49, step 3).

Sources:
  data/guitar-ai-check.json  – AI check per song (Claude): electric / classical, sure 2 = very sure, 1 = likely;
                               disagree = today's mark is wrong (no such guitar on the recording)
  data/artist-styles.json    – MusicBrainz artist style tags (tools/artist_styles.py)
Rules (strong signs only – a mark never hides a song):
  - AI very sure           → mark
  - AI likely + artist style agrees → SOFT mark ("on the original – any guitar works", #50)
  - AI likely, no support  → no mark (listed, so we can check later)
  - AI disagree            → remove today's automatic mark
The app's own signs (power chords, Apple genre) still work for songs not in this file.
Run: python3 tools/guitar_marks.py
"""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AI = os.path.join(ROOT, "data", "guitar-ai-check.json")
STYLES = os.path.join(ROOT, "data", "artist-styles.json")
OUT = os.path.join(ROOT, "data", "guitar-marks.json")

ELECTRIC_STYLES = {
    "rock", "hard rock", "alternative rock", "indie rock", "punk", "punk rock", "pop punk", "grunge", "garage rock",
    "blues rock", "classic rock", "rock and roll", "rock & roll", "heavy metal", "metal", "britpop", "funk rock",
    "post-punk", "new wave", "psychedelic rock", "southern rock", "pop rock", "post-grunge", "glam rock", "funk",
}
CLASSICAL_STYLES = {"bossa nova", "flamenco", "mpb", "classical guitar", "spanish guitar", "nueva canción", "fado", "samba"}


def split_artists(text):
    parts = re.split(r"\s*(?:,|&|\bfeat\.?|\bft\.?|\bx\b|\bwith\b)\s*", text, flags=re.I)
    return [p.strip() for p in parts if p.strip()]


def style_support(artist_text, kind, styles):
    wanted = ELECTRIC_STYLES if kind == "electric" else CLASSICAL_STYLES
    for name in split_artists(artist_text):
        info = styles.get(name)
        if not info:
            continue
        for tag, _count in info["tags"][:8]:  # the artist's main styles only
            if tag.lower() in wanted:
                return tag.lower()
    return None


def main():
    ai = json.load(open(AI, encoding="utf-8"))
    styles = json.load(open(STYLES, encoding="utf-8")) if os.path.exists(STYLES) else {}
    marks, unsupported = {}, []
    for key, check in ai.items():
        artist = key.split("|")[1]
        if check.get("disagree"):
            marks[key] = {"type": None, "why": "checked – no special guitar on the recording"}
        elif check["sure"] == 2:
            marks[key] = {"type": check["type"], "why": "the original recording"}
        else:
            tag = style_support(artist, check["type"], styles)
            if tag:
                # soft = that guitar is on the record, but any guitar works (Sheer, 2026-11-22 – two levels, #50)
                marks[key] = {"type": check["type"], "why": f"the original recording + artist style: {tag}", "soft": True}
            else:
                unsupported.append(key)
    json.dump(marks, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    kinds = {}
    for m in marks.values():
        kinds[m["type"] or "removed"] = kinds.get(m["type"] or "removed", 0) + 1
    print(f"{len(marks)} songs → {OUT}  {kinds}")
    print(f"{len(unsupported)} 'likely' without artist-style support (no mark):")
    for k in unsupported:
        print("  -", k.replace("|", " – "))


if __name__ == "__main__":
    main()
