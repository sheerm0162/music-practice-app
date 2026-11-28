#!/bin/bash
# List 2 slowly (#154): wait for list 1 → retry its failed songs → then every night at 02:00 search 250 songs of list 2
# (5 s between requests) until none are left. Runs on Sheer's Mac; stops if the Mac is off or the lid is closed.
cd "$(dirname "$0")/.."
while pgrep -f "find_missing.py data/imports/popular-all.csv" >/dev/null; do sleep 60; done
echo "=== $(date) retry list 1 ==="; python3 tools/find_missing.py data/imports/popular-all.csv --pause 5
while true; do
  now=$(date +%s); next=$(date -v2H -v0M -v0S +%s); [ "$next" -le "$now" ] && next=$((next + 86400))
  echo "=== sleeping until $(date -r $next) ==="; sleep $((next - now))
  echo "=== $(date) list 2, next 250 ==="
  out=$(python3 tools/find_missing.py data/imports/popular-all-2.csv --limit 250 --pause 5 2>&1 | tee /dev/stderr)
  echo "$out" | grep -q "^0 songs to search" && { echo "=== ALL DONE $(date) ==="; break; }
done
