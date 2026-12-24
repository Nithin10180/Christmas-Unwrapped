"""CLI helper to generate an Argon2id hash for ADMIN_PASSWORD_HASH.

Usage:
    python -m backend.app.security.hash_password
"""

from getpass import getpass

from backend.app.security.auth import hash_password


def main() -> None:
    pw = getpass("Enter private administrator password (min 12 chars): ")
    if len(pw) < 12:
        raise SystemExit("Password must be at least 12 characters.")
    confirm = getpass("Confirm password: ")
    if pw != confirm:
        raise SystemExit("Passwords do not match.")
    print("\nSet this as ADMIN_PASSWORD_HASH in your private .env or Vercel Environment Variables:\n")
    print(hash_password(pw))


if __name__ == "__main__":
    main()
