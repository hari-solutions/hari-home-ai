# ADR-0002: 100% Cloud AI Inference on VPS

- **Status:** Accepted
- **Date:** 2027-01-01

## Context
The household owner cannot keep a Windows 11 desktop PC powered on 24/7. Hari Home AI must remain available 24/7 from the VPS (`https://www.a1bandb.com`) for both the PWA and Android clients.

## Decision
1. Add a server-side Cloud AI inference provider (`apps/backend/src/lib/cloud-ai.ts`) supporting **OpenAI** (`OPENAI_API_KEY`, default `gpt-4o-mini`) and **Google Gemini** (`GEMINI_API_KEY`, default `gemini-2.5-flash`).
2. Keep the local Windows AI node (`apps/ai-node`) optional; if a local node is online it can still be used, otherwise the backend routes `LLM_CHAT` jobs directly to the configured cloud provider 24/7.
3. Preserve the strict honesty invariant: if neither a cloud API key nor an online local node is available, return `503 AI_NODE_OFFLINE` and never fabricate responses.
4. Keep sensitive encrypted fields (`emergency_contacts.phoneEnc`) excluded from cloud prompts.

