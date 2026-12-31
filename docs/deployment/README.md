# Deployment & Environments

Environments:

- **development**: Local workstation (Docker/PostgreSQL/Redis + local pnpm dev servers).
- **staging**: Isolated VPS/compose stack mirroring production HTTPS and RLS.
- **production**: Hostinger KVM 2, Ubuntu 24.04 LTS, Docker Compose, Caddy, PostgreSQL 17, Redis 7.

Rollback principles:

- Tag container images immutably per commit SHA.
- Keep database migrations backward-compatible where practical.
- Test encrypted backups via `infrastructure/backup/restore.sh` before relying on them.
