import logging
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from supabase import Client

from core.admin import require_admin
from core.auth import get_current_user_id
from core.task_store import enqueue_scrape
from db.supabase_client import get_supabase_client

router = APIRouter()
logger = logging.getLogger(__name__)


@router.post("/test-scrape", dependencies=[Depends(require_admin)])
def test_immediate_scrape(user_id: str = Depends(get_current_user_id)):
    try:
        task_id = enqueue_scrape(user_id)
    except Exception:
        logger.error("Test scrape enqueue failed")
        raise HTTPException(status_code=503, detail="Test scrape failed") from None
    return {"message": "Scrape task queued successfully", "task_id": task_id, "status": "queued"}


@router.get("/automation-status")
def get_automation_status(
    db: Client = Depends(get_supabase_client),
    user_id: str = Depends(get_current_user_id),
):
    creds = db.table("user_credentials").select(
        "is_automation_active, scraping_suspended, check_interval_hours"
    ).eq("user_id", user_id).limit(1).execute().data
    prefs = creds[0] if creds else {}
    active = bool(prefs.get("is_automation_active") and not prefs.get("scraping_suspended"))
    interval = prefs.get("check_interval_hours") or 4
    scrapes = db.table("scrape_history").select("scraped_at, status").eq(
        "user_id", user_id
    ).order("scraped_at", desc=True).limit(1).execute().data if creds else []
    last_scrape = scrapes[0] if scrapes else None
    due = None
    if active and last_scrape and last_scrape.get("scraped_at"):
        raw_scraped = str(last_scrape["scraped_at"]).replace("Z", "+00:00")
        parsed_scraped = datetime.fromisoformat(raw_scraped)
        if parsed_scraped.tzinfo is None:
            parsed_scraped = parsed_scraped.replace(tzinfo=timezone.utc)
        due = parsed_scraped.astimezone(timezone.utc) + timedelta(hours=interval)
    return {
        "user_id": user_id, "automation_active": active, "check_interval_hours": interval,
        "last_scrape": last_scrape, "next_scrape_due": due.isoformat() if due else None,
    }
