package ai.harihome.app.core.security

/**
 * Contract for secure token storage on Android.
 * Production implementation MUST use Android Keystore-backed encrypted storage
 * (never plaintext SharedPreferences).
 */
interface TokenStore {
    suspend fun saveTokens(accessToken: String, refreshToken: String, deviceId: String)
    suspend fun getAccessToken(): String?
    suspend fun getRefreshToken(): String?
    suspend fun clear()
}

