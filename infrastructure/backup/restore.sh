#!/usr/bin/env bash
# Restore verification template for encrypted PostgreSQL 17 backups.
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "Usage: $0 <path-to-backup.sql.gz.gpg>" >&2
  exit 1
fi

BACKUP_FILE="$1"
: "${POSTGRES_DB:?Set POSTGRES_DB}"
: "${POSTGRES_USER:?Set POSTGRES_USER}"

gpg --decrypt "${BACKUP_FILE}" \
  | gunzip \
  | docker compose -f infrastructure/docker/docker-compose.yml exec -T postgres \
    psql -U "${POSTGRES_USER}" -d "${POSTGRES_DB}"

echo "Restore completed from ${BACKUP_FILE}. Verify row counts and RLS policies."

