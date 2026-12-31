# ADR-0001: Phase 0 Monorepo & Platform Foundation

- **Status:** Accepted
- **Date:** 2026-12-31

## Context

Hari Home AI requires a single shared platform serving a native Android app, an installable PWA, a centralized VPS backend, and an optional outbound-only local Windows 11 AI inference node.

## Decisions

1. **Workspace Layout:** Use `pnpm` workspaces strictly for TypeScript packages (`packages/*`), `apps/backend`, and `apps/pwa`. Keep `apps/android` (Kotlin/Gradle) and `apps/ai-node` (Python) isolated from the TypeScript build.
2. **Backend Framework:** Select **Fastify** (v5) + TypeScript for low memory overhead on Hostinger KVM 2, first-class Zod/schema integration, native WebSocket plugin support, and built-in Pino structured logging.
3. **Database Isolation:** PostgreSQL 17 with UUID primary keys, `household_id` tenant columns mapped via `@map("household_id")`, and Row-Level Security policies (`database/policies/rls.sql`).
4. **PWA Security Posture:** Static-shell-only service worker (no API/household data caching). Session design targets backend-for-frontend HttpOnly secure cookies in Phase 1 (no tokens in `localStorage`).
5. **AI Node Connectivity:** Outbound-only TLS/WSS connection from the Windows 11 node. Zero public ports for Ollama, Whisper.cpp, PostgreSQL, or Redis. Explicit `OFFLINE` state reporting with no fabricated responses.
6. **Honest Platform Capabilities:** Browser capability detection explicitly marks always-on wake word and screen-off listening as unsupported on PWA; real-device validation is required before claiming them on Android.
