package ai.harihome.app.core.network

/**
 * Clean Architecture repository contract matching /api/v1/auth and /api/v1/devices.
 * Concrete OkHttp/Retrofit implementation wires in during native Android build phase.
 */
interface AuthRepository {
    suspend fun login(email: String, password: String, deviceName: String): Result<AuthSessionResponseDto>
    suspend fun refresh(): Result<AuthSessionResponseDto>
    suspend fun logout(): Result<Unit>
    suspend fun fetchCurrentUser(): Result<AuthUserDto>
    suspend fun listDevices(): Result<List<DeviceDto>>
    suspend fun revokeDevice(deviceId: String): Result<Unit>
}

