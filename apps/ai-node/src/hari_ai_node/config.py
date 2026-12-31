"""Environment-based configuration for the optional local AI inference node."""

from __future__ import annotations

import os
from dataclasses import dataclass


@dataclass(frozen=True)
class AiNodeRuntimeConfig:
    control_plane_api_url: str
    node_id: str
    node_token: str
    ollama_base_url: str = "http://127.0.0.1:11434"
    whisper_binary_path: str = ""
    tts_engine: str = "unconfigured"
    wake_word_model_path: str = ""
    heartbeat_interval_seconds: int = 15

    @classmethod
    def from_env(cls) -> "AiNodeRuntimeConfig":
        control_plane_api_url = os.environ.get("CONTROL_PLANE_API_URL", "").rstrip("/")
        node_id = os.environ.get("AI_NODE_ID", "").strip()
        node_token = os.environ.get("AI_NODE_TOKEN", "").strip()
        if not control_plane_api_url or not node_id or not node_token:
            raise ValueError(
                "CONTROL_PLANE_API_URL, AI_NODE_ID, and AI_NODE_TOKEN are required.",
            )
        return cls(
            control_plane_api_url=control_plane_api_url,
            node_id=node_id,
            node_token=node_token,
            ollama_base_url=os.environ.get("OLLAMA_BASE_URL", "http://127.0.0.1:11434").rstrip("/"),
            whisper_binary_path=os.environ.get("WHISPER_BINARY_PATH", "").strip(),
            tts_engine=os.environ.get("TTS_ENGINE", "unconfigured").strip(),
            wake_word_model_path=os.environ.get("WAKE_WORD_MODEL_PATH", "").strip(),
            heartbeat_interval_seconds=int(os.environ.get("HEARTBEAT_INTERVAL_SECONDS", "15")),
        )

