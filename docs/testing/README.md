# Testing Strategy

Planned verification layers across phases:
1. **Static checks:** Prettier formatting, TypeScript `typecheck`, ESLint, Prisma schema validation, Python `compileall`.
2. **Unit tests:** Vitest (backend/packages), JUnit (Android), pytest (AI node).
3. **Integration tests:** PostgreSQL 17 + RLS isolation tests (verifying cross-household denial), Redis queue tests.
4. **Contract tests:** Shared `/api/v1` schema verification across backend, PWA, and Android.
5. **PWA tests:** Installability audit, service worker static-only verification, offline fallback.
6. **Android device tests:** Physical device verification for permissions, foreground microphone service, wake-word accuracy ("Hey Hari" / "હે હરી"), and screen-off behavior.
7. **Security & restore tests:** Rate limiting, auth/refresh rotation, WebSocket auth, backup decryption and restore test.

