#!/bin/bash
# Mission Control heartbeat - runs every 30 minutes
# Logs Clio state with task stats and pings Mission Control

TIMESTAMP=$(date -u +%Y-%m-%dT%H:%M:%SZ)
DATE=$(date +%Y-%m-%d)
TIME=$(date +%H:%M)
MC_URL="http://localhost:3000"

# Ping Mission Control heartbeat endpoint
PING_OK=false
curl -s -X POST "$MC_URL/api/heartbeat" \
  -H "Content-Type: application/json" \
  -d "{\"source\": \"clio\", \"message\": \"Heartbeat OK\", \"timestamp\": \"$TIMESTAMP\"}" \
  > /dev/null 2>&1 && PING_OK=true

# Check OpenClaw gateway
GATEWAY_OK=false
curl -s --max-time 2 http://localhost:18789/health > /dev/null 2>&1 && GATEWAY_OK=true

# Fetch task stats from /api/stats
TASKS_TODO=0
TASKS_IN_PROGRESS=0
TASKS_DONE=0
STATS_JSON=$(curl -s --max-time 3 "$MC_URL/api/stats" 2>/dev/null)
if [ -n "$STATS_JSON" ]; then
  TASKS_TODO=$(echo "$STATS_JSON" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('tasks_todo',0))" 2>/dev/null || echo 0)
  TASKS_IN_PROGRESS=$(echo "$STATS_JSON" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('tasks_in_progress',0))" 2>/dev/null || echo 0)
  TASKS_DONE=$(echo "$STATS_JSON" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('tasks_done',0))" 2>/dev/null || echo 0)
fi

# Write heartbeat entry to today's memory log
MEMORY_DIR="/Users/cliosworld/.openclaw/workspace/memory"
mkdir -p "$MEMORY_DIR"
MEMORY_FILE="$MEMORY_DIR/$DATE.md"

# Create file if it does not exist
if [ ! -f "$MEMORY_FILE" ]; then
  echo "# Memory Log - $DATE" > "$MEMORY_FILE"
  echo "" >> "$MEMORY_FILE"
fi

GATEWAY_STATUS="OK"
$GATEWAY_OK || GATEWAY_STATUS="unreachable"

MC_PING_STATUS="OK at $TIMESTAMP"
$PING_OK || MC_PING_STATUS="FAILED"

echo "## Heartbeat - $TIME" >> "$MEMORY_FILE"
echo "- Tasks: $TASKS_TODO todo / $TASKS_IN_PROGRESS in-progress / $TASKS_DONE done" >> "$MEMORY_FILE"
echo "- OpenClaw gateway: $GATEWAY_STATUS" >> "$MEMORY_FILE"
echo "- MC ping: $MC_PING_STATUS" >> "$MEMORY_FILE"
echo "" >> "$MEMORY_FILE"

echo "[Heartbeat] $TIMESTAMP - completed"
