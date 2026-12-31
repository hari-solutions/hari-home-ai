package ai.harihome.app.core.designsystem

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

/**
 * Mirrors packages/design-tokens/tokens.json for visual parity with the PWA.
 */
object HariColors {
    val BackgroundPrimary = Color(0xFF111318)
    val BackgroundSecondary = Color(0xFF1A1F29)
    val BackgroundElevated = Color(0xFF212734)
    val AccentPrimary = Color(0xFF3686F5)
    val AccentPurple = Color(0xFF7C5CFF)
    val AccentPurpleSoft = Color(0xFF9B87F5)
    val TextPrimary = Color(0xFFF5F7FA)
    val TextSecondary = Color(0xFFA7B0C0)
    val StatusSuccess = Color(0xFF30D158)
    val StatusWarning = Color(0xFFFFD60A)
    val StatusDanger = Color(0xFFFF453A)
    val StatusOffline = Color(0xFF6E7787)
}

private val HariDarkColorScheme = darkColorScheme(
    primary = HariColors.AccentPrimary,
    secondary = HariColors.AccentPurple,
    background = HariColors.BackgroundPrimary,
    surface = HariColors.BackgroundSecondary,
    onPrimary = Color.White,
    onBackground = HariColors.TextPrimary,
    onSurface = HariColors.TextPrimary,
    error = HariColors.StatusDanger,
)

@Composable
fun HariHomeTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = HariDarkColorScheme,
        content = content,
    )
}

