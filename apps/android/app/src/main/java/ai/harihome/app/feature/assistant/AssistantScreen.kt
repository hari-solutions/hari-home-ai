package ai.harihome.app.feature.assistant

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.unit.dp
import ai.harihome.app.core.designsystem.HariColors
import ai.harihome.app.core.voice.VoiceCapabilityContract
import ai.harihome.app.core.voice.VoiceOrbState

@Composable
fun AssistantScreen(
    orbState: VoiceOrbState = VoiceOrbState.OFFLINE,
    capabilities: VoiceCapabilityContract = VoiceCapabilityContract(),
) {
    val orbBrush = when (orbState) {
        VoiceOrbState.LISTENING -> Brush.radialGradient(listOf(HariColors.AccentCyan, HariColors.StatusSuccess))
        VoiceOrbState.PROCESSING -> Brush.radialGradient(listOf(HariColors.AccentPurple, HariColors.AccentPrimary))
        VoiceOrbState.SPEAKING -> Brush.radialGradient(listOf(HariColors.AccentPrimary, HariColors.AccentCyan))
        VoiceOrbState.IDLE -> Brush.radialGradient(listOf(HariColors.AccentPrimary, HariColors.AccentPurple))
        VoiceOrbState.OFFLINE -> Brush.radialGradient(listOf(HariColors.StatusOffline, HariColors.BackgroundElevated))
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(HariColors.BackgroundPrimary)
            .padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Text(
            text = "Hari Home AI",
            style = MaterialTheme.typography.headlineMedium,
            color = HariColors.TextPrimary,
        )
        Spacer(modifier = Modifier.height(8.dp))
        Text(
            text = "Connected to https://www.a1bandb.com",
            style = MaterialTheme.typography.bodySmall,
            color = HariColors.AccentCyan,
        )
        Spacer(modifier = Modifier.height(36.dp))

        Box(
            modifier = Modifier
                .size(168.dp)
                .clip(CircleShape)
                .background(HariColors.BackgroundSecondary)
                .border(1.5.dp, HariColors.AccentCyan.copy(alpha = 0.35f), CircleShape),
            contentAlignment = Alignment.Center,
        ) {
            Box(
                modifier = Modifier
                    .size(124.dp)
                    .clip(CircleShape)
                    .background(orbBrush),
            )
        }

        Spacer(modifier = Modifier.height(20.dp))
        Text(
            text = orbState.name,
            style = MaterialTheme.typography.labelLarge,
            color = HariColors.TextSecondary,
        )
        Spacer(modifier = Modifier.height(24.dp))

        Column(
            modifier = Modifier
                .clip(RoundedCornerShape(16.dp))
                .background(HariColors.BackgroundSecondary)
                .padding(16.dp),
        ) {
            Text(
                text = "Wake-word model validated: ${capabilities.wakeWordModelValidated}",
                style = MaterialTheme.typography.bodySmall,
                color = HariColors.TextSecondary,
            )
            Text(
                text = "Background listening verified: ${capabilities.backgroundListeningVerifiedOnDevice}",
                style = MaterialTheme.typography.bodySmall,
                color = HariColors.TextSecondary,
            )
        }
    }
}

