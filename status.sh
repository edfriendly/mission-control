#!/bin/bash
# Check Mission Control status

echo "Mission Control Status Check"
echo "=============================="
echo ""

# Check if server is running
if curl -s http://localhost:3000/api/stats > /dev/null 2>&1; then
    echo "✅ Server: RUNNING"
    echo "   URL: http://localhost:3000"
    echo "   Network: http://Clioss-Mac-mini.local:3000"
    echo ""
    
    # Get stats
    STATS=$(curl -s http://localhost:3000/api/stats)
    echo "Dashboard Stats:"
    echo "$STATS" | jq .
    
else
    echo "❌ Server: NOT RUNNING"
    echo ""
    echo "To start:"
    echo "  cd /Users/cliosworld/.openclaw/workspace/mission-control"
    echo "  npm start"
    echo ""
    echo "Or install LaunchAgent for auto-start:"
    echo "  ./install-launchagent.sh"
fi

echo ""
echo "Data directory: .data/"
if [ -f ".data/mission-control.json" ]; then
    SIZE=$(du -h .data/mission-control.json | cut -f1)
    echo "  Database: mission-control.json ($SIZE)"
else
    echo "  Database: Not yet created"
fi

if [ -f ".data/mission-control.log" ]; then
    LINES=$(wc -l < .data/mission-control.log)
    echo "  Logs: mission-control.log ($LINES lines)"
fi
