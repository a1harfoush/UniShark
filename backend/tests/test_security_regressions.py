import asyncio
import logging
from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest

from api import clerk_webhooks
from core import auth as auth_module
import telegram_bot
from utils.logging_config import configure_cairo_logging


def test_worker_logging_suppresses_httpx_info_to_protect_bot_token():
    logging.getLogger("httpx").setLevel(logging.INFO)
    logging.getLogger("httpcore").setLevel(logging.INFO)
    configure_cairo_logging()
    assert logging.getLogger("httpx").level >= logging.WARNING
    assert logging.getLogger("httpcore").level >= logging.WARNING


def test_history_detail_returns_404_for_foreign_record(client, database, auth_headers):
    database.tables["users"].append({"id": "u-owner", "clerk_user_id": "clerk_owner", "email": "owner@example.com"})
    database.tables["users"].append({"id": "u-other", "clerk_user_id": "clerk_other", "email": "other@example.com"})
    database.tables["scrape_history"].append({
        "id": "hist-1",
        "user_id": "u-other",
        "scraped_data": {"quizzes": {}},
        "scraped_at": "2026-05-01T10:00:00+00:00",
        "status": "success",
        "new_items_found": 0,
    })

    resp = client.get("/api/history/hist-1", headers=auth_headers("clerk_owner"))
    assert resp.status_code == 404


def test_deleted_clerk_user_token_rejected_after_webhook(client, database, auth_headers, monkeypatch):
    database.tables["users"].append({"id": "u-del", "clerk_user_id": "clerk_del", "email": "del@example.com"})
    database.tables["user_credentials"].append({
        "id": "c-del",
        "user_id": "u-del",
        "dulms_username": "student1",
        "dulms_password_encrypted": "enc",
    })

    class FakeWebhook:
        def __init__(self, secret):
            self.secret = secret

        def verify(self, payload, headers):
            return {"type": "user.deleted", "data": {"id": "clerk_del"}}

    monkeypatch.setattr(clerk_webhooks, "Webhook", FakeWebhook)
    monkeypatch.setattr(clerk_webhooks.settings, "CLERK_WEBHOOK_SIGNING_SECRET", "whsec_test")

    res = client.post("/api/clerk/webhook", content=b"{}", headers={"svix-id": "1"})
    assert res.status_code == 200
    assert not [u for u in database.tables["users"] if u["clerk_user_id"] == "clerk_del"]
    assert not [c for c in database.tables["user_credentials"] if c["user_id"] == "u-del"]
    assert clerk_webhooks.is_clerk_user_deleted("clerk_del")

    # Even a still-unexpired JWT for the deleted subject must be rejected
    resp = client.get("/api/settings", headers=auth_headers("clerk_del"))
    assert resp.status_code == 401


def test_stale_out_of_order_clerk_webhook_does_not_revert_email(client, database, monkeypatch):
    events = [
        {
            "type": "user.updated",
            "data": {
                "id": "clerk_order",
                "updated_at": 2000,
                "primary_email_address_id": "e2",
                "email_addresses": [{"id": "e2", "email_address": "new@example.com"}],
            },
        },
        {
            "type": "user.updated",
            "data": {
                "id": "clerk_order",
                "updated_at": 1000,
                "primary_email_address_id": "e1",
                "email_addresses": [{"id": "e1", "email_address": "old@example.com"}],
            },
        },
    ]

    class FakeWebhook:
        def __init__(self, secret):
            self.secret = secret

        def verify(self, payload, headers):
            return events.pop(0)

    monkeypatch.setattr(clerk_webhooks, "Webhook", FakeWebhook)
    monkeypatch.setattr(clerk_webhooks.settings, "CLERK_WEBHOOK_SIGNING_SECRET", "whsec_test")

    assert client.post("/api/clerk/webhook", content=b"{}").status_code == 200
    assert client.post("/api/clerk/webhook", content=b"{}").status_code == 200

    row = next(u for u in database.tables["users"] if u["clerk_user_id"] == "clerk_order")
    assert row["email"] == "new@example.com"


@pytest.mark.parametrize(("frontend", "expected"), [
    (None, "https://unishark.harfoush.dev/settings"),
    ("https://preview.example.com/", "https://preview.example.com/settings"),
])
def test_telegram_start_links_to_frontend_settings(monkeypatch, frontend, expected):
    if frontend is None:
        monkeypatch.delenv("FRONTEND_URL", raising=False)
    else:
        monkeypatch.setenv("FRONTEND_URL", frontend)
    update = SimpleNamespace(
        effective_chat=SimpleNamespace(id=12345, type="private"),
        effective_user=SimpleNamespace(id=12345, first_name="Student"),
        message=SimpleNamespace(reply_html=AsyncMock()),
    )
    asyncio.run(telegram_bot.start(update, None))
    keyboard = update.message.reply_html.await_args.kwargs["reply_markup"].inline_keyboard
    assert keyboard[0][0].url == expected


def test_telegram_group_chat_rejected_for_account_commands(monkeypatch):
    replies = []

    async def fake_reply(update, message, personality="default", keyboard=None):
        replies.append(message)

    monkeypatch.setattr(telegram_bot, "_reply", fake_reply)
    group_update = SimpleNamespace(
        effective_chat=SimpleNamespace(id=-100999, type="supergroup"),
        effective_user=SimpleNamespace(id=12345),
        message=SimpleNamespace(reply_html=AsyncMock()),
    )

    asyncio.run(telegram_bot.absence(group_update, None))
    assert replies and "private chat" in replies[0].lower()
