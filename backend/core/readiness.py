from threading import Lock
from time import monotonic

from core.auth import clerk_jwks
from core.redis_store import get_redis
from db.supabase_client import get_supabase_client

_lock = Lock()
_expires = 0.0
_cached = {}


def _check_supabase():
    get_supabase_client().table("users").select("id", head=True).limit(1).execute()
    return True


def _check_redis():
    redis = get_redis()
    return redis is not None and redis.ping()


def readiness() -> dict[str, bool]:
    global _expires, _cached
    with _lock:
        if monotonic() >= _expires:
            checks = {
                "supabase": _check_supabase,
                "redis": _check_redis,
                "clerk_jwks": clerk_jwks.ready,
            }
            checked = {}
            for name, probe in checks.items():
                try:
                    checked[name] = bool(probe())
                except Exception:
                    checked[name] = False
            _cached = checked
            _expires = monotonic() + 30
        return _cached.copy()
