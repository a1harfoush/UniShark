import os

from fastapi import Depends, HTTPException

from core.auth import get_current_clerk_id


def require_admin(clerk_user_id: str = Depends(get_current_clerk_id)) -> str:
    admins = {value.strip() for value in os.getenv("ADMIN_CLERK_IDS", "").split(",") if value.strip()}
    if clerk_user_id not in admins:
        raise HTTPException(status_code=403, detail="Forbidden")
    return clerk_user_id
