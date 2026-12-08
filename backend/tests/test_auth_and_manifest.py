import inspect
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.routing import APIRoute

from core import auth
from core.admin import require_admin
from core.route_manifest import ROUTE_TRUST_TIERS
from main import app


def test_every_api_route_has_one_trust_tier_and_matching_dependencies():
    def dependencies(node):
        return {dependency.call for dependency in node.dependencies}.union(
            *(dependencies(child) for child in node.dependencies)
        )

    declared = {}
    for tier, routes in ROUTE_TRUST_TIERS.items():
        for key in routes:
            assert key not in declared
            declared[key] = tier

    actual = {}
    for route in app.router.routes:
        if isinstance(route, APIRoute):
            routes = [route]
        elif hasattr(route, "effective_route_contexts"):
            routes = route.effective_route_contexts()
        else:
            continue
        for api_route in routes:
            for method in api_route.methods:
                key = (method, api_route.path)
                assert key not in actual, f"Duplicate route: {key}"
                actual[key] = dependencies(api_route.dependant)

    assert set(actual) == set(declared)
    assert not inspect.iscoroutinefunction(auth.get_current_clerk_id)
    assert not inspect.iscoroutinefunction(auth.get_current_user_id)
    for key, calls in actual.items():
        tier = declared[key]
        assert (auth.get_current_clerk_id in calls) == (tier != "public"), key
        assert (require_admin in calls) == (tier == "admin"), key


def test_rs256_without_audience_is_accepted(client, auth_headers):
    response = client.get("/api/settings", headers=auth_headers())
    assert response.status_code == 200


@pytest.mark.parametrize("claims", [
    {"algorithm": "none"},
    {"algorithm": "HS256"},
    {"iss": "https://different.example.com"},
    {"azp": "https://forged.example.com"},
    {"azp": None},
    {"exp": datetime.now(timezone.utc) - timedelta(minutes=1)},
    {"nbf": datetime.now(timezone.utc) + timedelta(minutes=1)},
])
def test_invalid_tokens_receive_generic_401(client, signing_keys, claims):
    token = signing_keys[0].token(**claims)
    response = client.get("/api/settings", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 401
    assert response.json() == {"detail": "Authentication failed"}


def test_invalid_bearer_header_and_optional_azp(client, auth_headers, monkeypatch):
    assert client.get("/api/settings").json() == {"detail": "Authentication failed"}
    monkeypatch.delenv("CLERK_ALLOWED_ORIGINS")
    assert client.get("/api/settings", headers=auth_headers(azp=None)).status_code == 200


def test_unknown_kid_refreshes_once_with_cooldown(client, jwks, signing_keys, auth_headers, monkeypatch):
    time = [100.0]
    monkeypatch.setattr(auth, "monotonic", lambda: time[0])
    assert client.get("/api/settings", headers=auth_headers()).status_code == 200
    jwks.keys = [signing_keys[1].jwk]
    rotated = {"Authorization": f"Bearer {signing_keys[1].token()}"}
    assert client.get("/api/settings", headers=rotated).status_code == 200
    for _ in range(3):
        response = client.get("/api/settings", headers=auth_headers())
        assert response.status_code == 401
        assert response.json() == {"detail": "Authentication failed"}
    assert len(jwks.calls) == 2
    assert all(options["allow_redirects"] is False for _, options in jwks.calls)
    time[0] += 31
    jwks.keys = [signing_keys[0].jwk]
    assert client.get("/api/settings", headers=auth_headers()).status_code == 200
    time[0] += 3601
    assert client.get("/api/settings", headers=auth_headers()).status_code == 200
    assert len(jwks.calls) == 4


def test_admin_guards(client, auth_headers, monkeypatch):
    paths = [("get", "/api/scheduler-status"), ("post", "/api/test-scheduler"),
             ("post", "/api/force-queue-all-users"), ("post", "/api/test-scrape")]
    for method, path in paths:
        assert getattr(client, method)(path, headers=auth_headers()).status_code == 403
        assert getattr(client, method)(path, headers=auth_headers("user_admin")).status_code == 200
    monkeypatch.setenv("ADMIN_CLERK_IDS", "")
    response = client.get("/api/scheduler-status", headers=auth_headers("user_admin"))
    assert response.json() == {"detail": "Forbidden"}


@pytest.mark.parametrize("method,path", [
    ("get", "/api/test-no-auth"), ("get", "/api/feedback/test"),
    ("get", "/api/clerk/webhook/test"), ("post", "/api/clerk/webhook/test"),
])
def test_diagnostic_routes_removed(client, method, path):
    assert getattr(client, method)(path).status_code == 404


def test_cors_only_allows_configured_origins(client):
    headers = {"Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "Authorization"}
    allowed = client.options("/api/settings", headers={**headers, "Origin": "https://app.example.com"})
    denied = client.options("/api/settings", headers={**headers, "Origin": "https://outside.example.com"})
    assert allowed.headers["Access-Control-Allow-Origin"] == "https://app.example.com"
    assert allowed.headers["Access-Control-Allow-Credentials"] == "true"
    assert "Access-Control-Allow-Origin" not in denied.headers


def test_issuer_fallback_requires_unset_explicit_config(monkeypatch):
    from base64 import urlsafe_b64encode

    host = "clerk.example.com"
    key = "pk_test_" + urlsafe_b64encode(f"{host}$".encode()).decode().rstrip("=")
    monkeypatch.setenv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", key)
    monkeypatch.setenv("CLERK_ISSUER", "")
    assert auth._issuer() is None
    monkeypatch.delenv("CLERK_ISSUER")
    assert auth._issuer() == f"https://{host}"
    invalid = urlsafe_b64encode(b"clerk.example.com@outside.example$").decode()
    monkeypatch.setenv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "pk_live_" + invalid)
    assert auth._issuer() is None
