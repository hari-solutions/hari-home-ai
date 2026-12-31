package ai.harihome.app.core.network

import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.Path

data class ApiEnvelope<T>(val data: T)

data class LoginRequestDto(
    val email: String,
    val password: String,
    val deviceName: String,
    val platform: String = "ANDROID",
)

data class RefreshRequestDto(
    val refreshToken: String,
)

/**
 * Retrofit service matching packages/api-contracts/src/index.ts.
 */
interface HariApiService {
    @POST(ApiConfig.AUTH_LOGIN)
    suspend fun login(@Body request: LoginRequestDto): ApiEnvelope<AuthSessionResponseDto>

    @POST(ApiConfig.AUTH_REFRESH)
    suspend fun refresh(@Body request: RefreshRequestDto): ApiEnvelope<AuthSessionResponseDto>

    @POST(ApiConfig.AUTH_LOGOUT)
    suspend fun logout(@Body request: RefreshRequestDto)

    @GET(ApiConfig.AUTH_ME)
    suspend fun me(): ApiEnvelope<AuthUserDto>

    @GET(ApiConfig.DEVICES)
    suspend fun listDevices(): ApiEnvelope<List<DeviceDto>>

    @POST("${ApiConfig.DEVICES}/{deviceId}/revoke")
    suspend fun revokeDevice(@Path("deviceId") deviceId: String)
}

