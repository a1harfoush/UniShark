import logging

from fastapi import APIRouter, Depends, HTTPException, Request
from supabase import Client
from svix.webhooks import Webhook, WebhookVerificationError

from core.config import settings
from db.supabase_client import get_supabase_client

router = APIRouter()
logger = logging.getLogger(__name__)


async def _read_body(request: Request) -> bytes:
    return await request.body()


@router.post("/clerk/webhook")
def clerk_webhook(
    request: Request,
    payload: bytes = Depends(_read_body),
):
    if not settings.CLERK_WEBHOOK_SIGNING_SECRET:
        logger.error("Clerk webhook signing secret is missing")
        raise HTTPException(status_code=500, detail="Webhook unavailable")
    try:
        event = Webhook(settings.CLERK_WEBHOOK_SIGNING_SECRET).verify(payload, request.headers)
    except (WebhookVerificationError, ValueError, TypeError, KeyError):
        raise HTTPException(status_code=400, detail="Invalid webhook signature or payload") from None

    if not isinstance(event, dict):
        raise HTTPException(status_code=400, detail="Invalid webhook payload")
    event_type = event.get("type")
    if event_type not in {"user.created", "user.updated", "user.deleted"}:
        return {"status": "success"}
    data = event.get("data") or {}
    if not isinstance(data, dict):
        raise HTTPException(status_code=400, detail="Invalid webhook payload")
    clerk_user_id = data.get("id")
    if not isinstance(clerk_user_id, str) or not clerk_user_id:
        raise HTTPException(status_code=400, detail="Invalid webhook payload")
    try:
        db: Client = get_supabase_client()
        if event_type == "user.deleted":
            user = db.table("users").select("id").eq("clerk_user_id", clerk_user_id).limit(1).execute()
            if user.data:
                db.table("user_credentials").delete().eq("user_id", user.data[0]["id"]).execute()
        else:
            addresses = [item for item in data.get("email_addresses") or [] if item.get("email_address")]
            primary_id = data.get("primary_email_address_id")
            primary = next((item for item in addresses if item.get("id") == primary_id), None)
            if addresses:
                db.table("users").upsert({
                    "clerk_user_id": clerk_user_id,
                    "email": (primary or addresses[0])["email_address"],
                }, on_conflict="clerk_user_id").execute()
            elif event_type == "user.created":
                db.table("users").upsert({
                    "clerk_user_id": clerk_user_id,
                    "email": f"{clerk_user_id}@placeholder.unishark.site",
                }, on_conflict="clerk_user_id", ignore_duplicates=True).execute()
    except Exception:
        logger.error("Clerk user webhook database operation failed")
        raise HTTPException(status_code=500, detail="Webhook processing failed") from None
    return {"status": "success"}
