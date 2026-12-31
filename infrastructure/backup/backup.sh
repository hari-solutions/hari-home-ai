#!/usr/bin/env bash
# Encrypted PostgreSQL 17 backup script template (run on VPS cron).
set -euo pipefail

: "${POSTGRES_DB:?Set POSTGRES_DB}"
: "${POSTGRES_USER:?Set POSTGRES_USER}"
: "${BACKUP_GPG_RECIPIENT:?Set BACKUP_GPG_RECIPIENT}"

BACKUP_DIR="${BACKUP_DIR:-/var/backups/hari-home-ai}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_FILE="${BACKUP_DIR}/${POSTGRES_DB}_${TIMESTAMP}.sql.gz.gpg"

mkdir -p "${BACKUP_DIR}"
docker compose -f infrastructure/docker/docker-compose.yml exec -T postgres \
  pg_dump -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" \
  | gzip -9 \
  | gpg --batch --yes --encrypt --recipient "${BACKUP_GPG_RECIPIENT}" --output "${OUT_FILE}"

echo "Encrypted backup written to ${OUT_FILE}"

