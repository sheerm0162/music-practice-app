#!/bin/zsh
# Night search for lists 4 (#170), at the same time as the running find_more.py (lists 1–3).
# Own files (data/shared-chords-4.json, tools/*-4.work.json) so the 2 runs never write the same file.
# Tab4u first, then Chordie / Chords-and-tabs. At the end (when the other run is done too) → merged into shared-chords.json.
cd "$(dirname "$0")/.."
O=(--out data/shared-chords-4.json)
for L in data/imports/popular-hebrew-4.csv data/imports/popular-all-4.csv; do
  python3 tools/find_missing.py "$L" --pause 4 $O --work tools/find-missing-4.work.json
done
python3 tools/find_more.py data/imports/popular-hebrew-4.csv data/imports/popular-all-4.csv $O --work tools/find-more-4.work.json
while pgrep -f "find_more.py$" >/dev/null; do sleep 60; done   # the lists 1–3 run (no arguments)
python3 tools/merge_chords.py data/shared-chords-4.json
