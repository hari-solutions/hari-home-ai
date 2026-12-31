package ai.harihome.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import ai.harihome.app.core.designsystem.HariHomeTheme
import ai.harihome.app.feature.assistant.AssistantScreen
import dagger.hilt.android.AndroidEntryPoint

@AndroidEntryPoint
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            HariHomeTheme {
                AssistantScreen()
            }
        }
    }
}
