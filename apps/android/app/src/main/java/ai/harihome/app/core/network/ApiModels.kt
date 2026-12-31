package ai.harihome.app.core.network

/**
 * Shared Kotlin DTOs mirroring packages/api-contracts/src/index.ts.
 */
data class AuthUserDto(
    val id: String,
    val email: String,
    val displayName: String,
    val preferredLocale: String,
    val activeHouseholdId: String?,
    val role: String?,
    val createdAt: String,
)

data class AuthSessionResponseDto(
    val user: AuthUserDto,
    val deviceId: String,
    val accessToken: String?,
    val refreshToken: String?,
    val expiresInSeconds: Int,
)

data class HouseholdSummaryDto(
    val id: String,
    val name: String,
    val defaultLocale: String,
    val timezone: String,
    val role: String,
    val createdAt: String,
)

data class DeviceDto(
    val id: String,
    val householdId: String,
    val name: String,
    val platform: String,
    val lastSeenAt: String?,
    val revokedAt: String?,
    val createdAt: String,
)

data class VoiceSettingsDto(
    val preferredLocale: String,
    val wakeWordEnabled: Boolean,
    val speechRate: Float,
    val voiceProfile: String,
    val updatedAt: String?,
)

