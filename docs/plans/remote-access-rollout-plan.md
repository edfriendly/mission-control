# Mission Control Remote Access Rollout Plan

_Date: 2026-04-04_
_Status: Approved to plan; implementation pending explicit system-change execution_

## Goal

Turn Mission Control into a remotely accessible personal web app with:
- browser access from anywhere
- strong access control through private network membership
- rollback safety
- minimal disruption to the current local setup

## Recommendation

Use **Tailscale** to reach the existing Mission Control app running on the Mac mini.

Why this path:
- avoids exposing raw port 3000 to the public internet
- no domain or public edge setup required for V1
- keeps the app hosted on the current Mac mini
- fastest path from local prototype to usable personal web app from anywhere
- easy rollback: disable Tailscale access and local app keeps working

## Non-Goals (for this rollout)

- No router port forwarding
- No direct public exposure of Mission Control on port 3000
- No full production rewrite
- No immediate migration away from local JSON storage

---

## Architecture

### Current state
- Mission Control runs on Mac mini
- React frontend + Express backend
- local/network access only
- JSON-backed persistence

### Target state
- Mission Control continues running on Mac mini
- Mac mini joins the Tailscale tailnet
- MacBook joins the same Tailscale tailnet
- Mission Control is reached over the mini's Tailscale hostname or IP
- local access remains available as fallback
- LaunchAgent or equivalent keeps service alive across restarts

### Proposed access pattern
- `http://<tailscale-hostname>:3000`
- or the Tailscale IP equivalent
- final hostname/device name confirmed during implementation

---

## Rollback Strategy

This rollout must be reversible in minutes.

### Rollback principles
1. **Do not replace local access**; add remote access beside it.
2. **Do not delete existing startup scripts or app code during rollout.**
3. **Keep local service behavior unchanged** so rollback can happen without touching the app.
4. **Document every changed file/service** before applying changes.

### Rollback actions
If something goes wrong:
1. Disable Tailscale on the Mac mini or remove the device from the tailnet
2. Stop using the Tailscale hostname/IP for Mission Control access
3. Keep Mission Control app itself running locally
4. Re-validate local URL (`localhost:3000` / LAN URL)
5. Confirm remote tailnet path no longer reaches the app

### Rollback success condition
- Mission Control is still reachable locally after rollback
- no unintended remote path reaches the app
- background app process still works as before

---

## Phase Plan

## Phase 0 — Stabilize Current App

### Objective
Make the app dependable before adding remote access.

### Tasks
- verify startup command and logs
- verify LaunchAgent/service behavior
- verify port binding behavior
- verify status/health check flow
- verify local fallback URL works
- document exact start/stop/status commands

### Owner
- **Dev**

### Support
- **Riley** for checklist and acceptance

### Exit criteria
- app starts consistently
- logs are readable
- local fallback path is documented

---

## Phase 1 — Prepare Private Remote Access

### Objective
Add remote access without changing the app's core behavior.

### Tasks
- install/configure Tailscale on Mac mini
- confirm Tailscale on MacBook
- ensure both devices join the same tailnet
- confirm Mission Control is reachable over Tailscale hostname/IP
- document the remote access URL
- test from outside the local network

### Owner
- **Dev**

### Support
- **Clio** for security review
- **Riley** for rollout tracking

### Exit criteria
- Tailscale path resolves
- authorized tailnet devices can reach app from off-network
- local app still works if Tailscale is disabled

---

## Phase 2 — Security Review of App Exposure

### Objective
Make sure the app is safe enough for personal remote use.

### Tasks
- review backend routes for unsafe file/data exposure
- verify no secrets/config leak through API or repo
- decide whether Tailscale-only is enough for V1
- add app warnings for placeholder features if needed
- review CORS/session assumptions
- add minimal rate limiting if necessary

### Owner
- **Clio**

### Execution
- **Dev**

### Exit criteria
- no obviously unsafe route exposure
- remote usage trust boundary is documented
- unresolved security risks are explicitly listed

---

## Phase 3 — Remote-Ready UX Cleanup

### Objective
Make the app understandable and trustworthy in daily use.

### Tasks
- clearly label live vs placeholder tabs
- add status/health banner
- improve loading and error states
- clean up mobile/browser responsiveness issues
- improve first-screen usefulness

### Owner
- **Brief**

### Execution
- **Dev**

### Support
- **Riley**

### Exit criteria
- user can tell what is real
- app is navigable remotely without confusion

---

## Phase 4 — Real Data Integrations

### Objective
Replace stub panels with live system value.

### Priority order
1. Schedule tab → real cron jobs
2. Usage tab → real token/cost tracking
3. Chat tab → real OpenClaw messaging flow
4. Projects tab → richer management
5. Team tab → dynamic roster/config

### Owners
- **Brief** prioritizes
- **Dev** implements
- **Riley** tracks
- **Cash** advises on paid services / cost creep

### Exit criteria
- at least 2–3 key areas are truly live, not just presentational

---

## Agent Assignment Matrix

## Clio — Orchestrator / Security / Final Review
Responsible for:
- architecture decisions
- trust boundary decisions
- rollout sequencing
- rollback rules
- final approval checkpoints

## Dev — Builder
Responsible for:
- app stability work
- Tailscale implementation
- service/process management
- code updates
- backend integration work
- implementation docs

## Brief — Product Manager
Responsible for:
- defining remote-ready V1
- scoping which parts matter most
- preventing scope creep
- prioritizing real integrations

## Riley — Project Manager
Responsible for:
- execution checklist
- dependency tracking
- milestone acceptance
- rollback checklist readiness
- handoff quality

## Cash — Finance
Responsible for:
- Tailscale / hosting cost awareness
- comparing home-hosted vs VPS later
- flagging recurring-cost traps

## Charger — Operations / Follow-through
Responsible for:
- reminders and maintenance follow-up
- recurring checks after launch
- light operational nudges

---

## Implementation Tickets

### Ticket A — Stabilize Service Runtime
**Owner:** Dev  
**Reviewer:** Riley

Deliverables:
- verified launch path
- status checks documented
- startup persistence verified
- local fallback verified

### Ticket B — Remote Access Design Decision
**Owner:** Clio  
**Reviewer:** Brief

Deliverables:
- final Tailscale hostname/access pattern
- remote access decision notes
- tailnet security notes
- rollback notes confirmed

### Ticket C — Tailscale Setup
**Owner:** Dev  
**Reviewer:** Clio

Deliverables:
- Tailscale installed/configured on Mac mini
- hostname/IP access documented
- service/runbook documented
- disable/remove instructions

### Ticket D — Tailnet Access Validation
**Owner:** Dev  
**Reviewer:** Clio

Deliverables:
- Mac mini and MacBook connectivity verified
- allowed device path documented
- off-network access verified

### Ticket E — Exposure Audit
**Owner:** Clio  
**Executor:** Dev

Deliverables:
- route/API review
- sensitive-surface list
- mitigations or deferrals

### Ticket F — Remote UX Cleanup
**Owner:** Brief  
**Executor:** Dev

Deliverables:
- live vs placeholder labeling
- health banner
- clearer first-run state

### Ticket G — Integration Backlog Definition
**Owner:** Brief  
**Support:** Riley, Cash

Deliverables:
- prioritized backlog
- success criteria per integration
- cost notes where applicable

---

## Exact Rollback Checklist

If deployment causes trouble, execute in this order:

1. Disable Tailscale on the Mac mini or disconnect/remove the device from the tailnet
2. Confirm Mission Control still runs locally
3. Confirm local browser access still works
4. Confirm Tailscale hostname/IP no longer provides access
5. Log what failed and why

### Do not rollback by:
- deleting app code first
- removing local launch setup first
- changing multiple systems at once without verification

---

## Definition of Done

Mission Control counts as a remote-ready personal web app when:
- it has a stable remote access path over Tailscale
- unauthorized non-tailnet users cannot reach it
- Benji can access it off-network
- the app survives reboot/restart
- rollback to local-only mode is documented and tested
- at least a few core tabs provide real utility

---

## Suggested Execution Order

1. Ticket A — Stabilize Service Runtime
2. Ticket B — Remote Access Design Decision
3. Ticket C — Tailscale Setup
4. Ticket D — Tailnet Access Validation
5. Ticket E — Exposure Audit
6. Ticket F — Remote UX Cleanup
7. Ticket G — Integration Backlog Definition

---

## Notes

This plan deliberately separates:
- **deployment/access work** from
- **app product work**

That keeps the first milestone realistic: get Mission Control reachable and safe enough for personal use, then deepen the app.
