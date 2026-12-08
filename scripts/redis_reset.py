import os

from redis import Redis
from redis.exceptions import RedisError


def main() -> int:
    redis_url = os.getenv("UPSTASH_REDIS_URL")
    if not redis_url:
        print("UPSTASH_REDIS_URL is required")
        return 1
    try:
        with Redis.from_url(redis_url, socket_connect_timeout=3, socket_timeout=3) as client:
            client.set("keepalive", "active", ex=60)
    except (RedisError, ValueError):
        print("Redis keepalive failed")
        return 1
    print("Redis keepalive updated")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
