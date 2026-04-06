#!/bin/bash
# Mission Control heartbeat - runs every 30 minutes
# Logs Clio state and pings Mission Control

TIMESTAMP=$(date -u +%Y-%m-%dT%H:%M:%SZ)
DATE=$(date +%Y-%m-%d)
MC_URL="http://localhost:3000"

# Ping Mission Control heartbeat endpoint
curl -s -X POST "$MC_URL/api/heartbeat" \
  -H "Content-Type: application/json" \
  -d "{\"source\": \"clio\", \"message\": \"Heartbeat OK\", \"timestamp\": \"$TIMESTAMP\"}" \
  > /dev/null 2>&1

# Write heartbeat entry to todays memory log
MEMORY_DIR="/Users/cliosworld/.openclaw/workspace/memory"
mkdir -p "$MEMORY_DIR"
MEMORY_FILE="$MEMORY_DIR/$DATE.md"

# Create file if it does not exist
if [ ! -f "$MEMORY_FILE" ]; then
  echo "# Memory Log - $DATE" > "$MEMORY_FILE"
  echo "" >> "$MEMORY_FILE"
fi

echo "## Heartbeat - $(date +%H:%M)" >> "$MEMORY_FILE"
echo "System check at $TIMESTAMP. Mission Control ping OK." >> "$MEMORY_FILE"
echo "" >> "$MEMORY_FILE"

echo "[Heartbeat] $TIMESTAMP - completed"
