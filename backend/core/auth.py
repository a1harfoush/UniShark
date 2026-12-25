import base64
import binascii
import logging
import os
import re
from threading import Lock
from time import monotonic
from urllib.parse import urlsplit

import jwt
import requests
from fastapi import Depends, Header, HTTPException

from db.supabase_client import get_supabase_client

logger = logging.getLogger(__name__)
_HOST = re.compile(r"(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}", re.ASCII)


def _issuer() -> str | None:
    configured = os.getenv("CLERK_ISSUER")
    if configured is not None:
        value = configured.strip().rstrip("/")
        try:
            parsed = urlsplit(value)
            if parsed.scheme == "https" and _HOST.fullmatch(parsed.netloc) and not (
                parsed.path or parsed.query or parsed.fragment
            ) and value == f"https://{parsed.netloc}":
                return value
        except ValueError:
            pass
        logger.warning("CLERK_ISSUER must be an HTTPS origin")
        return None

    logger.warning("CLERK_ISSUER is unset. Set it explicitly instead of deriving it from a publishable key.")
    publishable_key = os.getenv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "")
    if not publishable_key.startswith(("pk_test_", "pk_live_")):
        return None
    try:
        encoded = publishable_key[8:]
        decoded = base64.b64decode(encoded + "=" * (-len(encoded) % 4), altchars=b"-_", validate=True).decode("ascii")
    except (binascii.Error, UnicodeError):
        return None
    host = decoded.removesuffix("$")
    return f"https://{host}" if decoded.endswith("$") and _HOST.fullmatch(host) else None


CLERK_ISSUER = _issuer()


class ClerkJWKS:
    def __init__(self):
        self.lock = Lock()
        self.keys = {}
        self.expires = 0.0
        self.next_refresh = 0.0
        self.next_unknown_refresh = 0.0

    def _refresh(self, *, unknown_kid=False, probe=False):
        now = monotonic()
        if unknown_kid:
            if now < self.next_unknown_refresh:
                return
            self.next_unknown_refresh = now + 30
        elif not probe and now < self.next_refresh:
            return
        self.next_refresh = now + 30
        if not CLERK_ISSUER:
            raise ValueError("Clerk issuer is missing")
        response = requests.get(f"{CLERK_ISSUER}/.well-known/jwks.json", timeout=4, allow_redirects=False)
        if response.status_code != 200:
            raise ValueError("JWKS unavailable")
        keys = {
            key["kid"]: jwt.PyJWK.from_dict(key, algorithm="RS256").key
            for key in response.json()["keys"]
            if key.get("kty") == "RSA" and key.get("use", "sig") == "sig"
            and isinstance(key.get("kid"), str)
        }
        if not keys:
            raise ValueError("No signing keys")
        self.keys = keys
        self.expires = monotonic() + 3600

    def get_key(self, kid: str):
        with self.lock:
            if monotonic() >= self.expires:
                self._refresh()
            elif kid not in self.keys:
                self._refresh(unknown_kid=True)
            if monotonic() >= self.expires:
                raise ValueError("Signing keys unavailable")
            return self.keys[kid]

    def ready(self) -> bool:
        with self.lock:
            if not self.keys or monotonic() - (self.expires - 3600) >= 30:
                self._refresh(probe=True)
            return monotonic() < self.expires and bool(self.keys)


clerk_jwks = ClerkJWKS()


def get_current_clerk_id(authorization: str | None = Header(None)) -> str:
    try:
        scheme, token = (authorization or "").split()
        if scheme.lower() != "bearer":
            raise ValueError("Invalid authorization")
        kid = jwt.get_unverified_header(token).get("kid")
        if not isinstance(kid, str) or not kid:
            raise ValueError("Missing key ID")
        claims = jwt.decode(
            token, clerk_jwks.get_key(kid), algorithms=["RS256"], issuer=CLERK_ISSUER,
            options={"require": ["iss", "sub", "exp"], "verify_aud": False}, leeway=5,
        )
        origins = {item.strip() for item in os.getenv("CLERK_ALLOWED_ORIGINS", "").split(",") if item.strip()}
        if not isinstance(claims["sub"], str) or not claims["sub"] or (
            origins and claims.get("azp") not in origins
        ):
            raise ValueError("Invalid claims")
        from api.clerk_webhooks import is_clerk_user_deleted
        if is_clerk_user_deleted(claims["sub"]):
            raise ValueError("Deleted subject")
        return claims["sub"]
    except (ValueError, KeyError, TypeError, AttributeError, jwt.PyJWTError, requests.RequestException):
        raise HTTPException(status_code=401, detail="Authentication failed", headers={"WWW-Authenticate": "Bearer"}) from None


def get_current_user_id(clerk_user_id: str = Depends(get_current_clerk_id)) -> str:
    try:
        result = get_supabase_client().table("users").select("id").eq("clerk_user_id", clerk_user_id).limit(1).execute()
    except Exception:
        logger.error("User lookup failed")
        raise HTTPException(status_code=500, detail="Database error") from None
    if not result.data:
        raise HTTPException(status_code=404, detail="User not found")
    return result.data[0]["id"]
