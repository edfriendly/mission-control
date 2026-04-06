# Mission Control Remote Access Task Board

_Date: 2026-04-04_

## Now

- [ ] **Dev** — Verify Mission Control service start, logs, and local fallback URL
- [ ] **Riley** — Create acceptance checklist for service stability and rollback validation
- [ ] **Clio** — Finalize remote-access trust boundary and deployment constraints
- [ ] **Brief** — Define what "remote-ready V1" must include vs what can stay placeholder

## Next

- [ ] **Dev** — Set up Tailscale on Mac mini
- [ ] **Dev** — Confirm MacBook and Mac mini are on the same tailnet
- [ ] **Dev** — Verify Mission Control over Tailscale hostname/IP
- [ ] **Clio** — Review exposed routes and remote-access security assumptions
- [ ] **Riley** — Validate that rollback steps are executable in order

## Later

- [ ] **Dev** — Add health/status banner to UI
- [ ] **Dev** — Label live vs placeholder tabs clearly
- [ ] **Dev** — Integrate real cron data into Schedule tab
- [ ] **Dev** — Integrate real token/cost data into Usage tab
- [ ] **Dev** — Integrate actual OpenClaw messaging into Chat tab
- [ ] **Brief** — Prioritize post-launch backlog
- [ ] **Cash** — Review recurring-cost footprint of remote access and future hosting
- [ ] **Charger** — Add maintenance reminders/check cadence after remote launch

## Blockers to clear before implementation

- [ ] Tailscale availability on Mac mini confirmed
- [ ] Tailscale availability on MacBook confirmed
- [ ] Tailnet membership confirmed for both devices
- [ ] Local startup path verified

## Rollback gate

Do not mark remote rollout complete until all are true:

- [ ] Tailscale can be disabled without breaking local access
- [ ] Local URL still works after remote path rollback
- [ ] Stop/remove instructions are written down
- [ ] Tailscale hostname/IP no longer reaches the app after rollback
