import os
import redis

UPSTASH_REDIS_URL = os.getenv(
    "UPSTASH_REDIS_URL",
    "rediss://default:gQAAAAAAAXZlAAIncDIwZjM3NDA0MmE2NGM0ODJmYTAyNzA4NzZhNDRhNGE4N3AyOTU4NDU@live-badger-95845.upstash.io:6379",
)

r = redis.from_url(UPSTASH_REDIS_URL, decode_responses=True)

# Send the command to keep the database alive
r.set("keepalive", "active", ex=60)
print("Status:", r.get("keepalive"))