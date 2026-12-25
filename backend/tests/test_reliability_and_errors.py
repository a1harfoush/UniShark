from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from uuid import uuid4

from celery.exceptions import Ignore, Retry
from redis.exceptions import ConnectionError, RedisError
import pytest

from celery_app import celery_app, require_redis_tls
from core import auth, readiness, redis_store, task_store
from core.redis_store import ExpiringStore
from core.security import encrypt_password
from scraper import enhanced_scraper
from scraper.scraper_logic import CaptchaApiKeysRequiredError, WrongCredentialsError
from tasks import PermanentScrapeError, TransientScrapeError, execute_scrape_task
from utils.error_tracker import ErrorTracker, ErrorType, MAX_CONSECUTIVE_FAILURES
import tasks


@pytest.fixture
def scrape_credentials(database, monkeypatch):
    database.tables["user_credentials"].append({
        "user_id": "db_regular", "dulms_username": "synthetic-student",
        "dulms_password_encrypted": encrypt_password("synthetic password"),
        "is_automation_active": True, "scraping_suspended": False,
    })
    monkeypatch.setattr(execute_scrape_task, "update_state", lambda **kw: None)
    monkeypatch.setattr(tasks, "UnifiedNotifier", lambda *_: SimpleNamespace(
        send_error_notification=lambda *a: None, send_suspension_notification=lambda: None,
    ))


def run_delivery(task_id, retries=0):
    execute_scrape_task.push_request(id=task_id, retries=retries)
    try:
        return execute_scrape_task.run("db_regular")
    finally:
        execute_scrape_task.pop_request()


def test_transient_retry_preserves_reservation_and_records_one_terminal_failure(
    database, scrape_credentials, monkeypatch,
):
    def retry(**options):
        assert isinstance(options["exc"], TransientScrapeError)
        raise Retry()

    monkeypatch.setattr(execute_scrape_task, "retry", retry)
    monkeypatch.setattr(tasks, "run_enhanced_scrape_for_user", lambda **kw: {
        "status": "failed", "error_type": ErrorType.NETWORK_TIMEOUT.value,
    })
    task_id = str(uuid4())
    for attempt in range(2):
        with pytest.raises(Retry):
            run_delivery(task_id, retries=attempt)
        assert database.tables["scraping_errors"] == []
        assert task_store.reserve_scrape("db_regular", "other-task") == task_id
    with pytest.raises(TransientScrapeError):
        run_delivery(task_id, retries=2)
    failures = database.tables["scraping_errors"]
    assert len(failures) == 1
    assert failures[0]["error_type"] == "network_timeout"
    assert failures[0]["consecutive_failure_count"] == 1
    assert task_store.reserve_scrape("db_regular", "next-task") == "next-task"


@pytest.mark.parametrize("error_type", ["wrong_credentials", "captcha_error", "ip_banned"])
def test_permanent_failure_does_not_retry_or_double_log(database, scrape_credentials, monkeypatch, error_type):
    monkeypatch.setattr(execute_scrape_task, "retry", lambda **kw: pytest.fail("Permanent failure retried"))
    monkeypatch.setattr(tasks, "run_enhanced_scrape_for_user", lambda **kw: {
        "status": "failed", "error_type": error_type, "error": "private Selenium exception",
    })
    with pytest.raises(PermanentScrapeError, match="Scrape failed"):
        run_delivery(str(uuid4()))
    errors = database.tables["scraping_errors"]
    assert len(errors) == 1
    assert errors[0]["error_type"] == error_type
    assert "private Selenium exception" not in errors[0]["error_message"]


@pytest.mark.parametrize(("exception", "error_type"), [
    (WrongCredentialsError, "wrong_credentials"), (CaptchaApiKeysRequiredError, "captcha_error"),
])
def test_enhanced_scraper_returns_typed_login_errors_with_cleanup(database, monkeypatch, exception, error_type):
    closed = []
    driver = SimpleNamespace(window_handles=[], quit=lambda: closed.append(True))
    monkeypatch.setattr(enhanced_scraper, "initialize_driver", lambda **kw: driver)

    def login(*args):
        raise exception("synthetic private text")

    monkeypatch.setattr(enhanced_scraper, "login", login)
    result = enhanced_scraper.run_enhanced_scrape_for_user("db_regular", "synthetic", "ignored", None, None)
    assert result == {"status": "failed", "error_type": error_type}
    assert not database.tables["scraping_errors"]
    assert closed == [True]


def test_suspended_task_does_not_scrape_retry_or_log(database, scrape_credentials, monkeypatch):
    database.tables["user_credentials"][0]["scraping_suspended"] = True
    monkeypatch.setattr(tasks, "run_enhanced_scrape_for_user", lambda **kw: pytest.fail("Suspended task ran"))
    monkeypatch.setattr(execute_scrape_task, "retry", lambda **kw: pytest.fail("Suspended task retried"))
    assert run_delivery(str(uuid4()))["status"] == "SUSPENDED"
    assert database.tables["scraping_errors"] == []


class FakeRedis:
    def __init__(self):
        self.store = ExpiringStore()

    def set(self, key, value, ex, nx=False):
        return self.store.set(key, value, ex, nx=nx)

    def get(self, key):
        return self.store.get(key)

    def eval(self, script, keys, key, owner, expires):
        assert keys == 1 and "GET" in script and "DEL" in script
        return self.store.compare(key, owner, expires)


@pytest.mark.parametrize("use_redis", [False, True])
def test_concurrent_enqueues_share_one_task_and_only_owner_releases(monkeypatch, use_redis):
    if use_redis:
        redis = FakeRedis()
        monkeypatch.setattr(redis_store, "get_redis", lambda: redis)
    queued = []
    monkeypatch.setattr(execute_scrape_task, "apply_async", lambda **kw: queued.append(kw))
    with ThreadPoolExecutor(max_workers=12) as pool:
        task_ids = list(pool.map(task_store.enqueue_scrape, ["db_regular"] * 30))
    assert len(set(task_ids)) == len(queued) == 1
    task_id = task_ids[0]
    assert task_store.get_task_owner(task_id) == "db_regular"
    task_store.release_scrape("db_regular", "stale-owner")
    assert task_store.reserve_scrape("db_regular", "second-id") == task_id
    task_store.release_scrape("db_regular", task_id)
    assert task_store.reserve_scrape("db_regular", "second-id") == "second-id"
    task_store.release_scrape("db_regular", task_id)
    assert task_store.reserve_scrape("db_regular", "third-id") == "second-id"


def test_second_delivery_cannot_run_chrome(scrape_credentials, monkeypatch):
    monkeypatch.setattr(tasks, "run_enhanced_scrape_for_user", lambda **kw: pytest.fail("Duplicate task ran"))
    assert task_store.claim_execution("db_regular", "current-worker")
    with pytest.raises(Ignore):
        run_delivery(str(uuid4()))


def test_publish_failure_releases_reservation(monkeypatch):
    def fail(**kw):
        raise ConnectionError("broker unavailable")

    monkeypatch.setattr(execute_scrape_task, "apply_async", fail)
    with pytest.raises(ConnectionError):
        task_store.enqueue_scrape("db_regular")
    assert task_store.reserve_scrape("db_regular", "another-task") == "another-task"


def test_production_requires_shared_redis_for_scrape_locks(monkeypatch):
    monkeypatch.setenv("ENVIRONMENT", "production")
    with pytest.raises(RedisError):
        task_store.reserve_scrape("db_regular", "task")


def test_suspend_at_six_and_summary_works_without_rpc(client, auth_headers, scrape_credentials, database):
    tracker = ErrorTracker("db_regular")
    for count in range(1, MAX_CONSECUTIVE_FAILURES + 1):
        assert tracker.log_error(ErrorType.WRONG_CREDENTIALS, "Check credentials") == (count == 6)
    errors = database.tables["scraping_errors"]
    assert [row["consecutive_failure_count"] for row in errors] == list(range(1, 7))
    assert all(datetime.fromisoformat(row["occurred_at"]).utcoffset() == timedelta(0) for row in errors)
    credentials = database.tables["user_credentials"][0]
    assert datetime.fromisoformat(credentials["suspended_at"]).tzinfo == timezone.utc
    response = client.get("/api/errors/summary", headers=auth_headers())
    assert response.status_code == 200
    assert response.json() == {
        "total_errors": 6, "recent_errors": 6, "is_suspended": True, "consecutive_failures": 6,
        "max_consecutive_failures": 6, "max_failures_before_suspension": 6,
        "last_error_at": errors[-1]["occurred_at"], "error_types": ["wrong_credentials"],
    }
    status = client.get("/api/errors/status", headers=auth_headers()).json()
    assert status["status"] == "suspended"
    assert status["max_failures_before_suspension"] == MAX_CONSECUTIVE_FAILURES == 6


def test_suspension_reset_cooldown_and_missing_rows(client, auth_headers, scrape_credentials, database):
    assert client.get("/api/errors/status", headers=auth_headers("user_admin")).status_code == 404
    assert client.post("/api/errors/reset-suspension", headers=auth_headers()).status_code == 200
    response = client.post("/api/errors/reset-suspension", headers=auth_headers())
    assert response.status_code == 429
    assert 0 < int(response.headers["Retry-After"]) <= 900
    assert database.tables["scraping_errors"][0]["error_type"] == "manual_reset"
    summary = client.get("/api/errors/summary", headers=auth_headers()).json()
    assert summary["total_errors"] == 0
    assert summary["consecutive_failures"] == 0


def test_health_is_independent_and_readiness_caches_results(client, monkeypatch, database, jwks):
    now = [100.0]
    monkeypatch.setattr(readiness, "monotonic", lambda: now[0])
    monkeypatch.setattr(auth, "monotonic", lambda: now[0])
    monkeypatch.setattr(readiness, "get_redis", lambda: SimpleNamespace(ping=lambda: True))
    assert client.get("/api/health").json() == {"status": "ok"}
    assert not database.queries and not jwks.calls
    response = client.get("/api/readiness")
    assert response.status_code == 200
    assert response.json() == {"supabase": True, "redis": True, "clerk_jwks": True}
    monkeypatch.setattr(readiness, "get_redis", lambda: None)
    database.failed_tables.add("users")
    assert client.get("/api/readiness").status_code == 200
    now[0] += 31
    jwks.keys = []
    response = client.get("/api/readiness")
    assert response.status_code == 503
    assert response.json() == {"supabase": False, "redis": False, "clerk_jwks": False}


def test_celery_uses_only_memory_and_tls_requires_certificates():
    assert celery_app.conf.broker_url == "memory://"
    assert celery_app.conf.result_backend == "cache+memory://"
    assert celery_app.conf.worker_max_memory_per_child % 1024 == 0
    assert require_redis_tls("rediss://example.com/0?ssl_cert_reqs=none") == (
        "rediss://example.com/0?ssl_cert_reqs=required"
    )


def test_history_is_paginated_and_archive_uses_latest_200(client, auth_headers, database):
    start = datetime(2026, 1, 1, tzinfo=timezone.utc)
    for day in range(205):
        data = {"assignments": {"assignments": [{"name": f"Assignment {day}"}]}}
        database.tables["scrape_history"].append({
            "id": str(day), "user_id": "db_regular", "status": "success", "new_items_found": 1,
            "scraped_data": data, "scraped_at": (start + timedelta(days=day)).isoformat(),
        })
    response = client.get("/api/history?limit=2&offset=1", headers=auth_headers())
    assert response.status_code == 200
    assert [row["id"] for row in response.json()] == ["203", "202"]
    assert client.get("/api/history?limit=201", headers=auth_headers()).status_code == 422
    response = client.get("/api/history/get-all-data-archive", headers=auth_headers())
    assert response.status_code == 200
    assert len(response.json()["assignments"]) == 200
    assert {row["name"] for row in response.json()["assignments"]} == {f"Assignment {i}" for i in range(5, 205)}


def test_scheduler_respects_intervals_after_failed_scrapes(database, monkeypatch):
    database.tables["user_credentials"].extend([
        {"user_id": "db_regular", "is_automation_active": True, "check_interval_hours": 4},
        {"user_id": "db_admin", "is_automation_active": True, "check_interval_hours": 4},
    ])
    database.tables["scraping_errors"].append({
        "id": 1, "user_id": "db_regular", "error_type": "wrong_credentials",
        "occurred_at": datetime.now(timezone.utc).isoformat(),
    })
    queued = []
    monkeypatch.setattr(tasks, "enqueue_scrape", lambda user_id, queue: queued.append((user_id, queue)))
    tasks.queue_all_users_scrape.run()
    assert queued == [("db_admin", "background")]
