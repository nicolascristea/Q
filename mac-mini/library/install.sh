#!/bin/bash
# Installs the Design Library step on the Mac mini. Run from the folder these files are in:
#   bash install.sh
set -euo pipefail
SRC="$(cd "$(dirname "$0")" && pwd)"
DEST="$HOME/catch/library"
mkdir -p "$DEST"
cp "$SRC/library.mjs" "$SRC/library-prompt.md" "$SRC/run-library.sh" "$DEST/"
chmod +x "$DEST/run-library.sh"

# The Q key the step uses (made on q.selflux.com > Help while signed in as nicolascristea@).
mkdir -p "$HOME/.catch"; touch "$HOME/.catch/env"; chmod 600 "$HOME/.catch/env"
if ! grep -q '^Q_LIBRARY_TOKEN=' "$HOME/.catch/env"; then
  read -r -s -p "Paste the Q key for the library step (starts with q_): " KEY; echo
  [[ "$KEY" == q_* ]] || { echo "That doesn't look like a Q key."; exit 1; }
  printf 'Q_LIBRARY_TOKEN=%s\n' "$KEY" >> "$HOME/.catch/env"
fi

# The routing rules go at the end of the live catch prompt and the repo copy (once).
for P in "$HOME/catch/catch-prompt.md" "$HOME/code/q-catch/mac-mini/catch-prompt.md"; do
  if [ -f "$P" ] && ! grep -q '## Design Library routing' "$P"; then
    cp "$P" "$P.bak-$(date +%F)"
    cat "$SRC/catch-prompt-library.md" >> "$P"
    echo "Added the routing rules to $P"
  fi
done

# Every 30 minutes.
PLIST="$HOME/Library/LaunchAgents/com.selflux.q-library.plist"
cp "$SRC/com.selflux.q-library.plist" "$PLIST"
launchctl bootout "gui/$(id -u)/com.selflux.q-library" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$PLIST"
echo "Installed. Test with: $DEST/run-library.sh 1"
