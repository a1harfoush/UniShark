from typing import Literal

from pydantic import BaseModel, EmailStr, Field, field_validator

from core.validators import SECRET_MASK, is_discord_webhook_url

NotificationPersonality = Literal["default", "aggressive", "lock-in", "cute"]


class UserSettings(BaseModel):
    dulms_username: str | None = None
    dulms_password: str | None = None
    fcb_api_key: str | None = None
    nopecha_api_key: str | None = None
    discord_webhook: str | None = None
    is_automation_active: bool | None = False
    check_interval_hours: int = Field(default=4, ge=1, le=168)
    deadline_reminder_hours: int = Field(default=24, ge=0, le=168)
    deadline_notifications: bool | None = False
    notify_via_telegram: bool | None = False
    notify_via_email: bool | None = False
    telegram_chat_id: str | None = None
    notification_personality: NotificationPersonality = "default"

    @field_validator("discord_webhook")
    @classmethod
    def validate_discord_webhook(cls, value):
        if value not in (None, "", SECRET_MASK) and not is_discord_webhook_url(value):
            raise ValueError("Invalid Discord webhook URL")
        return value


class UserSettingsResponse(UserSettings):
    scraping_suspended: bool = False
    has_dulms_password: bool = False
    has_fcb_api_key: bool = False
    has_nopecha_api_key: bool = False
    has_discord_webhook: bool = False


class User(BaseModel):
    clerk_user_id: str
    email: EmailStr
