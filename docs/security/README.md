# Security Baseline

Phase 0 structural guarantees and Phase 1+ targets:

- **Password hashing (Phase 1):** Argon2id.
- **Sessions & tokens (Phase 1):** Access + rotating refresh tokens, revocation, device session management. PWA uses HttpOnly secure cookies (never `localStorage`).
- **Tenant isolation:** Household-level authorization + PostgreSQL RLS (`FORCE ROW LEVEL SECURITY`).
- **Transport:** HTTPS everywhere via Caddy with HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`.
- **Network exposure:** PostgreSQL, Redis, Ollama, Whisper.cpp, and AI node ports are strictly internal/loopback or outbound-only.
- **Service Worker:** Static shell only; zero caching of API responses or household data.
- **Logging:** Pino structured logging with authorization/cookie/secret redaction.
- **Backups:** GPG-encrypted `pg_dump` templates (`infrastructure/backup/`).

