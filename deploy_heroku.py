"""Validate local configuration and optionally push committed HEAD to Heroku."""

import argparse
import os
from pathlib import Path
import re
import subprocess
from urllib.parse import urlsplit

from dotenv import dotenv_values

ROOT = Path(__file__).resolve().parent
REQUIRED = (
    "SECRET_KEY", "SUPABASE_URL", "SUPABASE_SERVICE_KEY", "CLERK_ISSUER",
    "CLERK_WEBHOOK_SIGNING_SECRET", "CELERY_BROKER_URL", "CELERY_RESULT_BACKEND",
)


def validate(values):
    errors = [f"{name} is required" for name in REQUIRED if not (values.get(name) or "").strip()]
    for name, schemes in {
        "SUPABASE_URL": {"https"},
        "CLERK_ISSUER": {"https"},
        "CELERY_BROKER_URL": {"rediss", "redis"},
        "CELERY_RESULT_BACKEND": {"rediss", "redis"},
    }.items():
        if not values.get(name):
            continue
        try:
            url = urlsplit(values[name])
            valid = url.scheme in schemes and bool(url.hostname)
            if name == "CLERK_ISSUER":
                valid = valid and not any((url.username, url.password, url.query, url.fragment)) and url.path in ("", "/")
        except ValueError:
            valid = False
        if not valid:
            errors.append(f"{name} has an invalid URL")
    return errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--env-file", type=Path, help="Read additional local config without displaying it")
    parser.add_argument("--app", help="Heroku app name")
    parser.add_argument("--deploy", action="store_true", help="Push committed HEAD to the named Heroku app")
    args = parser.parse_args()
    if args.deploy and not re.fullmatch(r"[a-z][a-z0-9-]{1,28}[a-z0-9]", args.app or ""):
        parser.error("--deploy requires a valid --app name")
    if args.env_file and not args.env_file.is_file():
        parser.error("The selected environment file is unavailable")
    values = {**(dotenv_values(args.env_file, interpolate=False) if args.env_file else {}), **os.environ}
    errors = validate(values)
    if errors:
        print("Configuration validation failed")
        for error in errors:
            print(f"- {error}")
        return 1
    if not args.deploy:
        print("Configuration validation passed")
        return 0

    try:
        subprocess.run(
            ["git", "push", f"https://git.heroku.com/{args.app}.git", "HEAD:refs/heads/main"],
            cwd=ROOT, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            stdin=subprocess.DEVNULL, env={**os.environ, "GIT_TERMINAL_PROMPT": "0"},
        )
    except (OSError, subprocess.CalledProcessError):
        print("Heroku push failed. Check Git authentication and the Heroku activity log.")
        return 1
    print("Heroku push completed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
