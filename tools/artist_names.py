"""English -> Hebrew Tab4u artist names for the ONLINE search (#185), learned from the songs we already found on Tab4u.
'eyal golan' -> {'name': 'אייל גולן', 'song': <a Tab4u song link of theirs>} – the server opens that song page to reach
the artist's page, then matches English-letter titles ('Im Mutar Lachlom') by sound. Only names that SOUND the same are
kept (a cover's original artist is never used). Artist names + public Tab4u links only.
Writes app/api/_artist-names.js. Run after the night runs: python3 tools/artist_names.py
"""
import json
import re
from pathlib import Path

import find_by_artist as fba
import find_links as fl

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "app" / "api" / "_artist-names.js"
HEB = re.compile(r"[֐-׿]")


def sound(a, b):
    return fl.difflib.SequenceMatcher(None, fl.skeleton(a), fl.skeleton(b)).ratio()


def main():
    songs = fba.library()
    names, known_url = fba.name_map(songs)
    out = {}
    for artist in sorted(names):
        if HEB.search(artist) or not artist.strip():
            continue  # only playlist names in English letters
        # the WHOLE names must sound the same (>= 0.9): part matches gave 'yoav itzhak' -> 'יעקב שוואקי'
        heb = [n for n in fba.tab4u_names(artist, names, known_url) if HEB.search(n) and sound(artist, n) >= 0.9]
        if heb and heb[0] in known_url:
            out[artist] = {"name": heb[0], "song": known_url[heb[0]]}
    OUT.write_text("// Made by tools/artist_names.py (#185) – English playlist artist -> Tab4u Hebrew name + one of their song pages.\n"
                   "// Don't edit by hand; run the tool again after new songs are found.\n"
                   "export default " + json.dumps(out, ensure_ascii=False, indent=0, sort_keys=True) + "\n")
    print(f"{len(out)} artists -> {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
