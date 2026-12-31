#!/usr/bin/env python3
"""Preflight environment variable validator for Hari Home AI staging/production.

Usage:
    python infrastructure/scripts/verify-env.py .env
"""

from __future__ import annotations

import base64
import pathlib
import sys

REQUIRED_KEYS = [
    "DATABASE_URL",
    "REDIS_URL",
    "COOKIE_SECRET",
    "JWT_ACCESS_SECRET",
    "JWT_REFRESH_SECRET",
    "ENCRYPTION_MASTER_KEY_BASE64",
    "CORS_ALLOWED_ORIGINS",
]

MIN_LENGTH_KEYS = {
    "COOKIE_SECRET": 32,
    "JWT_ACCESS_SECRET": 32,
    "JWT_REFRESH_SECRET": 32,
}


def parse_env_file(path: pathlib.Path) -> dict[str, str]:
    values: dict[str, str] = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or "=" not in stripped:
            continue
        key, val = stripped.split("=", 1)
        values[key.strip()] = val.strip()
    return values


def validate_env(values: dict[str, str]) -> list[str]:
    errors: list[str] = []
    for key in REQUIRED_KEYS:
        val = values.get(key, "")
        if not val:
            errors.append(f"Missing or empty: {key}")
            continue
        if "replace-with" in val.lower():
            errors.append(f"Placeholder value still set for: {key}")
        min_len = MIN_LENGTH_KEYS.get(key)
        if min_len and len(val) < min_len:
            errors.append(f"{key} must be at least {min_len} characters (got {len(val)})")

    master_key_b64 = values.get("ENCRYPTION_MASTER_KEY_BASE64", "")
    if master_key_b64 and "replace-with" not in master_key_b64.lower():
        try:
            decoded = base64.b64decode(master_key_b64, validate=True)
            if len(decoded) != 32:
                errors.append(f"ENCRYPTION_MASTER_KEY_BASE64 must decode to 32 bytes (got {len(decoded)})")
        except Exception as exc:
            errors.append(f"ENCRYPTION_MASTER_KEY_BASE64 is not valid base64: {exc}")

    return errors


def main() -> int:
    if len(sys.argv) != 2:
        print("Usage: python infrastructure/scripts/verify-env.py <path-to-env-file>", file=sys.stderr)
        return 2
    path = pathlib.Path(sys.argv[1])
    if not path.is_file():
        print(f"File not found: {path}", file=sys.stderr)
        return 2
    errors = validate_env(parse_env_file(path))
    if errors:
        print("ENV PREFLIGHT FAILED:")
        for err in errors:
            print(f" - {err}")
        return 1
    print("ENV PREFLIGHT PASSED")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

