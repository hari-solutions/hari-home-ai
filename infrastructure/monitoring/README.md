# Monitoring & Alerting (Phase 0 Plan)

Planned baseline observability for Hostinger KVM 2:

- Backend `/health/live` and `/health/ready` uptime checks.
- Pino structured JSON logs with secret redaction.
- Alerting rules for:
  - Backend readiness failure (> 60s)
  - PostgreSQL/Redis container restart or disk usage > 80%
  - AI inference node heartbeat timeout (> 45s)
  - Backup job failure or missed daily snapshot
