from __future__ import annotations

import os
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from hari_ai_node.adapters import probe_ollama
from hari_ai_node.config import AiNodeRuntimeConfig
from hari_ai_node.heartbeat import build_heartbeat_payload
from hari_ai_node.worker import call_local_ollama_chat


class AiNodeTests(unittest.TestCase):
    def test_config_requires_control_plane_fields(self) -> None:
        with patch.dict(os.environ, {}, clear=True):
            with self.assertRaises(ValueError):
                AiNodeRuntimeConfig.from_env()

    def test_probe_ollama_rejects_non_loopback_urls(self) -> None:
        ok, model = probe_ollama("https://public-example.com:11434")
        self.assertFalse(ok)
        self.assertIsNone(model)

    def test_heartbeat_reports_offline_when_adapters_unavailable(self) -> None:
        cfg = AiNodeRuntimeConfig(
            control_plane_api_url="https://api.example.com",
            node_id="00000000-0000-0000-0000-000000000001",
            node_token="test-token",
            ollama_base_url="http://127.0.0.1:11999",
        )
        payload = build_heartbeat_payload(cfg)
        self.assertEqual(payload["status"], "OFFLINE")
        self.assertEqual(
            payload["capabilities"],
            {"llm": False, "stt": False, "tts": False, "wakeWord": False},
        )

    def test_ollama_chat_rejects_non_loopback_urls(self) -> None:
        with self.assertRaises(ValueError):
            call_local_ollama_chat("https://evil.example.com:11434", "llama3.2", [])


if __name__ == "__main__":
    unittest.main()

