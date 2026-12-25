from unittest.mock import Mock

from postgrest.exceptions import APIError

from notifications import unified_notifier
from utils import notification_deduplicator
import tasks


def test_dedup_claim_can_be_renewed_once_after_expiration(database, monkeypatch):
    monkeypatch.setattr(notification_deduplicator, "get_supabase_client", lambda: database)
    now = 1000
    monkeypatch.setattr(notification_deduplicator.time, "time", lambda: now)
    dedup = notification_deduplicator.NotificationDeduplicator("db_regular")
    for at, expected in [(1000, True), (1010, False), (1301, True), (1302, False)]:
        now = at
        assert dedup.should_send_notification("error", "same") is expected
    rows = database.tables["notification_dedup"]
    assert len(rows) == 1 and rows[0]["sent_at"] == 1301


def test_losing_an_initial_notification_claim_does_not_send_twice(database, monkeypatch):
    monkeypatch.setattr(notification_deduplicator, "get_supabase_client", lambda: database)
    dedup = notification_deduplicator.NotificationDeduplicator("db_regular")
    query = database.table("notification_dedup")
    monkeypatch.setattr(database, "table", lambda _: query)
    monkeypatch.setattr(query, "insert", Mock(side_effect=APIError({"code": "23505", "message": "duplicate"})))
    assert not dedup.should_send_notification("error", "same")


def test_corrected_quiz_score_is_delivered_as_a_grade_once(database, monkeypatch):
    monkeypatch.setattr(notification_deduplicator, "get_supabase_client", lambda: database)
    notifier = unified_notifier.UnifiedNotifier("db_regular")
    email, telegram, discord = Mock(), Mock(), Mock()
    monkeypatch.setattr(notifier, "_send_email_notification", email)
    monkeypatch.setattr(notifier, "_send_telegram_notification", telegram)
    monkeypatch.setattr(notifier, "_send_discord_notification", discord)
    monkeypatch.setattr(tasks, "UnifiedNotifier", lambda _: notifier)

    def snapshot(score):
        quiz = {"name": "Midterm", "course": "Math", "type": "Quiz", "grade": score}
        return {"quizzes": {"quizzes_with_results": [quiz]}}

    first, latest = snapshot("2/10"), snapshot("8/10")
    assert tasks.compare_and_notify(first, latest, "db_regular") == 1
    assert tasks.compare_and_notify(latest, latest, "db_regular") == 0
    for send in (email, telegram, discord):
        send.assert_called_once()
        assert "8/10" in str(send.call_args)
    assert "New Quizzes" not in email.call_args.args[1]


def test_discord_large_alerts_are_split_without_enabling_mentions(database, monkeypatch):
    database.tables["user_credentials"].append({
        "user_id": "db_regular", "discord_webhook": "https://discord.com/api/webhooks/1234/synthetic_token-1",
    })
    monkeypatch.setattr(notification_deduplicator, "get_supabase_client", lambda: database)
    post = Mock(return_value=Mock(status_code=204))
    monkeypatch.setattr(unified_notifier.requests, "post", post)
    notifier = unified_notifier.UnifiedNotifier("db_regular")
    cards = [{"title": f"Update {i}"} for i in range(21)]
    notifier._send_discord_notification("Results", cards)
    payloads = [call.kwargs["json"] for call in post.call_args_list]
    assert [len(payload["embeds"]) for payload in payloads] == [10, 10, 1]
    assert [card for payload in payloads for card in payload["embeds"]] == cards
    assert all(payload["allowed_mentions"] == {"parse": []} for payload in payloads)
