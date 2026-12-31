package ai.harihome.app.core.network

/**
 * Shared versioned API route constants mirroring packages/api-contracts.
 */
object ApiConfig {
    const val API_VERSION = "v1"
    const val API_BASE_PATH = "/api/$API_VERSION"

    const val AUTH_REGISTER = "$API_BASE_PATH/auth/register"
    const val AUTH_LOGIN = "$API_BASE_PATH/auth/login"
    const val AUTH_REFRESH = "$API_BASE_PATH/auth/refresh"
    const val AUTH_LOGOUT = "$API_BASE_PATH/auth/logout"
    const val AUTH_ME = "$API_BASE_PATH/auth/me"

    const val HOUSEHOLDS = "$API_BASE_PATH/households"
    const val DEVICES = "$API_BASE_PATH/devices"
}

