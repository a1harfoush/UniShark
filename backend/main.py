import logging
import os

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

load_dotenv()

from api import clerk_webhooks, dashboard, error_tracking, feedback, history, scheduler, settings, testing
from core.auth import get_current_clerk_id, get_current_user_id
from core.rate_limit import rate_limit
from core.readiness import readiness
from core.task_store import enqueue_scrape, get_task_owner
from db.supabase_client import get_supabase_client
from utils.logging_config import configure_cairo_logging

if os.getenv("ENVIRONMENT") == "production":
    from config.logging import setup_production_logging
    setup_production_logging()
else:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)
configure_cairo_logging()

app = FastAPI(title="DULMS Watcher API")
default_origins = "https://unishark.harfoush.dev"
if os.getenv("ENVIRONMENT") != "production":
    default_origins += ",http://localhost:3000,http://127.0.0.1:3000"
cors_origins = [
    origin.strip() for origin in os.getenv("CORS_ALLOWED_ORIGINS", default_origins).split(",")
    if origin.strip() and "*" not in origin
]
app.add_middleware(
    CORSMiddleware, allow_origins=cors_origins, allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"], allow_headers=["Authorization", "Content-Type"],
    expose_headers=["Retry-After"],
)


@app.exception_handler(RequestValidationError)
async def validation_error_handler(request, exc: RequestValidationError):
    # Validation failures can otherwise echo unmasked passwords or webhook URLs.
    errors = [{key: error[key] for key in ("type", "loc", "msg")} for error in exc.errors()]
    return JSONResponse({"detail": errors}, status_code=422)


app.include_router(settings.router, prefix="/api", tags=["Settings"])
app.include_router(clerk_webhooks.router, prefix="/api", tags=["Clerk Webhooks"])
app.include_router(dashboard.router, prefix="/api", tags=["Dashboard"])
app.include_router(history.router, prefix="/api", tags=["History"])
app.include_router(testing.router, prefix="/api", tags=["Testing"])
app.include_router(scheduler.router, prefix="/api", tags=["Scheduler"])
app.include_router(feedback.router, prefix="/api", tags=["Feedback"])
app.include_router(error_tracking.router)


@app.get("/api/health")
def health_check():
    return {"status": "ok"}


@app.get("/api/readiness")
def readiness_check():
    checks = readiness()
    return JSONResponse(checks, status_code=200 if all(checks.values()) else 503)


@app.post("/api/scrape/run-manual", dependencies=[Depends(rate_limit("manual_scrape", 5))])
def run_manual_scrape(user_id: str = Depends(get_current_user_id)):
    try:
        task_id = enqueue_scrape(user_id)
    except Exception:
        logger.error("Manual scrape enqueue failed")
        raise HTTPException(status_code=503, detail="Failed to initiate scrape task.") from None
    return {"message": "Scrape task initiated.", "task_id": task_id}


@app.get("/api/scrape/task-status/{task_id}")
def get_task_status(task_id: str, clerk_user_id: str = Depends(get_current_clerk_id)):
    from celery_app import celery_app

    unknown = {"task_id": task_id, "status": "UNKNOWN", "result": None}
    try:
        owner = get_task_owner(task_id)
        if owner is None:
            return unknown
        lookup = get_supabase_client().table("users").select("id").eq("clerk_user_id", clerk_user_id).limit(1).execute()
        if not lookup.data or lookup.data[0]["id"] != owner:
            return unknown
        task = celery_app.AsyncResult(task_id)
        status = task.status
        result = None
        info = None
        if status == "FAILURE":
            result = {"message": "Scrape failed."}
        elif status in {"SUCCESS", "PROGRESS"} and isinstance(task.result, dict):
            if status == "SUCCESS":
                result = {key: task.result[key] for key in ("status", "new_items", "message") if key in task.result}
            else:
                info = {key: task.result[key] for key in ("status", "percentage") if key in task.result}
        return {"task_id": task_id, "status": status, "result": result, "info": info}
    except Exception:
        logger.warning("Task status lookup failed")
        return unknown
