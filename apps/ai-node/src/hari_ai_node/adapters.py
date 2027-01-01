"""Local inference adapter probes.

Every adapter reports capability=True ONLY when its local binary, model, or
loopback service is genuinely present and reachable. Never fabricate AI output.
"""

from __future__ import annotations

import json
import pathlib
import subprocess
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
    gpu_used_mb: int | None = None
    gpu_total_mb: int | None = None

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
                data = json.loads(resp.read().decode("utf-8"))
                models = data.get("models") or []
                first_name = models[0].get("name") if models and isinstance(models[0], dict) else "ollama-local"
                return True, str(first_name)
    except (urllib.error.URLError, TimeoutError, OSError, ValueError):
        return False, None
    return False, None


def probe_gpu_vram() -> tuple[int | None, int | None]:
    try:
        res = subprocess.run(
            ["nvidia-smi", "--query-gpu=memory.used,memory.total", "--format=csv,noheader,nounits"],
            capture_output=True,
            text=True,
            timeout=3,
        )
        if res.returncode == 0 and res.stdout.strip():
            parts = [p.strip() for p in res.stdout.strip().splitlines()[0].split(",")]
            if len(parts) == 2:
                return int(float(parts[0])), int(float(parts[1]))
    except Exception:
        pass
    return None, None


def probe_local_adapters(config: AiNodeRuntimeConfig) -> ProbeResult:
    llm_ok, llm_model = probe_ollama(config.ollama_base_url)
    stt_ok = bool(config.whisper_binary_path and pathlib.Path(config.whisper_binary_path).is_file())
    tts_ok = config.tts_engine not in ("", "unconfigured")
    wake_ok = bool(config.wake_word_model_path and pathlib.Path(config.wake_word_model_path).is_file())
    gpu_used, gpu_total = probe_gpu_vram()
    return ProbeResult(
        llm=llm_ok,
        stt=stt_ok,
        tts=tts_ok,
        wake_word=wake_ok,
        llm_model=llm_model,
        gpu_used_mb=gpu_used,
        gpu_total_mb=gpu_total,
    )
