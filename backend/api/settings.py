import logging

from cryptography.fernet import InvalidToken
from fastapi import APIRouter, Depends, HTTPException
from postgrest.exceptions import APIError
from supabase import Client

from core.auth import get_current_user_id
from core.rate_limit import rate_limit
from core.security import decrypt_password, encrypt_password, encrypt_secret
from core.task_store import enqueue_scrape
from core.validators import SECRET_MASK
from db.supabase_client import get_supabase_client
from models import UserSettings, UserSettingsResponse
from notifications.personality import normalize_personality

router = APIRouter()
logger = logging.getLogger(__name__)

_SECRET_COLUMNS = {
    "dulms_password": "dulms_password_encrypted",
    "fcb_api_key": "fcb_api_key",
    "nopecha_api_key": "nopecha_api_key",
    "discord_webhook": "discord_webhook",
}


@router.get("/settings", response_model=UserSettingsResponse)
def get_user_settings(
    db: Client = Depends(get_supabase_client),
    user_id: str = Depends(get_current_user_id),
):
    result = db.table("user_credentials").select("*").eq("user_id", user_id).limit(1).execute()
    if not result.data:
        return UserSettingsResponse()

    credentials = result.data[0]
    fields = {
        key: credentials[key] for key in UserSettings.model_fields
        if key in credentials and key not in _SECRET_COLUMNS
    }
    fields["notification_personality"] = normalize_personality(credentials.get("notification_personality"))
    fields["scraping_suspended"] = bool(credentials.get("scraping_suspended"))
    fields["is_automation_active"] = bool(credentials.get("is_automation_active") and not fields["scraping_suspended"])
    for key in ("check_interval_hours", "deadline_reminder_hours"):
        if fields.get(key) is None:
            fields.pop(key, None)
    for field, column in _SECRET_COLUMNS.items():
        fields[f"has_{field}"] = bool(credentials.get(column))
        fields[field] = SECRET_MASK if credentials.get(column) else ""
    return UserSettingsResponse(**fields)


@router.post("/settings", dependencies=[Depends(rate_limit("settings", 30))])
def update_user_settings(
    settings: UserSettings,
    db: Client = Depends(get_supabase_client),
    user_id: str = Depends(get_current_user_id),
):
    update_data = settings.model_dump(exclude_unset=True)
    for field, column in _SECRET_COLUMNS.items():
        if field not in update_data:
            continue
        value = update_data.pop(field)
        if value != SECRET_MASK:
            encrypt = encrypt_password if field == "dulms_password" else encrypt_secret
            update_data[column] = encrypt(value)

    payload = {"user_id": user_id, **update_data}
    try:
        db.table("user_credentials").upsert(payload, on_conflict="user_id").execute()
    except APIError as exc:
        if (
            "notification_personality" not in payload or exc.code not in {"PGRST204", "42703"}
            or "notification_personality" not in (exc.message or "")
        ):
            raise
        logger.warning("Settings saved without notification_personality. Apply backend/db/migrations/001_finalize_schema.sql.")
        payload.pop("notification_personality")
        db.table("user_credentials").upsert(payload, on_conflict="user_id").execute()

    return {"message": "Settings updated successfully"}


@router.post("/settings/validate-and-hunt", dependencies=[Depends(rate_limit("first_hunt", 5))])
def validate_settings_and_start_hunt(
    db: Client = Depends(get_supabase_client),
    user_id: str = Depends(get_current_user_id),
):
    result = db.table("user_credentials").select(
        "dulms_username, dulms_password_encrypted"
    ).eq("user_id", user_id).limit(1).execute()
    creds = result.data[0] if result.data else {}
    if not creds.get("dulms_username") or not creds.get("dulms_password_encrypted"):
        raise HTTPException(status_code=400, detail="Save your DULMS username and password before starting a hunt.")
    try:
        if not decrypt_password(creds["dulms_password_encrypted"]):
            raise InvalidToken
    except (InvalidToken, UnicodeError, ValueError, TypeError):
        raise HTTPException(status_code=400, detail="Save your DULMS password again before starting a hunt.") from None
    try:
        task_id = enqueue_scrape(user_id)
    except Exception:
        logger.error("First hunt enqueue failed")
        raise HTTPException(status_code=503, detail="Failed to initiate scrape task.") from None
    return {"status": "queued", "task_id": task_id, "message": "Credentials saved. First hunt queued!"}
