import os
from pathlib import Path
import socket
import sys
from threading import local
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

import pytest

os.environ.update({
    "PYTHON_DOTENV_DISABLED": "1",
    "ENVIRONMENT": "test",
    "CELERY_BROKER_URL": "memory://",
    "CELERY_RESULT_BACKEND": "cache+memory://",
    "REDIS_URL": "",
    "UPSTASH_REDIS_URL": "",
    "SECRET_KEY": "hermetic-unishark-test-key",
    "CLERK_ISSUER": "https://clerk.example.com",
    "CLERK_ALLOWED_ORIGINS": "https://app.example.com",
    "CORS_ALLOWED_ORIGINS": "https://app.example.com",
    "ADMIN_CLERK_IDS": "user_admin",
    "CLERK_WEBHOOK_SIGNING_SECRET": "whsec_dGVzdC13ZWJob29rLXNpZ25pbmcta2V5",
    "SUPABASE_URL": "https://example.supabase.co",
    "SUPABASE_KEY": "dummy-anon-key",
    "SUPABASE_SERVICE_KEY": "dummy-service-key",
    "DISCORD_FEEDBACK_WEBHOOK_URL": "",
    "TELEGRAM_BOT_TOKEN": "",
    "BREVO_API_KEY": "",
})
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import jwt
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi.testclient import TestClient
from postgrest.exceptions import APIError

from api import clerk_webhooks, error_tracking
from core import auth, rate_limit, readiness, redis_store, task_store
from core.redis_store import ExpiringStore
from db.supabase_client import get_supabase_client
from main import app
from notifications import unified_notifier
from utils import error_tracker
import main
import tasks


class Query:
    def __init__(self, db, table):
        self.db, self.table = db, table
        self.matches = []
        self.sorts = []
        self.start, self.stop = 0, None
        self.columns, self.count, self.head = "*", None, False
        self.action = "select"
        self.payload = None
        self.conflict = None
        self.ignore_duplicates = False

    def select(self, columns, count=None, head=False):
        self.columns, self.count, self.head = columns, count, head
        return self

    def eq(self, key, value):
        self.matches.append(lambda row: row.get(key) == value)
        return self

    def neq(self, key, value):
        self.matches.append(lambda row: row.get(key) != value)
        return self

    def gte(self, key, value):
        self.matches.append(lambda row: row.get(key) is not None and row[key] >= value)
        return self

    def gt(self, key, value):
        self.matches.append(lambda row: row.get(key) is not None and row[key] > value)
        return self

    def order(self, key, desc=False, nullsfirst=None):
        self.sorts.append((key, desc))
        return self

    def limit(self, count):
        self.stop = count
        return self

    def range(self, start, end):
        self.start, self.stop = start, end + 1
        return self

    def insert(self, payload):
        self.action, self.payload = "insert", dict(payload)
        return self

    def update(self, payload):
        self.action, self.payload = "update", dict(payload)
        return self

    def upsert(self, payload, *, on_conflict, ignore_duplicates=False):
        self.action, self.payload = "upsert", dict(payload)
        self.conflict = on_conflict.split(",")
        self.ignore_duplicates = ignore_duplicates
        return self

    def delete(self):
        self.action = "delete"
        return self

    def execute(self):
        self.db.queries.append(self)
        if self.table in self.db.failed_tables:
            raise APIError({"message": "private database error", "code": "XX000"})
        if self.db.missing_personality and self.table == "user_credentials" and (
            "notification_personality" in (self.payload or {}) or "notification_personality" in self.columns
        ):
            raise APIError({"message": "Could not find notification_personality", "code": self.db.missing_personality})
        rows = self.db.tables[self.table]
        matched = [row for row in rows if all(predicate(row) for predicate in self.matches)]
        if self.action == "select":
            for key, desc in reversed(self.sorts):
                present = [row for row in matched if row.get(key) is not None]
                missing = [row for row in matched if row.get(key) is None]
                matched = sorted(present, key=lambda row: row[key], reverse=desc) + missing
            selected = matched[self.start:self.stop]
            if self.columns != "*":
                selected = [self._project(row) for row in selected]
            return SimpleNamespace(data=[] if self.head else [dict(row) for row in selected],
                                   count=len(matched) if self.count else None)
        if self.action == "delete":
            self.db.tables[self.table] = [row for row in rows if row not in matched]
        elif self.action == "update":
            for row in matched:
                row.update(self.payload)
        else:
            conflict = next((row for row in rows if self.conflict and all(
                row.get(key) == self.payload[key] for key in self.conflict
            )), None)
            if conflict is not None:
                if self.ignore_duplicates:
                    matched = []
                else:
                    conflict.update(self.payload)
                    matched = [conflict]
            else:
                row = {"id": f"{self.table}-{len(rows) + 1}", **self.payload}
                rows.append(row)
                matched = [row]
        return SimpleNamespace(data=[dict(row) for row in matched], count=None)

    def _project(self, row):
        projection = {}
        for column in self.columns.split(","):
            alias, _, expression = column.strip().rpartition(":")
            path = expression.split("->")
            value = row
            for field in path:
                value = value.get(field) if isinstance(value, dict) else None
            projection[alias or path[-1]] = value
        return projection


class FakePostgrest:
    def __init__(self):
        self.tables = {
            "users": [
                {"id": "db_regular", "clerk_user_id": "user_regular", "email": "regular@example.com"},
                {"id": "db_admin", "clerk_user_id": "user_admin", "email": "admin@example.com"},
            ],
            "user_credentials": [], "scraping_errors": [], "scrape_history": [],
            "notification_dedup": [], "sent_reminders": [],
        }
        self.queries = []
        self.missing_personality = None
        self.failed_tables = set()

    def table(self, name):
        assert name in self.tables, f"Unexpected DB table: {name}"
        return Query(self, name)


class SigningKey:
    def __init__(self, kid):
        self.kid = kid
        self.private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        self.jwk = jwt.algorithms.RSAAlgorithm.to_jwk(self.private_key.public_key(), as_dict=True)
        self.jwk.update({"kid": kid, "use": "sig", "alg": "RS256"})

    def token(self, sub="user_regular", algorithm="RS256", **overrides):
        now = datetime.now(timezone.utc)
        claims = {"sub": sub, "iss": os.environ["CLERK_ISSUER"], "azp": "https://app.example.com",
                  "nbf": now, "exp": now + timedelta(minutes=5), **overrides}
        key = {"none": None, "HS256": "fake-hmac-key-for-testing-only-1234567"}.get(algorithm, self.private_key)
        return jwt.encode(claims, key, algorithm=algorithm, headers={"kid": self.kid})


@pytest.fixture(scope="session")
def signing_keys():
    return SigningKey("key-one"), SigningKey("key-two")


@pytest.fixture(autouse=True)
def no_network(monkeypatch):
    def blocked(*args, **kwargs):
        raise AssertionError("Tests may not make network connections")

    # Windows constructs asyncio's wakeup socketpair over a local TCP socket.
    context = local()
    connect, socketpair = socket.socket.connect, socket.socketpair

    def guarded_connect(sock, address):
        if getattr(context, "creating_socketpair", False):
            return connect(sock, address)
        return blocked(sock, address)

    def local_socketpair(*args, **kwargs):
        context.creating_socketpair = True
        try:
            return socketpair(*args, **kwargs)
        finally:
            context.creating_socketpair = False

    monkeypatch.setattr(socket, "socketpair", local_socketpair)
    monkeypatch.setattr(socket.socket, "connect", guarded_connect)
    monkeypatch.setattr(socket.socket, "connect_ex", blocked)
    monkeypatch.setattr(socket.socket, "sendto", blocked)
    monkeypatch.setattr(socket, "getaddrinfo", blocked)


@pytest.fixture(autouse=True)
def fake_redis_and_readiness(monkeypatch):
    monkeypatch.setattr(redis_store, "get_redis", lambda: None)
    monkeypatch.setattr(rate_limit.store, "fallback", ExpiringStore())
    monkeypatch.setattr(task_store.store, "fallback", ExpiringStore())
    monkeypatch.setattr(clerk_webhooks.webhook_state_store, "fallback", ExpiringStore())
    monkeypatch.setattr(readiness, "_expires", 0)
    monkeypatch.setattr(readiness, "_cached", {})


@pytest.fixture
def database(monkeypatch):
    db = FakePostgrest()
    for module in (auth, main, clerk_webhooks, error_tracking, error_tracker, readiness, tasks, unified_notifier):
        monkeypatch.setattr(module, "get_supabase_client", lambda: db)
    app.dependency_overrides[get_supabase_client] = lambda: db
    yield db
    app.dependency_overrides.clear()


@pytest.fixture
def jwks(monkeypatch, signing_keys):
    state = SimpleNamespace(keys=[signing_keys[0].jwk], calls=[])
    cache = auth.ClerkJWKS()
    monkeypatch.setattr(auth, "clerk_jwks", cache)
    monkeypatch.setattr(readiness, "clerk_jwks", cache)

    def fetch(url, **options):
        state.calls.append((url, options))
        return SimpleNamespace(status_code=200, json=lambda: {"keys": state.keys})

    monkeypatch.setattr(auth.requests, "get", fetch)
    return state


@pytest.fixture
def client(database, jwks):
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def auth_headers(signing_keys):
    def headers(sub="user_regular", **claims):
        return {"Authorization": f"Bearer {signing_keys[0].token(sub, **claims)}"}

    return headers
