# Mission Control - OpenClaw Dashboard

A beautiful, functional dashboard for managing your OpenClaw workspace with an Apple-inspired glassmorphic UI.

## Features

### ✅ V1 Complete

- **Projects Tab** — Kanban board with drag-and-drop task management
- **Team Tab** — Organizational chart showing roles and status
- **Usage Tab** — Token and cost tracking dashboard (ready for integration)
- **Memory Tab** — Daily logs viewer with search functionality
- **Schedule Tab** — Cron job visibility (ready for integration)
- **Chat Tab** — Direct interface with Clio (UI complete, backend integration pending)

### Design

- **Apple liquid glass aesthetic** — Glassmorphic cards with purple/gray color scheme
- **Fully responsive** — Works on desktop and mobile
- **Smooth interactions** — Drag-and-drop, animations, hover effects
- **Accessible** — Chrome optimized, works across browsers

### Architecture

- **Frontend**: React + Vite
- **Backend**: Express.js + JSON database
- **Data Storage**: `.data/mission-control.json` (auto-created, git-ignored)
- **Memory Integration**: Reads from `../memory/YYYY-MM-DD.md` files

## Quick Start

### Development

```bash
# Install dependencies
npm install

# Build frontend
npm run build

# Start server
npm start
```

### Production

Server runs on port 3000:
- **Local**: http://localhost:3000
- **Network**: http://Clioss-Mac-mini.local:3000

### Auto-start (macOS)

See `mission-control.plist` for LaunchAgent configuration to auto-start on boot.

## Data Model

### Lightweight Memory Approach

- **Daily logs** (`memory/YYYY-MM-DD.md`) are the canonical source of truth
- **Historical memory** loaded on-demand via `memory_search()` only when needed
- Keeps context small and costs low
- UI shows last 30 days by default

### Database

Simple JSON file in `.data/mission-control.json`:

- **projects**: Project metadata
- **tasks**: Kanban tasks with status (todo/in-progress/done)
- **teamMembers**: Team roster with roles and status
- **usageLogs**: Token and cost tracking (placeholder)
- **cronJobs**: Scheduled tasks (placeholder)

## What Works Now

✅ **Projects**: Create, view, drag-and-drop tasks between columns, delete tasks  
✅ **Team**: View team members and org chart  
✅ **Usage**: UI complete (needs real data integration)  
✅ **Memory**: View and search last 30 daily logs  
✅ **Schedule**: UI complete (needs real cron data)  
✅ **Chat**: UI complete (needs backend message routing)  

## Remaining Work

- **Usage Tab**: Integrate with OpenClaw token tracking
- **Schedule Tab**: Pull real cron jobs from OpenClaw
- **Chat Tab**: Connect to OpenClaw message routing system
- **Projects**: Add project creation/editing UI
- **Team**: Add team member management UI

## Development

Built by Dev agent overnight on 2026-04-04 for Benji.

Tech stack chosen for:
- Speed of development
- No complex database setup
- Easy to understand and modify
- Works with Node 25 (no native addons)

---

**Status**: ✅ Functional V1 shipped  
**URL**: http://Clioss-Mac-mini.local:3000  
**Maintained**: Yes
