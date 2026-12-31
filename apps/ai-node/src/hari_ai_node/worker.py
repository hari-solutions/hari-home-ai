"""Outbound-only worker loop for the local Windows 11 AI inference node.

Polls the VPS control plane for queued jobs, runs local Ollama inference over
loopback (127.0.0.1 only), and reports either the real model output or FAILED.
NEVER fabricates AI responses.
"""

from __future__ import annotations

import json
import time
import urllib.error
import urllib.request

from .config import AiNodeRuntimeConfig
from .heartbeat import send_heartbeat


def call_local_ollama_chat(
    ollama_base_url: str,
    model: str,
    messages: list[dict[str, str]],
    timeout: float = 120.0,
) -> str:
    if not (ollama_base_url.startswith("http://127.0.0.1") or ollama_base_url.startswith("http://localhost")):
        raise ValueError("Ollama base URL must be loopback only.")

    body = json.dumps({"model": model, "messages": messages, "stream": False}).encode("utf-8")
    req = urllib.request.Request(
        f"{ollama_base_url}/api/chat",
        data=body,
        method="POST",
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        parsed = json.loads(resp.read().decode("utf-8"))
        content = parsed.get("message", {}).get("content", "")
        if not isinstance(content, str) or not content.strip():
            raise RuntimeError("Empty response from local Ollama model.")
        return content.strip()


def claim_next_job(config: AiNodeRuntimeConfig, timeout: float = 10.0) -> dict[str, object] | None:
    req = urllib.request.Request(
        f"{config.control_plane_api_url}/api/v1/ai/nodes/jobs/claim",
        data=b"{}",
        method="POST",
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {config.node_token}",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        if resp.status == 204:
            return None
        payload = json.loads(resp.read().decode("utf-8"))
        return payload.get("data")


def complete_job(
    config: AiNodeRuntimeConfig,
    job_id: str,
    status: str,
    assistant_text: str | None = None,
    error_code: str | None = None,
) -> None:
    body_obj: dict[str, object] = {"status": status}
    if assistant_text:
        body_obj["assistantText"] = assistant_text
    if error_code:
        body_obj["errorCode"] = error_code

    req = urllib.request.Request(
        f"{config.control_plane_api_url}/api/v1/ai/nodes/jobs/{job_id}/complete",
        data=json.dumps(body_obj).encode("utf-8"),
        method="POST",
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {config.node_token}",
        },
    )
    with urllib.request.urlopen(req, timeout=10.0):
        return


def run_worker_forever(config: AiNodeRuntimeConfig, ollama_model: str = "llama3.2:3b") -> None:
    last_heartbeat = 0.0
    while True:
        now = time.monotonic()
        if now - last_heartbeat >= config.heartbeat_interval_seconds:
            try:
                send_heartbeat(config)
                last_heartbeat = now
            except Exception as exc:
                print(f"[heartbeat] error: {exc}")

        try:
            job = claim_next_job(config)
        except Exception as exc:
            print(f"[claim] error: {exc}")
            time.sleep(3.0)
            continue

        if not job:
            time.sleep(1.5)
            continue

        job_id = str(job["id"])
        raw_messages = job.get("messages") or []
        ollama_msgs = [
            {"role": str(m["role"]).lower(), "content": str(m["content"])}
            for m in raw_messages
            if isinstance(m, dict)
        ]
        try:
            reply = call_local_ollama_chat(config.ollama_base_url, ollama_model, ollama_msgs)
            complete_job(config, job_id, status="COMPLETED", assistant_text=reply)
        except Exception as exc:
            print(f"[job {job_id}] failed: {exc}")
            complete_job(config, job_id, status="FAILED", error_code="LOCAL_INFERENCE_FAILED")


if __name__ == "__main__":
    cfg = AiNodeRuntimeConfig.from_env()
    run_worker_forever(cfg)

