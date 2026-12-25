from unittest.mock import Mock

import pytest

from notifications.providers import email_sender
from notifications.unified_notifier import UnifiedNotifier
from utils import enhanced_notifications as enhanced


def test_dashboard_placeholder_is_unique_and_reserved(client, database, auth_headers):
    for sub in ("new_one", "new_two"):
        assert client.get("/api/dashboard", headers=auth_headers(sub)).status_code == 200
        assert database.tables["users"][-1]["email"] == f"{sub}@placeholder.invalid"


@pytest.fixture
def brevo(monkeypatch):
    monkeypatch.setenv("BREVO_API_KEY", "synthetic")
    monkeypatch.setenv("BREVO_SENDER_EMAIL", "alerts@example.com")
    monkeypatch.setenv("BREVO_SENDER_NAME", "Example Alerts")
    sdk, post = Mock(), Mock()
    post.return_value.status_code = 201
    monkeypatch.setattr(email_sender.sib_api_v3_sdk, "TransactionalEmailsApi", sdk)
    monkeypatch.setattr(enhanced.requests, "post", post)
    return sdk, post


@pytest.mark.parametrize(("sender", "recipient"), [
    ("", "user@example.com"),
    ("broken", "user@example.com"),
    ("alerts@UniShark.site", "user@example.com"),
    ("alerts@example.com", "user@placeholder.Unishark.site"),
    ("alerts@example.com", "user@placeholder.invalid"),
])
def test_disabled_email_never_contacts_brevo_or_blocks_other_channels(
    sender, recipient, brevo, database, monkeypatch,
):
    monkeypatch.setenv("BREVO_SENDER_EMAIL", sender)
    database.tables["users"][0]["email"] = recipient
    database.tables["user_credentials"].append({"user_id": "db_regular", "notify_via_email": True})
    notifier = UnifiedNotifier("db_regular")
    telegram, discord = Mock(), Mock()
    monkeypatch.setattr(notifier, "_send_telegram_notification", telegram)
    monkeypatch.setattr(notifier, "_send_discord_notification", discord)
    notifier.send_first_scrape_confirmation({})
    telegram.assert_called_once()
    discord.assert_called_once()
    service = enhanced.UniSharkNotificationService()
    assert not service.send_email_notification(recipient, enhanced.NotificationData("Subject", "Message"))
    sdk, post = brevo
    sdk.assert_not_called()
    post.assert_not_called()


def test_both_brevo_paths_use_configured_sender(brevo):
    sdk, post = brevo
    recipient = "student@example.com"
    expected = {"name": "Example Alerts", "email": "alerts@example.com"}
    email_sender.send_email(recipient, "Student", "Subject", "Message")
    message = sdk.return_value.send_transac_email.call_args.args[0]
    assert message.sender == expected
    assert message.to[0]["email"] == recipient
    service = enhanced.UniSharkNotificationService()
    assert service.send_email_notification(recipient, enhanced.NotificationData("Subject", "Message"))
    payload = post.call_args.kwargs["json"]
    assert payload["sender"] == expected
    assert payload["to"][0]["email"] == recipient
