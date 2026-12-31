# Shared API Contracts (`/api/v1`)

All client-server communication is versioned under `/api/v1` and defined in `packages/api-contracts`.

Modules covered:
`auth`, `users`, `households`, `members`, `devices`, `conversations`, `messages`, `memory`, `emergency-contacts`, `emergency-events`, `notifications`, `media`, `ai-inference`, `voice-settings`, `audit-logs`.

Standard envelopes:
- Error envelope: `{ error: { code, message, requestId, timestamp, details? } }`
- Cursor pagination: `{ items, nextCursor, hasMore }`

All routes use Zod schemas from `packages/validation` for runtime input validation.

