"""Outbound-only HTTPS heartbeat reporter for the local AI inference node."""

from __future__ import annotations

import json
import urllib.request

from .adapters import probe_local_adapters
from .config import AiNodeRuntimeConfig


def build_heartbeat_payload(config: AiNodeRuntimeConfig) -> dict[str, object]:
    probe = probe_local_adapters(config)
    status = "ONLINE" if probe.is_ready else "OFFLINE"
    models: dict[str, str] = {}
    if probe.llm_model:
        models["llm"] = probe.llm_model

    metrics: dict[str, object] = {}
    if probe.gpu_used_mb is not None:
        metrics["gpuMemoryUsedMb"] = probe.gpu_used_mb
    if probe.gpu_total_mb is not None:
        metrics["gpuMemoryTotalMb"] = probe.gpu_total_mb

    return {
        "nodeId": config.node_id,
        "status": status,
        "capabilities": {
            "llm": probe.llm,
            "stt": probe.stt,
            "tts": probe.tts,
            "wakeWord": probe.wake_word,
        },
        "models": models,
        "metrics": metrics,
    }


def send_heartbeat(config: AiNodeRuntimeConfig, timeout: float = 5.0) -> int:
    url = f"{config.control_plane_api_url}/api/v1/ai/nodes/heartbeat"
    payload = json.dumps(build_heartbeat_payload(config)).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        method="POST",
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {config.node_token}",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return int(resp.status)
