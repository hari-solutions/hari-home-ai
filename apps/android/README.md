# Hari Home AI — Native Android Client

Kotlin + Jetpack Compose + MVVM + Clean Architecture + Hilt + Coroutines/Flow + Room + Media3.

This project is intentionally excluded from the `pnpm` / TypeScript workspace.

## Phase 0 Status

- Gradle Kotlin DSL structure (`settings.gradle.kts`, `build.gradle.kts`, `gradle/libs.versions.toml`, `app/build.gradle.kts`).
- Compose dark theme aligned with `packages/design-tokens/tokens.json`.
- `VoiceOrbState` contract mirrored from `packages/shared-types`.
- Clean Architecture layers to expand in Phase 1+: `core/network`, `core/database`, `core/security`, `feature/*`.

## Important Capability Notice

Wake phrases ("Hey Hari" and "હે હરી"), foreground microphone service, and screen-off voice operation are **not yet implemented or validated** on physical Android devices. Do not claim reliable background listening until real-device verification passes.
