"""CLI helper to generate (and optionally save privately to local .env) an Argon2id hash
for ADMIN_PASSWORD_HASH.

Usage:
    python -m backend.app.security.hash_password
    python -m backend.app.security.hash_password --write-env
"""

from __future__ import annotations

import argparse
from getpass import getpass
import os
from pathlib import Path
import re

from backend.app.security.auth import constant_time_equals, hash_password


def _write_env_value(env_path: Path, key: str, value: str) -> None:
    lines: list[str] = []
    if env_path.exists():
        lines = env_path.read_text(encoding="utf-8").splitlines()
    pattern = re.compile(rf"^\s*{re.escape(key)}\s*=")
    replaced = False
    new_lines: list[str] = []
    for line in lines:
        if pattern.match(line):
            new_lines.append(f"{key}={value}")
            replaced = True
        else:
            new_lines.append(line)
    if not replaced:
        new_lines.append(f"{key}={value}")
    env_path.write_text("\n".join(new_lines) + "\n", encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate an Argon2id hash for ADMIN_PASSWORD_HASH.")
    parser.add_argument(
        "--write-env",
        action="store_true",
        help="Safely write ADMIN_PASSWORD_HASH into local .env (never prints plaintext password).",
    )
    args = parser.parse_args()

    pw = getpass("Enter private administrator password (min 12 chars): ")
    if len(pw) < 12:
        raise SystemExit("Password must be at least 12 characters.")
    confirm = getpass("Confirm password: ")
    if pw != confirm:
        raise SystemExit("Passwords do not match.")

    existing_trigger = os.environ.get("ADMIN_ENTRY_TRIGGER", "").strip()
    env_path = Path(__file__).resolve().parents[3] / ".env"
    if not existing_trigger and env_path.exists():
        for line in env_path.read_text(encoding="utf-8").splitlines():
            if line.strip().startswith("ADMIN_ENTRY_TRIGGER="):
                existing_trigger = line.split("=", 1)[1].strip().strip('"').strip("'")
                break
    if existing_trigger and constant_time_equals(pw.strip(), existing_trigger):
        raise SystemExit("Password must not reuse ADMIN_ENTRY_TRIGGER.")

    pw_hash = hash_password(pw)
    if args.write_env:
        _write_env_value(env_path, "ADMIN_PASSWORD_HASH", pw_hash)
        print(f"Saved Argon2id ADMIN_PASSWORD_HASH privately to {env_path.name}.")
        print("Restart your backend server to activate the new administrator password.")
    else:
        print("\nSet this as ADMIN_PASSWORD_HASH in your private .env or Vercel Environment Variables:\n")
        print(pw_hash)


if __name__ == "__main__":
    main()
