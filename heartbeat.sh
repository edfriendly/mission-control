#!/bin/bash
# Mission Control heartbeat - runs every 30 minutes
# 1. Pings Mission Control + checks gateway
# 2. Asks Clio to write a memory summary
# 3. Resets Clio's context window (archives active session)

TIMESTAMP=$(date -u +%Y-%m-%dT%H:%M:%SZ)
DATE=$(date +%Y-%m-%d)
TIME=$(date +%H:%M)
MC_URL="http://localhost:3000"
SESSIONS_DIR="/Users/cliosworld/.openclaw/agents/main/sessions"
MEMORY_DIR="/Users/cliosworld/.openclaw/workspace/memory"
MEMORY_FILE="$MEMORY_DIR/$DATE.md"

# ── 1. Ping Mission Control ───────────────────────────────────
PING_OK=false
curl -s -X POST "$MC_URL/api/heartbeat" \
  -H "Content-Type: application/json" \
  -d "{\"source\": \"clio\", \"message\": \"Heartbeat OK\", \"timestamp\": \"$TIMESTAMP\"}" \
  > /dev/null 2>&1 && PING_OK=true

GATEWAY_OK=false
curl -s --max-time 2 http://localhost:18789/health > /dev/null 2>&1 && GATEWAY_OK=true

# ── 2. Fetch task stats ───────────────────────────────────────
TASKS_TODO=0; TASKS_IN_PROGRESS=0; TASKS_DONE=0
STATS_JSON=$(curl -s --max-time 3 "$MC_URL/api/stats" 2>/dev/null)
if [ -n "$STATS_JSON" ]; then
  TASKS_TODO=$(echo "$STATS_JSON" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('tasks_todo',0))" 2>/dev/null || echo 0)
  TASKS_IN_PROGRESS=$(echo "$STATS_JSON" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('tasks_in_progress',0))" 2>/dev/null || echo 0)
  TASKS_DONE=$(echo "$STATS_JSON" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('tasks_done',0))" 2>/dev/null || echo 0)
fi

# ── 3. Write initial heartbeat entry to memory ───────────────
mkdir -p "$MEMORY_DIR"
if [ ! -f "$MEMORY_FILE" ]; then
  echo "# Memory Log - $DATE" > "$MEMORY_FILE"
  echo "" >> "$MEMORY_FILE"
fi

GATEWAY_STATUS="OK"; $GATEWAY_OK || GATEWAY_STATUS="unreachable"
MC_STATUS="OK at $TIMESTAMP"; $PING_OK || MC_STATUS="FAILED"

echo "## Heartbeat - $TIME" >> "$MEMORY_FILE"
echo "- Tasks: $TASKS_TODO todo / $TASKS_IN_PROGRESS in-progress / $TASKS_DONE done" >> "$MEMORY_FILE"
echo "- OpenClaw gateway: $GATEWAY_STATUS" >> "$MEMORY_FILE"
echo "- MC ping: $MC_STATUS" >> "$MEMORY_FILE"
echo "" >> "$MEMORY_FILE"

# ── 4. Ask Clio to write a memory summary before context reset ─
if $GATEWAY_OK; then
  SUMMARY_JSON=$(openclaw agent --agent main \
    --message "Heartbeat triggered at $TIME. Before your context is cleared: write 3-5 bullet points summarizing what you've been working on, any key decisions made, and what's next. Be concise. Reply with ONLY the bullet points." \
    --json --timeout 90 2>/dev/null)

  SUMMARY_TEXT=$(echo "$SUMMARY_JSON" | python3 -c "
import sys, json
try:
    d = json.load(sys.stdin)
    payloads = d.get('result', {}).get('payloads', [])
    if payloads:
        print(payloads[0].get('text', '').strip())
except:
    pass
" 2>/dev/null)

  if [ -n "$SUMMARY_TEXT" ]; then
    echo "## Clio — Pre-Reset Summary ($TIME)" >> "$MEMORY_FILE"
    echo "$SUMMARY_TEXT" >> "$MEMORY_FILE"
    echo "" >> "$MEMORY_FILE"
  fi
fi

# ── 5. Reset context: archive the active session file ─────────
CONTEXT_CLEARED=false
if [ -d "$SESSIONS_DIR" ]; then
  # Find most recently modified session (excludes already-reset files)
  LATEST=$(ls -t "$SESSIONS_DIR"/*.jsonl 2>/dev/null | grep -v '\.reset\.' | head -1)
  if [ -n "$LATEST" ]; then
    RESET_TS=$(date -u +%Y-%m-%dT%H-%M-%S.000Z)
    mv "$LATEST" "${LATEST}.reset.${RESET_TS}" && CONTEXT_CLEARED=true
  fi
fi

# Log context reset result to memory
if $CONTEXT_CLEARED; then
  echo "- Context cleared at $TIME (session archived)" >> "$MEMORY_FILE"
else
  echo "- Context clear skipped (no active session found)" >> "$MEMORY_FILE"
fi
echo "" >> "$MEMORY_FILE"

echo "[Heartbeat] $TIMESTAMP — memory updated, context cleared: $CONTEXT_CLEARED"
