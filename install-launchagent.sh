#!/bin/bash
# Install Mission Control LaunchAgent to auto-start on boot

PLIST_SOURCE="$(cd "$(dirname "$0")" && pwd)/mission-control.plist"
PLIST_DEST="$HOME/Library/LaunchAgents/com.openclaw.mission-control.plist"

echo "Installing Mission Control LaunchAgent..."

# Create LaunchAgents directory if it doesn't exist
mkdir -p "$HOME/Library/LaunchAgents"

# Copy plist
cp "$PLIST_SOURCE" "$PLIST_DEST"

# Load the agent
launchctl unload "$PLIST_DEST" 2>/dev/null
launchctl load "$PLIST_DEST"

echo "✅ Mission Control LaunchAgent installed and started"
echo "Dashboard will now auto-start on boot at http://localhost:3000"
echo ""
echo "To uninstall:"
echo "  launchctl unload $PLIST_DEST"
echo "  rm $PLIST_DEST"
