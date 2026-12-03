#!/bin/bash
# Design Library step for Q. Files what Nick moved to the Design Library (the Move button, or #lib in an email).
# Run by hand to test:   ~/catch/library/run-library.sh 1
# launchd runs it every 30 minutes (com.selflux.q-library.plist).
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
mkdir -p "$HERE/logs"
LOG="$HERE/logs/$(date +%F).log"
LOCK="$HERE/.lock"
# One run at a time.
if ! mkdir "$LOCK" 2>/dev/null; then echo "$(date) already running" >> "$LOG"; exit 0; fi
trap 'rmdir "$LOCK"' EXIT
node "$HERE/library.mjs" "${1:-10}" >> "$LOG" 2>&1
status=$?
tail -5 "$LOG"
exit $status
