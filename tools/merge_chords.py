"""Add the songs from a 2nd run's file (e.g. data/shared-chords-4.json) to data/shared-chords.json (#170).
A song already there (same title|artist) is kept as it is."""
import json, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
main, extra = ROOT / "data" / "shared-chords.json", ROOT / sys.argv[1]
data = json.loads(main.read_text())
have = {s["title"] + "|" + s["artist"] for s in data["songs"]}
new = [s for s in json.loads(extra.read_text())["songs"] if s["title"] + "|" + s["artist"] not in have]
data["songs"] += list({s["title"] + "|" + s["artist"]: s for s in new}.values())
main.write_text(json.dumps(data, ensure_ascii=False, indent=1))
print(f"Merged {len(new)} songs from {extra.name}. {len(data['songs'])} in {main.name}")
# (#235) Every merge: check the new songs are found when Spotify / Apple / YouTube (or English letters) write them differently
if new:
    subprocess.run(["node", str(ROOT / "tools" / "check_names.mjs"), str(extra)])
