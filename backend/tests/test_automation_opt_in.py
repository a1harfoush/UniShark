from datetime import datetime, timedelta, timezone
from unittest.mock import Mock

import pytest

from core import task_store
import tasks


@pytest.fixture
def queued(monkeypatch):
    """Capture the worker boundary while exercising the real reservation logic."""
    deliveries = []
    monkeypatch.setattr(tasks.execute_scrape_task, "apply_async", lambda **kw: deliveries.append(kw))
    monkeypatch.setattr(tasks, "UnifiedNotifier", Mock())
    return deliveries


def test_reset_clears_suspension_without_restarting_automation(client, database, auth_headers, queued):
    headers = auth_headers()
    suspended_at = (datetime.now(timezone.utc) - timedelta(days=2)).isoformat()
    database.tables["user_credentials"].append({
        "user_id": "db_regular", "scraping_suspended": True, "is_automation_active": False,
        "suspended_at": suspended_at, "suspension_reason": "Repeated failures",
    })
    database.tables["scraping_errors"].append({
        "user_id": "db_regular", "error_type": "wrong_credentials",
        "consecutive_failure_count": 6, "occurred_at": suspended_at,
    })

    assert client.post("/api/errors/reset-suspension", headers=headers).json()["success"]
    status = client.get("/api/errors/status", headers=headers).json()
    assert status["status"] == "disabled"
    assert status["is_suspended"] is status["is_automation_active"] is False
    assert status["suspended_at"] is status["suspension_reason"] is None
    assert status["consecutive_failures"] == 0
    logs = client.get("/api/errors/recent-logs", headers=headers).json()
    assert logs["total_logs"] == 1
    assert logs["error_count"] == logs["success_count"] == 0
    tasks.queue_all_users_scrape.run()
    assert queued == []

    assert client.post("/api/settings", headers=headers, json={"is_automation_active": True}).is_success
    tasks.queue_all_users_scrape.run()
    assert [item["args"] for item in queued] == [["db_regular", "background"]]


@pytest.mark.parametrize("path", ["/api/settings/validate-and-hunt", "/api/scrape/run-manual"])
def test_settings_and_manual_scan_do_not_opt_in(client, database, auth_headers, queued, monkeypatch, path):
    headers = auth_headers()
    assert client.get("/api/settings", headers=headers).json()["is_automation_active"] is False
    assert client.post("/api/settings", headers=headers, json={
        "dulms_username": "example", "dulms_password": "synthetic", "check_interval_hours": 2,
    }).is_success
    tasks.queue_all_users_scrape.run()
    assert queued == []
    scrape = Mock(return_value={"status": "success", "data": {"assignments": {"assignments": []}}})
    monkeypatch.setattr(tasks, "run_enhanced_scrape_for_user", scrape)
    response = client.post(path, headers=headers)
    delivery, = queued
    assert delivery["task_id"] == response.json()["task_id"]
    assert delivery["queue"] == "manual"
    result = tasks.execute_scrape_task.apply(**delivery, throw=True)
    assert result.result["status"] == "SUCCESS"
    scrape.assert_called_once()
    assert database.tables["scrape_history"][0]["status"] == "success"
    assert client.get("/api/settings", headers=headers).json()["is_automation_active"] is False
    status = client.get("/api/automation-status", headers=headers).json()
    assert status["automation_active"] is False
    assert status["next_scrape_due"] is None


@pytest.mark.parametrize("retries", [0, 1])
def test_opt_out_cancels_queued_work_and_releases_both_locks(
    client, database, auth_headers, queued, monkeypatch, retries,
):
    headers = auth_headers()
    assert client.post("/api/settings", headers=headers, json={"is_automation_active": True}).is_success
    tasks.queue_all_users_scrape.run()
    delivery, = queued
    assert delivery["queue"] == "background"
    assert client.post("/api/settings", headers=headers, json={"is_automation_active": False}).is_success
    monkeypatch.setattr(tasks, "decrypt_password", lambda *_: pytest.fail("Read credentials after opt-out"))
    monkeypatch.setattr(tasks, "run_enhanced_scrape_for_user", lambda **kw: pytest.fail("Ran after opt-out"))
    result = tasks.execute_scrape_task.apply(**delivery, retries=retries, throw=True)
    assert result.result["status"] == "DISABLED"
    assert database.tables["scrape_history"] == database.tables["scraping_errors"] == []
    tasks.UnifiedNotifier.assert_not_called()
    assert task_store.reserve_scrape("db_regular", "next") == "next"
    assert task_store.claim_execution("db_regular", "next")


def test_user_and_admin_status_and_schedulers_exclude_suspended_or_inactive_profiles(
    client, database, auth_headers, queued,
):
    admin = auth_headers("user_admin")
    database.tables["user_credentials"].extend([
        {"user_id": "db_regular", "is_automation_active": True, "scraping_suspended": True},
        {"user_id": "db_inactive", "is_automation_active": False, "scraping_suspended": False},
        {"user_id": "db_admin", "is_automation_active": True, "check_interval_hours": 4},
    ])
    last = datetime.now(timezone.utc) - timedelta(hours=5)
    for user_id in ("db_regular", "db_admin"):
        database.tables["scrape_history"].append({
            "user_id": user_id, "status": "success", "scraped_at": last.isoformat(),
        })
    suspended = client.get("/api/automation-status", headers=auth_headers()).json()
    assert suspended["automation_active"] is False
    assert suspended["next_scrape_due"] is None
    assert client.get("/api/errors/status", headers=auth_headers()).json()["is_automation_active"] is False
    settings = client.get("/api/settings", headers=auth_headers()).json()
    assert settings["is_automation_active"] is False and settings["scraping_suspended"] is True
    active = client.get("/api/automation-status", headers=admin).json()
    assert active["automation_active"] is True
    assert active["next_scrape_due"] == (last + timedelta(hours=4)).isoformat()
    overview = client.get("/api/scheduler-status", headers=admin).json()
    assert overview["active_users"] == overview["users_due_for_scrape"] == 1
    assert overview["inactive_users"] == 2
    assert overview["user_details"]["due_for_scrape"][0]["user_id"] == "db_admin"

    assert client.post("/api/test-scheduler", headers=admin).json()["active_users_found"] == 1
    forced = client.post("/api/force-queue-all-users", headers=admin).json()
    assert forced["queued_count"] == 1
    assert forced["queued_tasks"] == [{"user_id": "db_admin", "task_id": queued[0]["task_id"]}]
    assert [item["args"] for item in queued] == [["db_admin", "background"]]
