from functools import lru_cache
from threading import Lock

from supabase import Client, ClientOptions, create_client

from core.config import settings

_client: Client | None = None
_client_lock = Lock()


@lru_cache(maxsize=1)
def get_supabase_client() -> Client:
    global _client
    # lru_cache can call its wrapped function twice during concurrent first use.
    with _client_lock:
        if _client is None:
            _client = create_client(
                settings.SUPABASE_URL, settings.SUPABASE_SERVICE_KEY,
                options=ClientOptions(postgrest_client_timeout=5),
            )
        return _client
