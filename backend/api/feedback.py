import logging
import os
from datetime import datetime
from typing import Literal

import requests
from fastapi import APIRouter, Depends, HTTPException
from pydantic import AliasChoices, BaseModel, Field

from core.auth import get_current_clerk_id
from core.rate_limit import rate_limit
from core.validators import is_discord_webhook_url

router = APIRouter()
logger = logging.getLogger(__name__)
FeedbackType = Literal["Bug Report", "Feature Suggestion", "General Question", "Performance Issue"]


class FeedbackRequest(BaseModel):
    feedback_type: FeedbackType
    description: str = Field(max_length=4000, min_length=1, validation_alias=AliasChoices("description", "message"))
    title: str | None = Field(default=None, max_length=256)
    page_url: str = Field(default="", max_length=1024)
    user_agent: str = Field(default="", max_length=1024)
    timestamp: datetime | None = None


@router.post("/feedback", dependencies=[Depends(rate_limit("feedback", 10))])
def submit_feedback(feedback: FeedbackRequest, clerk_user_id: str = Depends(get_current_clerk_id)):
    webhook = os.getenv("DISCORD_FEEDBACK_WEBHOOK_URL")
    if not is_discord_webhook_url(webhook):
        logger.warning("Feedback Discord webhook is unavailable")
        raise HTTPException(status_code=503, detail="Feedback delivery is unavailable")

    embed = {
        "title": feedback.title or feedback.feedback_type,
        "description": feedback.description,
        "color": {
            "Bug Report": 0xFF6B6B,
            "Feature Suggestion": 0x51CF66,
            "General Question": 0x89DDFF,
            "Performance Issue": 0xFFD93D,
        }[feedback.feedback_type],
        "fields": [
            {"name": name, "value": value, "inline": True}
            for name, value in (("Type", feedback.feedback_type), ("User ID", clerk_user_id),
                                ("Page", feedback.page_url), ("Browser", feedback.user_agent[:50]))
            if value
        ],
    }
    if feedback.timestamp:
        embed["timestamp"] = feedback.timestamp.isoformat()
    try:
        response = requests.post(
            webhook, json={"embeds": [embed], "allowed_mentions": {"parse": []}},
            timeout=5, allow_redirects=False,
        )
        if 200 <= response.status_code < 300:
            return {"status": "success", "message": "Feedback submitted successfully"}
        logger.warning("Feedback Discord webhook returned HTTP %d", response.status_code)
    except requests.RequestException:
        logger.warning("Feedback Discord webhook request failed")
    raise HTTPException(status_code=502, detail="Feedback delivery failed")
