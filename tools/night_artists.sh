#!/bin/zsh
# 3rd run (#177): waits for the 2 night runs, then the Tab4u artist-page search, then merges its songs into shared-chords.json.
cd "$(dirname "$0")/.."
while pgrep -f "find_more.py|night_lists4.sh|find_missing.py" >/dev/null; do sleep 300; done
echo "start $(date)"
python3 tools/find_by_artist.py --pause 10
python3 tools/merge_chords.py data/shared-chords-artist.json
echo "end $(date)"
