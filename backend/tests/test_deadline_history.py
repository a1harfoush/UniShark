from datetime import datetime, timedelta, timezone

import pytest

import tasks
from utils.date_processor import parse_stored_deadline


OBSERVED = datetime(2025, 4, 24, 21, 30, tzinfo=timezone.utc)


def test_hourly_reminders_claim_once_and_keep_original_deadline(database, monkeypatch):
    class Clock(datetime):
        instant = OBSERVED

        @classmethod
        def now(cls, tz=None):
            return cls.instant.astimezone(tz)

    monkeypatch.setattr(tasks, "datetime", Clock)
    database.tables["user_credentials"].append({
        "user_id": "db_regular", "deadline_notifications": True, "deadline_reminder_hours": 2,
    })
    quiz = {"id": "quiz", "closed_at": "Will be closed after: 4 hours"}
    assignment = {
        "id": "lab", "closed_at": "Will be closed after: 1 day",
        "closed_at_parsed": (OBSERVED + timedelta(hours=4)).isoformat(),
    }
    expired = {"id": "expired", "closed_at": "Will be closed after: 1 hour"}
    database.tables["scrape_history"].append({
        "user_id": "db_regular", "status": "success", "scraped_at": OBSERVED.isoformat(),
        "scraped_data": {
            "quizzes": {"quizzes_without_results": [quiz]},
            "assignments": {"assignments": [assignment, expired]},
        },
    })
    sent = []
    claims = database.tables["sent_reminders"]

    def deliver(user_id, task, deadline, hours):
        sent.append((user_id, task["id"], deadline, hours, len(claims)))

    monkeypatch.setattr(tasks, "send_unified_deadline_reminder", deliver)
    Clock.instant = OBSERVED + timedelta(hours=1)
    tasks.check_for_deadline_reminders.run()
    assert claims == sent == []  # One deadline just expired, the others are still three hours out.

    Clock.instant += timedelta(hours=1)
    tasks.check_for_deadline_reminders.run()
    due = OBSERVED + timedelta(hours=4)
    assert sent == [("db_regular", "quiz", due, 2, 1), ("db_regular", "lab", due, 2, 2)]
    Clock.instant += timedelta(hours=1)
    tasks.check_for_deadline_reminders.run()
    assert len(sent) == len(claims) == 2
    assert {row["task_identifier"] for row in claims} == {"quiz", "lab"}


@pytest.mark.parametrize("scraped_at", [None, "invalid"])
def test_missing_snapshot_time_permits_absolute_deadlines_only(scraped_at):
    countdown = {"deadline": "Will be closed after: 45 minutes"}
    assert parse_stored_deadline(countdown, scraped_at) is None
    assert parse_stored_deadline({"closed_at": OBSERVED.isoformat()}, scraped_at) == OBSERVED
    assert parse_stored_deadline({**countdown, "closed_at_parsed": OBSERVED.isoformat()}, scraped_at) == OBSERVED


def test_legacy_countdown_spans_cairo_dst_transition():
    deadline = parse_stored_deadline(
        {"closed_at_parsed": "invalid", "deadline": "Will be closed after: 2 hours"},
        "2025-04-24T23:30:00+02:00",
    )
    assert deadline == OBSERVED + timedelta(hours=2)
    assert deadline.utcoffset() == timedelta(hours=3)


def test_dashboard_and_archive_preserve_observation_dates(client, database, auth_headers):
    database.tables["user_credentials"].append({
        "user_id": "db_regular", "dulms_username": "student", "dulms_password_encrypted": "saved",
    })
    first = OBSERVED.isoformat()
    latest = (OBSERVED + timedelta(days=1)).isoformat()
    for index, (stamp, grade) in enumerate([(first, "2"), (latest, "8")]):
        data = {
            "quizzes": {"quizzes_with_results": [{"course": "Math", "name": "Quiz 1", "grade": grade}]},
            "assignments": {"assignments": [{"course": "Math", "name": "Sheet", "version": index}]},
            "gradebook": {"courses": [{"course_name": "Math", "activities": [
                {"type": "Lab", "name": "Lab 1", "student_grade": grade},
            ]}]},
            "absences": {"absences": [{"course": "Math", "date": first, "type": "Lab"}]},
        }
        database.tables["scrape_history"].append({
            "id": str(index), "user_id": "db_regular", "status": "success",
            "scraped_at": stamp, "scraped_data": data,
        })

    headers = auth_headers()
    dashboard = client.get("/api/dashboard", headers=headers).json()
    assert dashboard["last_scrape"]["scraped_at"] == latest
    assert dashboard["last_scrape"]["assignments"]["assignments"][0]["version"] == 1
    archive = client.get("/api/history/get-all-data-archive", headers=headers).json()
    for group in ("quizzes", "assignments", "grades", "absences"):
        assert len(archive[group]) == 1
        assert archive[group][0]["firstSeen"] == first
        assert archive[group][0]["scraped_at"] == latest
    assert archive["quizzes"][0]["grade"] == archive["grades"][0]["grade"] == "8"
    assert archive["assignments"][0]["version"] == 1
