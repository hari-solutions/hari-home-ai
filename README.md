# Hari Home AI

Production-grade multilingual household AI assistant built as one shared platform with:

- **Backend** (`apps/backend`): Fastify 5 + TypeScript + Prisma + PostgreSQL 17 + Redis 7 + WebSocket + Pino.
- **PWA** (`apps/pwa`): Next.js 15 + React 19 + TypeScript + Tailwind CSS (installable, dark design system, static-only service worker).
- **Android** (`apps/android`): Native Kotlin + Jetpack Compose + MVVM + Clean Architecture + Hilt + Room + Media3 (isolated from the pnpm/TypeScript build).
- **Local AI Inference Node** (`apps/ai-node`): Optional Windows 11 outbound-only worker (Ollama, Whisper.cpp, multilingual TTS, wake-word adapters).
- **Shared Packages** (`packages/*`): `shared-types`, `validation`, `api-contracts`, `design-tokens`.
- **Database** (`database/`): Prisma schema and PostgreSQL 17 Row-Level Security (RLS) policies.
- **Infrastructure** (`infrastructure/`): Docker Compose (Hostinger KVM 2), Caddy, encrypted backup/restore templates, monitoring plan.

> **Current Phase:** Phase 0 (Project foundation and architecture scaffold). Do not treat scaffolding as production-ready.

## Documentation Index

- [Architecture Overview](docs/architecture/README.md)
- [API Contracts](docs/api/README.md)
- [Database & RLS](docs/database/README.md)
- [Security Baseline](docs/security/README.md)
- [Deployment & Environments](docs/deployment/README.md)
- [Testing Strategy](docs/testing/README.md)
- [ADR-0001: Phase 0 Foundation](docs/decisions/ADR-0001-phase0-foundation.md)

## Quick Commands (requires healthy Node.js 22+ & pnpm 9+)

```bash
pnpm install
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```
