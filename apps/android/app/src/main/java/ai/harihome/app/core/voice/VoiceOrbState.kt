package ai.harihome.app.core.voice

/**
 * Mirrors VoiceOrbState in packages/shared-types.
 *
 * NOTE: Wake phrases ("Hey Hari" / "હે હરી"), foreground microphone service,
 * and screen-off voice operation MUST be verified on real Android devices
 * and target OS versions before claiming reliable background listening.
 */
enum class VoiceOrbState {
    IDLE,
    LISTENING,
    PROCESSING,
    SPEAKING,
    OFFLINE,
}

data class VoiceCapabilityContract(
    val wakeWordModelValidated: Boolean = false,
    val backgroundListeningVerifiedOnDevice: Boolean = false,
)

