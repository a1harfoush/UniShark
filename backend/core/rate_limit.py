from math import ceil

from fastapi import Depends, HTTPException

from core.auth import get_current_clerk_id
from core.redis_store import RedisStore

store = RedisStore()


def rate_limit(scope: str, limit: int, window: int = 60):
    def check(clerk_user_id: str = Depends(get_current_clerk_id)):
        count, remaining = store.increment(f"rate_limit:{scope}:{clerk_user_id}", window)
        if count > limit:
            raise HTTPException(
                status_code=429, detail="Too many requests",
                headers={"Retry-After": str(max(1, ceil(remaining)))},
            )

    return check
