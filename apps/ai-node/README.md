# Hari Home AI — Local AI Inference Node (`apps/ai-node`)

Target hardware (optional local node):

- Windows 11
- Intel i7 4th Generation
- NVIDIA RTX 2060 Super 8 GB
- 16 GB RAM initially

Planned local engines:

- **Ollama** (bound to `127.0.0.1` only)
- **Whisper.cpp** (speech recognition)
- **Validated multilingual TTS engine** (English, Gujarati, Hindi)
- **Validated custom wake-word model** (if supported)

Security rules:

- Outbound-only connection to the VPS backend.
- Zero public listening ports.
- Report `OFFLINE` explicitly when disconnected; never fabricate AI output.
