import os
from functools import lru_cache
from threading import Lock
from time import monotonic

from redis import Redis
from redis.exceptions import RedisError


@lru_cache(maxsize=1)
def get_redis() -> Redis | None:
    url = next(
        (value for name in ("REDIS_URL", "CELERY_BROKER_URL", "UPSTASH_REDIS_URL")
         if (value := os.getenv(name, "")).startswith(("redis://", "rediss://"))),
        "",
    )
    if not url:
        return None
    if url.startswith("rediss://"):
        from celery_app import require_redis_tls
        url = require_redis_tls(url)
    tls = {"ssl_check_hostname": True} if url.startswith("rediss://") else {}
    return Redis.from_url(url, decode_responses=True, socket_connect_timeout=2, socket_timeout=2, **tls)


_COMPARE = """
if redis.call('GET', KEYS[1]) ~= ARGV[1] then return 0 end
if tonumber(ARGV[2]) == 0 then return redis.call('DEL', KEYS[1]) end
return redis.call('EXPIRE', KEYS[1], ARGV[2])
"""
_INCR = """
local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
return {count, redis.call('TTL', KEYS[1])}
"""


class ExpiringStore:
    def __init__(self):
        self.entries = {}
        self.lock = Lock()
        self.next_prune = 0.0

    def _get(self, key, now):
        if now >= self.next_prune:
            self.entries = {k: item for k, item in self.entries.items() if item[1] > now}
            self.next_prune = now + 60
        value, expires = self.entries.get(key, (None, 0))
        return (value, expires) if expires > now else (None, 0)

    def get(self, key):
        with self.lock:
            return self._get(key, monotonic())[0]

    def set(self, key, value, ttl, nx=False):
        with self.lock:
            now = monotonic()
            if nx and self._get(key, now)[0] is not None:
                return False
            self.entries[key] = (value, now + ttl)
            return True

    def compare(self, key, owner, ttl):
        with self.lock:
            now = monotonic()
            if self._get(key, now)[0] != owner:
                return False
            if ttl:
                self.entries[key] = (owner, now + ttl)
            else:
                self.entries.pop(key, None)
            return True

    def increment(self, key, window):
        with self.lock:
            now = monotonic()
            count, expires = self._get(key, now)
            expires = expires if count is not None else now + window
            count = (count or 0) + 1
            self.entries[key] = (count, expires)
            return count, expires - now


class RedisStore:
    def __init__(self, *, shared_in_production=False):
        self.fallback = ExpiringStore()
        self.shared_in_production = shared_in_production

    def _call(self, redis_operation, fallback_operation):
        required = self.shared_in_production and os.getenv("ENVIRONMENT") == "production"
        try:
            redis = get_redis()
            if redis is not None:
                return redis_operation(redis)
        except RedisError:
            if required:
                raise
        if required:
            raise RedisError("Shared Redis is unavailable")
        return fallback_operation()

    def get(self, key):
        return self._call(lambda r: r.get(key), lambda: self.fallback.get(key))

    def set(self, key, value, ttl, *, nx=False):
        return bool(self._call(
            lambda r: r.set(key, value, ex=ttl, nx=nx),
            lambda: self.fallback.set(key, value, ttl, nx),
        ))

    def compare(self, key, owner, ttl=0):
        return bool(self._call(
            lambda r: r.eval(_COMPARE, 1, key, owner, ttl),
            lambda: self.fallback.compare(key, owner, ttl),
        ))

    def increment(self, key, window):
        return self._call(
            lambda r: r.eval(_INCR, 1, key, window),
            lambda: self.fallback.increment(key, window),
        )
