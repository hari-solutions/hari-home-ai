# Architecture Overview

Hari Home AI uses a single backend and data layer serving both the PWA and native Android clients.

```text
[Native Android] ──HTTPS / WSS──┐
                                 ├──► [Caddy HTTPS] ──► [Backend (Fastify)] ──► [PostgreSQL 17 + RLS]
[Installable PWA] ──BFF Cookies─┘                           │    │
                                                            │    └──► [Redis 7 (cache/queues)]
[Windows AI Node] ─────────── Outbound WSS Only ────────────┘
  (Ollama, Whisper.cpp, TTS, Wake-word)
```

Key boundaries:

- PWA and Android share `/api/v1` contracts (`packages/api-contracts`).
- Android and AI Node are excluded from the TypeScript/pnpm build.
- Database, Redis, and AI inference ports are never exposed publicly.
