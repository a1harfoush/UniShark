import json
from datetime import datetime, timezone
from types import SimpleNamespace

import pytest
import requests
from svix.webhooks import Webhook

from celery_app import celery_app
from core.config import settings
from core.security import decrypt_password, decrypt_secret_or_plaintext, encrypt_password
from core.task_store import get_task_owner, record_task_owner
from core.validators import SECRET_MASK, is_discord_webhook_url
from notifications.unified_notifier import UnifiedNotifier
from scraper import scraper_logic
from tasks import execute_scrape_task
from utils.enhanced_notifications import NotificationData, UniSharkNotificationService

WEBHOOK = "https://discord.com/api/webhooks/1234/synthetic_token-1"


def test_legacy_fernet_fixture():
    token = (
        "gAAAAABoTuGAhs4ORkxt_D4lOJbiExId6zfUsu_YWqowIp6LLao5BjB0RMBC0AQnBPKCpK"
        "-f9GCj-T4Q1gDvmijbYhDmZLeALt0NM2SeS3rQnKP69ED9P9A="
    )
    assert decrypt_password(token) == "synthetic DULMS password"


def test_settings_mask_encrypted_and_legacy_secrets_and_keep_sentinel(client, database, auth_headers):
    rows = database.tables["user_credentials"]
    token = encrypt_password("old synthetic password")
    rows.append({"user_id": "db_regular", "dulms_username": "synthetic", "dulms_password_encrypted": token,
                 "fcb_api_key": "legacy-fcb", "nopecha_api_key": "legacy-nopecha", "discord_webhook": WEBHOOK})
    assert client.get("/api/settings", headers=auth_headers()).json()["notification_personality"] == "default"
    replacement = {"nopecha_api_key": "new-nopecha", "discord_webhook": WEBHOOK, "fcb_api_key": "new-fcb"}
    assert client.post("/api/settings", json=replacement, headers=auth_headers()).status_code == 200
    for name, value in replacement.items():
        assert rows[0][name] != value
        assert decrypt_secret_or_plaintext(rows[0][name]) == value
    before = rows[0].copy()
    response = client.get("/api/settings", headers=auth_headers()).json()
    masked = {}
    for name in ["dulms_password", *replacement]:
        assert response[name] == SECRET_MASK
        assert response[f"has_{name}"] is True
        masked[name] = response[name]
    assert client.post("/api/settings", json=masked, headers=auth_headers()).status_code == 200
    assert rows[0] == before
    assert decrypt_secret_or_plaintext("legacy-fcb") == "legacy-fcb"


@pytest.mark.parametrize("value", ["", None])
def test_password_clear_uses_only_encrypted_column(client, database, auth_headers, value):
    database.tables["user_credentials"].append(
        {"user_id": "db_regular", "dulms_password_encrypted": encrypt_password("old"), "fcb_api_key": "old"}
    )
    response = client.post("/api/settings", headers=auth_headers(), json={"dulms_password": value, "fcb_api_key": value})
    assert response.status_code == 200
    assert database.queries[-1].payload == {
        "user_id": "db_regular", "dulms_password_encrypted": None, "fcb_api_key": None,
    }
    masked = client.get("/api/settings", headers=auth_headers()).json()
    assert masked["dulms_password"] == ""
    assert masked["has_dulms_password"] is False


@pytest.mark.parametrize("code", ["PGRST204", "42703"])
def test_old_schema_saves_other_settings(client, database, auth_headers, caplog, code):
    database.missing_personality = code
    response = client.post("/api/settings", headers=auth_headers(), json={
        "notification_personality": "cute", "check_interval_hours": 17,
    })
    assert response.status_code == 200
    assert "001_finalize_schema.sql" in caplog.text
    prefs = client.get("/api/settings", headers=auth_headers()).json()
    assert prefs["notification_personality"] == "default"
    assert prefs["check_interval_hours"] == 17
    assert UnifiedNotifier("db_regular").user_prefs.get("notification_personality", "default") == "default"


@pytest.mark.parametrize("payload", [
    {"notification_personality": "noisy"}, {"check_interval_hours": 0}, {"check_interval_hours": 169},
    {"deadline_reminder_hours": -1}, {"deadline_reminder_hours": 169},
])
def test_settings_validates_bounds(client, auth_headers, payload):
    assert client.post("/api/settings", headers=auth_headers(), json=payload).status_code == 422


@pytest.mark.parametrize("url", [
    "http://discord.com/api/webhooks/1/token",
    "https://discord.com.attacker.example/api/webhooks/1/token",
    "https://discord.com@127.0.0.1/api/webhooks/1/token",
    "https://attacker.example/discord.com/api/webhooks/1/token",
    "https://discord.com:443/api/webhooks/1/token",
    "https://discord.com/api/webhooks/1/token?wait=true",
    "https://discord.com/api/webhooks/1/token%2Fother",
    "https://discord.com/api/webhooks/1/token#fragment",
    "https://discord.com/api/webhooks/1/token\n",
    "https://discord.com/api/webhooks/1/tok\u00e9n",
])
def test_discord_ssrf_allowlist_applies_to_api_and_senders(client, auth_headers, monkeypatch, url):
    assert not is_discord_webhook_url(url)
    assert client.post("/api/settings", headers=auth_headers(), json={"discord_webhook": url}).status_code == 422
    monkeypatch.setattr(requests, "post", lambda *a, **k: pytest.fail("Invalid URL was requested"))
    notifier = UnifiedNotifier("db_regular")
    notifier.user_prefs = {"discord_webhook": url}
    notifier._send_discord_notification("hello")
    service = UniSharkNotificationService()
    service.discord_webhook_url = url
    assert service.send_discord_notification(NotificationData("hello", "test")) is False


def test_discord_sends_do_not_redirect_and_disable_mentions(client, database, auth_headers, monkeypatch):
    from core.security import encrypt_secret

    assert is_discord_webhook_url(WEBHOOK.replace("discord.com", "discordapp.com"))
    calls = []
    status_code = [204]

    def post(url, **kwargs):
        calls.append((url, kwargs))
        return SimpleNamespace(status_code=status_code[0])

    monkeypatch.setattr(requests, "post", post)
    database.tables["user_credentials"].append({"user_id": "db_regular", "discord_webhook": encrypt_secret(WEBHOOK)})
    UnifiedNotifier("db_regular")._send_discord_notification("@everyone")
    service = UniSharkNotificationService()
    service.discord_webhook_url = WEBHOOK
    assert service.send_discord_notification(NotificationData("hello", "@everyone"))
    monkeypatch.setenv("DISCORD_FEEDBACK_WEBHOOK_URL", WEBHOOK)
    payload = {"feedback_type": "Bug Report", "message": "@everyone"}
    assert client.post("/api/feedback", headers=auth_headers(), json=payload).status_code == 200
    status_code[0] = 302
    assert service.send_discord_notification(NotificationData("hello", "test")) is False
    assert client.post("/api/feedback", headers=auth_headers(), json=payload).status_code == 502
    assert len(calls) == 5
    assert all(url == WEBHOOK and opts["allow_redirects"] is False
               and opts["json"]["allowed_mentions"] == {"parse": []} for url, opts in calls)


@pytest.mark.parametrize("payload", [
    {"feedback_type": "Other", "description": "hi"},
    {"feedback_type": "Bug Report", "description": "x" * 4001},
    {"feedback_type": "Bug Report", "description": "hi", "title": "x" * 257},
])
def test_feedback_type_and_length_limits(client, auth_headers, payload):
    assert client.post("/api/feedback", headers=auth_headers(), json=payload).status_code == 422


def test_task_results_require_ownership_and_failure_is_sanitized(client, auth_headers, monkeypatch):
    record_task_owner("task-id", "db_admin")
    seen = []

    def result(task_id):
        seen.append(task_id)
        return SimpleNamespace(status="FAILURE", result=ValueError("traceback and private value"))

    monkeypatch.setattr(celery_app, "AsyncResult", result)
    for task_id in ("task-id", "unknown"):
        response = client.get(f"/api/scrape/task-status/{task_id}", headers=auth_headers())
        assert response.json() == {"task_id": task_id, "status": "UNKNOWN", "result": None}
    assert seen == []
    response = client.get("/api/scrape/task-status/task-id", headers=auth_headers("user_admin"))
    assert response.json()["status"] == "FAILURE"
    assert "private value" not in response.text
    assert seen == ["task-id"]


def test_manual_rate_limit_uses_clerk_subject_and_one_active_task(client, auth_headers, monkeypatch):
    queued = []
    monkeypatch.setattr(execute_scrape_task, "apply_async", lambda **kw: queued.append(kw))
    for _ in range(5):
        response = client.post("/api/scrape/run-manual", headers=auth_headers())
        assert response.status_code == 200
        assert response.json()["task_id"] == queued[0]["task_id"]
    response = client.post("/api/scrape/run-manual", headers={**auth_headers(), "X-Forwarded-For": "127.0.0.100"})
    assert response.status_code == 429
    assert 0 < int(response.headers["Retry-After"]) <= 60
    response = client.post("/api/scrape/run-manual", headers=auth_headers("user_admin"))
    assert response.status_code == 200
    assert len(queued) == 2
    assert get_task_owner(queued[0]["task_id"]) == "db_regular"
    assert get_task_owner(queued[1]["task_id"]) == "db_admin"


def test_validate_and_hunt_enqueues_without_loading_chrome(client, database, auth_headers, monkeypatch):
    queued = []
    monkeypatch.setattr(execute_scrape_task, "apply_async", lambda **kw: queued.append(kw))
    monkeypatch.setattr(scraper_logic, "initialize_driver", lambda *a, **kw: pytest.fail("Started Chrome"))
    path = "/api/settings/validate-and-hunt"
    assert client.post(path, headers=auth_headers()).status_code == 400
    creds = {"user_id": "db_regular", "dulms_username": "student", "dulms_password_encrypted": "bad ciphertext"}
    database.tables["user_credentials"].append(creds)
    assert client.post(path, headers=auth_headers()).status_code == 400
    creds["dulms_password_encrypted"] = encrypt_password("good password")
    response = client.post(path, headers=auth_headers())
    assert response.json() == {"status": "queued", "task_id": queued[0]["task_id"],
                               "message": "Credentials saved. First hunt queued!"}
    assert queued[0]["queue"] == "manual"
    assert get_task_owner(queued[0]["task_id"]) == "db_regular"


def test_clerk_webhook_upsert_delete_and_db_retry(client, database, caplog):
    path = "/api/clerk/webhook"
    user = database.tables["users"][0]
    user["email"] = "user_regular@placeholder.unishark.site"
    database.tables["user_credentials"].append({"user_id": "db_regular", "is_automation_active": True})

    def webhook(event, data, *, corrupt=False):
        payload = json.dumps({"type": event, "data": data})
        now = datetime.now(timezone.utc)
        signature = Webhook(settings.CLERK_WEBHOOK_SIGNING_SECRET).sign("event_ci", now, payload)
        return client.post(path, content=payload, headers={
            "svix-id": "event_ci", "svix-timestamp": str(int(now.timestamp())),
            "svix-signature": signature if not corrupt else "invalid",
        })

    data = {"id": "user_regular", "primary_email_address_id": "primary", "email_addresses": [
        {"id": "secondary", "email_address": "secondary@example.com"},
        {"id": "primary", "email_address": "primary@example.com"},
    ]}
    assert webhook("user.created", data, corrupt=True).status_code == 400
    assert webhook("user.created", data).status_code == 200
    assert user["email"] == "primary@example.com"
    assert webhook("user.created", {"id": "user_regular"}).status_code == 200
    assert user["email"] == "primary@example.com"
    assert webhook("user.updated", {"id": "user_regular"}).status_code == 200
    assert user["email"] == "user_regular@placeholder.invalid"
    assert user["id"] == "db_regular"
    database.failed_tables.add("user_credentials")
    failure = webhook("user.deleted", {"id": "user_regular"})
    assert failure.status_code == 500
    assert "private database error" not in failure.text
    database.failed_tables.clear()
    assert webhook("user.deleted", {"id": "user_regular"}).status_code == 200
    assert webhook("user.deleted", {"id": "user_regular"}).status_code == 200
    assert not database.tables["user_credentials"]
    assert "primary@example.com" not in caplog.text


def test_notification_templates_escape_dulms_text(database, monkeypatch):
    from notifications.providers.telegram_sender import escape_markdown_v2

    bad = "<img src=x onerror='alert(1)'> &"
    notifier = UnifiedNotifier("db_regular")
    items = {
        "total": 5, "assignments": [{"name": bad}], "quizzes": [{"name": bad}],
        "grades": [{"name": bad}], "absences": [{"course": bad}], "courses": [{"name": bad}],
    }
    html = notifier._build_email_html(items)
    assert bad not in html
    assert html.count("&lt;img") == 5
    sent = []
    monkeypatch.setattr(notifier, "_send_email_notification", lambda _, body: sent.append(body))
    monkeypatch.setattr(notifier.deduplicator, "should_send_notification", lambda *a: True)
    notifier.send_deadline_reminder({"name": bad, "course": bad}, datetime.now(timezone.utc), 24)
    assert bad not in sent[0]
    assert sent[0].count("&lt;img") == 2
    text = "[click](https://outside.example)\\!"
    escaped = escape_markdown_v2(text)
    assert escaped.startswith("\\[click\\]\\(")
    assert escaped.endswith("\\\\\\!")


@pytest.mark.parametrize(("path", "payload", "limit", "expected"), [
    ("/api/settings", {"check_interval_hours": 4}, 30, 200),
    ("/api/settings/validate-and-hunt", {}, 5, 400),
    ("/api/feedback", {"feedback_type": "Bug Report", "description": "test"}, 10, 200),
])
def test_remaining_endpoint_rate_limits(client, auth_headers, monkeypatch, path, payload, limit, expected):
    monkeypatch.setenv("DISCORD_FEEDBACK_WEBHOOK_URL", WEBHOOK)
    monkeypatch.setattr(requests, "post", lambda *a, **kw: SimpleNamespace(status_code=204))
    for _ in range(limit):
        assert client.post(path, headers=auth_headers(), json=payload).status_code == expected
    response = client.post(path, headers=auth_headers(), json=payload)
    assert response.status_code == 429
    assert 0 < int(response.headers["Retry-After"]) <= 60
    assert client.post(path, headers=auth_headers("user_admin"), json=payload).status_code == expected


def test_validation_errors_do_not_echo_secrets(client, auth_headers):
    secret = "synthetic-private-webhook-token"
    response = client.post(
        "/api/settings", headers=auth_headers(), json={"discord_webhook": f"https://outside.example/{secret}"},
    )
    assert response.status_code == 422
    assert secret not in response.text
