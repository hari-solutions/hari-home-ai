"""Hari Home AI — Local AI Inference Node Scaffold.

Security invariant:
- Connects OUTBOUND ONLY to the VPS backend control plane over TLS/WSS.
- NEVER expose Ollama, Whisper.cpp, TTS, PostgreSQL, or Redis ports publicly.
- If disconnected or any adapter is unconfigured, report OFFLINE/DEGRADED explicitly
  and NEVER fabricate AI output.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Literal

NodeStatus = Literal["ONLINE", "OFFLINE", "DEGRADED", "MAINTENANCE"]


@dataclass(frozen=True)
class AdapterCapabilities:
    llm: bool = False
    stt: bool = False
    tts: bool = False
    wake_word: bool = False


@dataclass(frozen=True)
class NodeConfig:
    control_plane_ws_url: str
    node_token: str
    ollama_base_url: str = "http://127.0.0.1:11434"
    whisper_binary_path: str = ""
    tts_engine: str = "unconfigured"
    wake_word_model_path: str = ""
    heartbeat_interval_seconds: int = 15


@dataclass
class NodeState:
    status: NodeStatus = "OFFLINE"
    capabilities: AdapterCapabilities = field(default_factory=AdapterCapabilities)

    def to_heartbeat_payload(self) -> dict[str, object]:
        return {
            "status": self.status,
            "capabilities": {
                "llm": self.capabilities.llm,
                "stt": self.capabilities.stt,
                "tts": self.capabilities.tts,
                "wakeWord": self.capabilities.wake_word,
            },
        }


if __name__ == "__main__":
    state = NodeState()
    print(f"Hari AI Node Phase 0 scaffold — status={state.status}")

