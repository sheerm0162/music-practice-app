#!/bin/bash
# List 3 (#157): waits until list 2 is finished (nightly_popular.sh stops), then every night at 02:00
# searches 250 songs of list 3 (5 s between requests) until none are left. Runs on Sheer's Mac.
# A separate file on purpose: editing a bash script while it runs can break it.
cd "$(dirname "$0")/.."
while pgrep -f "nightly_popular.sh" >/dev/null; do sleep 300; done
while true; do
  now=$(date +%s); next=$(date -v2H -v0M -v0S +%s); [ "$next" -le "$now" ] && next=$((next + 86400))
  echo "=== sleeping until $(date -r $next) ==="; sleep $((next - now))
  echo "=== $(date) list 3, next 250 ==="
  out=$(python3 tools/find_missing.py data/imports/popular-all-3.csv --limit 250 --pause 5 2>&1 | tee /dev/stderr)
  echo "$out" | grep -q "^0 songs to search" && { echo "=== LIST 3 DONE $(date) ==="; break; }
done
