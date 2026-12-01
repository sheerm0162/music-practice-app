#!/bin/zsh
# Lists 5 (#197): 1,000 more Hebrew + 1,000 more English songs (tools/more_lists.py). Starts when night_artists.sh
# (run 4, artist pages) is done. Tab4u first, then Chordie / Chords-and-tabs for what's still missing. Own files, merged at the end.
cd "$(dirname "$0")/.."
while pgrep -f "night_artists.sh|find_by_artist.py" >/dev/null; do sleep 120; done
echo "lists 5 start $(date)"
O=(--out data/shared-chords-5.json)
for L in data/imports/popular-hebrew-5.csv data/imports/popular-all-5.csv; do
  python3 tools/find_missing.py "$L" --pause 5 $O --work tools/find-missing-5.work.json
done
python3 tools/find_more.py data/imports/popular-hebrew-5.csv data/imports/popular-all-5.csv $O --work tools/find-more-5.work.json
python3 tools/merge_chords.py data/shared-chords-5.json
echo "lists 5 end $(date)"
