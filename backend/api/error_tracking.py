import logging
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query

from core.auth import get_current_user_id
from core.rate_limit import rate_limit
from db.supabase_client import get_supabase_client
from utils.error_tracker import ErrorTracker, MAX_CONSECUTIVE_FAILURES

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/errors", tags=["Error Tracking"])


@router.get("/history")
def get_error_history(
    limit: int = Query(50, ge=1, le=200),
    user_id: str = Depends(get_current_user_id),
) -> dict:
    tracker = ErrorTracker(user_id)
    history = tracker.get_error_history(limit)
    return {
        "error_history": history,
        "is_suspended": tracker.is_scraping_suspended(),
        "consecutive_failures": tracker._get_consecutive_failure_count(),
        "max_failures_before_suspension": MAX_CONSECUTIVE_FAILURES,
        "total_errors": sum(row.get("error_type") not in {"success", "manual_reset"} for row in history),
    }


@router.get("/summary")
def get_error_summary(user_id: str = Depends(get_current_user_id)) -> dict:
    try:
        db = get_supabase_client()

        def errors(columns, **options):
            return db.table("scraping_errors").select(columns, **options).eq(
                "user_id", user_id
            ).neq("error_type", "success").neq("error_type", "manual_reset")

        total = errors("id", count="exact", head=True).execute().count or 0
        since = (datetime.now(timezone.utc) - timedelta(hours=24)).isoformat()
        recent = errors("id", count="exact", head=True).gte("occurred_at", since).execute().count or 0
        latest = errors("occurred_at").order("occurred_at", desc=True).limit(1).execute().data
        highest = errors("consecutive_failure_count").order(
            "consecutive_failure_count", desc=True, nullsfirst=False,
        ).limit(1).execute().data
        error_types = set()
        for offset in range(0, total, 200):
            rows = errors("error_type").order("id").range(offset, offset + 199).execute().data
            error_types.update(row["error_type"] for row in rows or [])

        tracker = ErrorTracker(user_id)
        return {
            "total_errors": total,
            "recent_errors": recent,
            "is_suspended": tracker.is_scraping_suspended(),
            "consecutive_failures": tracker._get_consecutive_failure_count(),
            "max_consecutive_failures": (highest[0].get("consecutive_failure_count") or 0) if highest else 0,
            "max_failures_before_suspension": MAX_CONSECUTIVE_FAILURES,
            "last_error_at": latest[0]["occurred_at"] if latest else None,
            "error_types": sorted(error_types),
        }
    except HTTPException:
        raise
    except Exception:
        logger.error("Error summary lookup failed")
        raise HTTPException(status_code=500, detail="Failed to fetch error summary") from None


@router.post("/reset-suspension", dependencies=[Depends(rate_limit("reset_suspension", 1, 900))])
def reset_suspension(user_id: str = Depends(get_current_user_id)) -> dict:
    try:
        db = get_supabase_client()
        updated = db.table("user_credentials").update({
            "is_automation_active": False,
            "scraping_suspended": False,
            "suspension_reason": None,
            "suspended_at": None,
        }).eq("user_id", user_id).execute()
        if not updated.data:
            raise HTTPException(status_code=404, detail="User settings not found")

        db.table("scraping_errors").insert({
            "user_id": user_id,
            "error_type": "manual_reset",
            "error_message": "Scraping suspension manually reset by user",
            "consecutive_failure_count": 0,
            "should_suspend_scraping": False,
            "occurred_at": datetime.now(timezone.utc).isoformat(),
        }).execute()
        return {"success": True, "message": "Suspension cleared. Enable automatic scanning in Settings to resume it."}
    except HTTPException:
        raise
    except Exception:
        logger.error("Suspension reset failed")
        raise HTTPException(status_code=500, detail="Failed to reset suspension") from None


@router.get("/recent-logs")
def get_recent_error_logs(
    hours: int = Query(24, ge=1, le=168),
    user_id: str = Depends(get_current_user_id),
) -> dict:
    try:
        since = (datetime.now(timezone.utc) - timedelta(hours=hours)).isoformat()
        result = get_supabase_client().table("scraping_errors").select(
            "error_type, error_message, occurred_at, consecutive_failure_count, additional_details",
        ).eq("user_id", user_id).gte("occurred_at", since).order("occurred_at", desc=True).limit(200).execute()
        logs = result.data or []
        successes = [row for row in logs if row["error_type"] == "success"]
        errors = [row for row in logs if row["error_type"] not in {"success", "manual_reset"}]
        return {
            "total_logs": len(logs), "errors": errors, "successes": successes, "time_range_hours": hours,
            "error_count": len(errors), "success_count": len(successes),
        }
    except HTTPException:
        raise
    except Exception:
        logger.error("Recent scrape error lookup failed")
        raise HTTPException(status_code=500, detail="Failed to fetch recent logs") from None


@router.get("/status")
def get_scraping_status(user_id: str = Depends(get_current_user_id)) -> dict:
    try:
        db = get_supabase_client()
        rows = db.table("user_credentials").select(
            "is_automation_active, scraping_suspended, suspension_reason, suspended_at",
        ).eq("user_id", user_id).limit(1).execute().data
        if not rows:
            raise HTTPException(status_code=404, detail="User not found")
        creds = rows[0]
        scrapes = db.table("scrape_history").select("status, scraped_at, log_message").eq(
            "user_id", user_id
        ).order("scraped_at", desc=True).limit(1).execute().data
        last_scrape = scrapes[0] if scrapes else None
        failures = ErrorTracker(user_id)._get_consecutive_failure_count()
        if creds.get("scraping_suspended"):
            status, message = "suspended", creds.get("suspension_reason") or "Scraping suspended"
        elif not creds.get("is_automation_active"):
            status, message = "disabled", "Auto-scraping is disabled"
        elif failures >= 3:
            status, message = "warning", f"Multiple failures detected ({failures}/{MAX_CONSECUTIVE_FAILURES})"
        elif last_scrape and last_scrape.get("status") == "success":
            status, message = "healthy", "Scraping is working normally"
        else:
            status, message = "unknown", "Status unknown due to limited scrape history"
        return {
            "status": status,
            "status_message": message,
            "is_automation_active": bool(creds.get("is_automation_active") and not creds.get("scraping_suspended")),
            "is_suspended": bool(creds.get("scraping_suspended")),
            "consecutive_failures": failures,
            "max_failures_before_suspension": MAX_CONSECUTIVE_FAILURES,
            "last_scrape": last_scrape,
            "suspended_at": creds.get("suspended_at"),
            "suspension_reason": creds.get("suspension_reason"),
        }
    except HTTPException:
        raise
    except Exception:
        logger.error("Scrape status lookup failed")
        raise HTTPException(status_code=500, detail="Failed to get scraping status") from None
