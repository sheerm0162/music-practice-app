#!/bin/zsh
# Night search for lists 4 (#170): waits for the running find_more.py, then Tab4u first, then Chordie / Chords-and-tabs.
cd "$(dirname "$0")/.."
while pgrep -f "tools/find_more.py" >/dev/null; do sleep 60; done
for L in data/imports/popular-hebrew-4.csv data/imports/popular-all-4.csv; do
  python3 tools/find_missing.py "$L" --pause 4
done
python3 tools/find_more.py data/imports/popular-hebrew-4.csv data/imports/popular-all-4.csv
