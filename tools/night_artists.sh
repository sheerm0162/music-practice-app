#!/bin/zsh
# After the 2 night runs: 1) top guitar songs missing from our lists (#178, Tab4u), 2) the artist-page search (#177).
# Each writes its own file, then it's merged into shared-chords.json.
cd "$(dirname "$0")/.."
while pgrep -f "find_more.py|night_lists4.sh|find_missing.py" >/dev/null; do sleep 120; done
echo "top songs start $(date)"
for f in hebrew english; do
  python3 tools/find_missing.py data/imports/top-guitar-$f-new.csv --pause 5 --out data/shared-chords-top.json --work tools/find-missing-top.work.json
done
python3 tools/merge_chords.py data/shared-chords-top.json
echo "artist pages start $(date)"
python3 tools/find_by_artist.py --pause 10
python3 tools/merge_chords.py data/shared-chords-artist.json
echo "end $(date)"
