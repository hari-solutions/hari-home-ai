package ai.harihome.app.core.network

import ai.harihome.app.core.security.TokenStore
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class DefaultAuthRepository @Inject constructor(
    private val api: HariApiService,
    private val tokenStore: TokenStore,
) : AuthRepository {

    override suspend fun login(
        email: String,
        password: String,
        deviceName: String,
    ): Result<AuthSessionResponseDto> = runCatching {
        val session = api.login(LoginRequestDto(email = email, password = password, deviceName = deviceName)).data
        val access = requireNotNull(session.accessToken) { "Missing access token for Android session." }
        val refresh = requireNotNull(session.refreshToken) { "Missing refresh token for Android session." }
        tokenStore.saveTokens(access, refresh, session.deviceId)
        session
    }

    override suspend fun refresh(): Result<AuthSessionResponseDto> = runCatching {
        val currentRefresh = requireNotNull(tokenStore.getRefreshToken()) { "No refresh token stored." }
        val session = api.refresh(RefreshRequestDto(refreshToken = currentRefresh)).data
        val access = requireNotNull(session.accessToken) { "Missing refreshed access token." }
        val refresh = requireNotNull(session.refreshToken) { "Missing refreshed refresh token." }
        tokenStore.saveTokens(access, refresh, session.deviceId)
        session
    }

    override suspend fun logout(): Result<Unit> = runCatching {
        val currentRefresh = tokenStore.getRefreshToken()
        if (currentRefresh != null) {
            runCatching { api.logout(RefreshRequestDto(refreshToken = currentRefresh)) }
        }
        tokenStore.clear()
    }

    override suspend fun fetchCurrentUser(): Result<AuthUserDto> = runCatching {
        api.me().data
    }

    override suspend fun listDevices(): Result<List<DeviceDto>> = runCatching {
        api.listDevices().data
    }

    override suspend fun revokeDevice(deviceId: String): Result<Unit> = runCatching {
        api.revokeDevice(deviceId)
    }
}

