#!/usr/bin/env python3
"""Read-only live connectivity diagnostic for Supabase, Redis, and Clerk JWKS.

Safe for production inspection:
- Never prints secret values or credentials.
- Performs only read-only table count queries against Supabase.
- Performs only PING + server info against Redis (no writes, no flush).
"""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path
from urllib.parse import urlparse

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "backend"))

load_dotenv(ROOT / ".env", override=False)
load_dotenv(ROOT / "backend" / ".env", override=False)


def check_supabase() -> dict:
    try:
        from db.supabase_client import get_supabase_client

        db = get_supabase_client()
        tables = {}
        for name in (
            "users",
            "user_credentials",
            "scrape_history",
            "sent_reminders",
            "scraping_errors",
            "notification_dedup",
        ):
            res = db.table(name).select("*", count="exact", head=True).execute()
            tables[name] = res.count
        return {"ok": True, "tables": tables}
    except Exception as exc:
        return {"ok": False, "error": type(exc).__name__}


def check_redis() -> dict:
    url = next(
        (
            val
            for key in ("REDIS_URL", "CELERY_BROKER_URL", "UPSTASH_REDIS_URL")
            if (val := os.getenv(key, "")).startswith(("redis://", "rediss://"))
        ),
        "",
    )
    if not url:
        return {"ok": False, "error": "no_redis_url"}
    parsed = urlparse(url)
    try:
        from core.redis_store import get_redis

        client = get_redis()
        if client is None:
            return {"ok": False, "error": "client_unavailable"}
        pong = bool(client.ping())
        info = client.info("server")
        return {
            "ok": pong,
            "scheme": parsed.scheme,
            "host": parsed.hostname,
            "port": parsed.port,
            "redis_version": info.get("redis_version"),
        }
    except Exception as exc:
        return {
            "ok": False,
            "scheme": parsed.scheme,
            "host": parsed.hostname,
            "port": parsed.port,
            "error": type(exc).__name__,
        }


def check_clerk_jwks() -> dict:
    try:
        from core.auth import clerk_jwks

        return {"ok": bool(clerk_jwks.ready())}
    except Exception as exc:
        return {"ok": False, "error": type(exc).__name__}


def main() -> int:
    report = {
        "supabase": check_supabase(),
        "redis": check_redis(),
        "clerk_jwks": check_clerk_jwks(),
    }
    print(json.dumps(report, indent=2))
    all_ok = all(section.get("ok") for section in report.values())
    return 0 if all_ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
