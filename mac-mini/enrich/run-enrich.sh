#!/bin/bash
# Lookup step for Q. Fills catch.entities.details for items not yet checked, using only lookup.sh.
# Run by hand to test:   ~/catch/run-enrich.sh 5
# The daily run calls it after reading new screenshots:   ~/catch/run-enrich.sh 40
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
LIMIT="${1:-40}"
[[ "$LIMIT" =~ ^[0-9]+$ ]] || { echo "usage: run-enrich.sh [how many items]"; exit 1; }
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
mkdir -p "$HERE/logs"
LOG="$HERE/logs/$(date +%F).log"

PROMPT="$(sed -e "s|__LIMIT__|$LIMIT|" -e "s|__LOOKUP__|$HERE/lookup.sh|g" "$HERE/enrich-prompt.md")"
echo "=== lookup step $(date) (limit $LIMIT) ===" >> "$LOG"

# Start Claude the same way run-catch.sh does (same folder, same Supabase connector tool, no terminal input),
# so the same permissions apply.
export CATCH_DIR="${CATCH_DIR:-$HOME/Library/Mobile Documents/com~apple~CloudDocs/Catch}"
cd "$CATCH_DIR"
connector_up() { claude mcp list 2>/dev/null | grep -q 'claude.ai Supabase:.*Connected'; }
for i in $(seq 1 10); do if connector_up; then break; fi; echo "waiting for Supabase connector ($i)" | tee -a "$LOG"; sleep 30; done

OUT="$(mktemp)"
claude -p "$PROMPT" \
  --permission-mode dontAsk \
  --allowedTools "Bash($HERE/lookup.sh *),mcp__claude_ai_Supabase__execute_sql" \
  < /dev/null > "$OUT" 2>&1 || true
cat "$OUT" >> "$LOG"
tail -40 "$OUT"
rm -f "$OUT"
