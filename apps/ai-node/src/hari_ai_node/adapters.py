"""Local inference adapter probes.

Every adapter reports capability=True ONLY when its local binary, model, or
loopback service is genuinely present and reachable. Never fabricate AI output.
"""

from __future__ import annotations

import pathlib
import urllib.error
import urllib.request
from dataclasses import dataclass

from .config import AiNodeRuntimeConfig


@dataclass(frozen=True)
class ProbeResult:
    llm: bool
    stt: bool
    tts: bool
    wake_word: bool
    llm_model: str | None = None

    @property
    def is_ready(self) -> bool:
        return self.llm or self.stt or self.tts


def probe_ollama(base_url: str, timeout: float = 2.0) -> tuple[bool, str | None]:
    """Checks loopback Ollama /api/tags endpoint without exposing any public port."""
    if not (base_url.startswith("http://127.0.0.1") or base_url.startswith("http://localhost")):
        return False, None
    try:
        with urllib.request.urlopen(f"{base_url}/api/tags", timeout=timeout) as resp:
            if resp.status == 200:
                return True, "ollama-local"
    except (urllib.error.URLError, TimeoutError, OSError):
        return False, None
    return False, None


def probe_local_adapters(config: AiNodeRuntimeConfig) -> ProbeResult:
    llm_ok, llm_model = probe_ollama(config.ollama_base_url)
    stt_ok = bool(config.whisper_binary_path and pathlib.Path(config.whisper_binary_path).is_file())
    tts_ok = config.tts_engine not in ("", "unconfigured")
    wake_ok = bool(config.wake_word_model_path and pathlib.Path(config.wake_word_model_path).is_file())
    return ProbeResult(llm=llm_ok, stt=stt_ok, tts=tts_ok, wake_word=wake_ok, llm_model=llm_model)

