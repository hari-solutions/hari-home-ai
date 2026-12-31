package ai.harihome.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import ai.harihome.app.core.designsystem.HariColors
import ai.harihome.app.core.designsystem.HariHomeTheme
import dagger.hilt.android.AndroidEntryPoint

@AndroidEntryPoint
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            HariHomeTheme {
                Phase0Shell()
            }
        }
    }
}

@Composable
private fun Phase0Shell() {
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
            color = HariColors.TextPrimary,
        )
        Text(
            text = "Android Phase 0 Foundation — Backend & AI Node Not Connected",
            color = HariColors.TextSecondary,
            modifier = Modifier.padding(top = 8.dp),
        )
    }
}

