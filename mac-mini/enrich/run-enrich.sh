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
cd "$HERE"
claude -p "$PROMPT" \
  --permission-mode dontAsk \
  --allowedTools "Bash($HERE/lookup.sh *),Bash($HERE/lookup.sh:*),Bash(~/catch/lookup.sh *),mcp__supabase__execute_sql,mcp__claude_ai_Supabase__execute_sql" \
  2>&1 | tee -a "$LOG" | tail -40
