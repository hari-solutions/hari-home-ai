package ai.harihome.app.core.designsystem

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

/**
 * Mirrors packages/design-tokens/tokens.json for visual parity with the PWA.
 */
object HariColors {
    val BackgroundPrimary = Color(0xFF0B0F19)
    val BackgroundSecondary = Color(0xFF141B2A)
    val BackgroundElevated = Color(0xFF1A2233)
    val AccentPrimary = Color(0xFF3686F5)
    val AccentPurple = Color(0xFF8257F5)
    val AccentCyan = Color(0xFF35C9FF)
    val TextPrimary = Color(0xFFF5F7FC)
    val TextSecondary = Color(0xFFA0AABD)
    val StatusSuccess = Color(0xFF20C997)
    val StatusWarning = Color(0xFFF5B942)
    val StatusDanger = Color(0xFFF05265)
    val StatusOffline = Color(0xFF6E7B91)
}

private val HariDarkColorScheme = darkColorScheme(
    primary = HariColors.AccentPrimary,
    secondary = HariColors.AccentPurple,
    tertiary = HariColors.AccentCyan,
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
