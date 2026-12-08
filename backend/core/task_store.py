import logging
from uuid import uuid4

from redis.exceptions import RedisError

from core.redis_store import RedisStore

logger = logging.getLogger(__name__)
LOCK_TTL = 900
OWNER_TTL = 7200
store = RedisStore(shared_in_production=True)


def get_task_owner(task_id: str) -> str | None:
    return store.get(f"task_owner:{task_id}")


def record_task_owner(task_id: str, user_id: str):
    store.set(f"task_owner:{task_id}", user_id, OWNER_TTL)


def reserve_scrape(user_id: str, task_id: str) -> str:
    key = f"scrape_lock:{user_id}"
    while not store.set(key, task_id, LOCK_TTL, nx=True):
        active_id = store.get(key)
        if active_id is not None:
            return active_id
    return task_id


def refresh_scrape(user_id: str, task_id: str) -> bool:
    return store.compare(f"scrape_lock:{user_id}", task_id, LOCK_TTL)


def release_scrape(user_id: str, task_id: str):
    _release(f"scrape_lock:{user_id}", task_id)


def claim_execution(user_id: str, execution_id: str) -> bool:
    return store.set(f"scrape_execution:{user_id}", execution_id, LOCK_TTL, nx=True)


def release_execution(user_id: str, execution_id: str):
    _release(f"scrape_execution:{user_id}", execution_id)


def _release(key: str, owner: str):
    try:
        store.compare(key, owner)
    except RedisError:
        logger.warning("Scrape lease release failed. The lease will expire.")


def enqueue_scrape(user_id: str, queue: str = "manual") -> str:
    from tasks import execute_scrape_task

    task_id = str(uuid4())
    active_id = reserve_scrape(user_id, task_id)
    if active_id != task_id:
        return active_id
    try:
        record_task_owner(task_id, user_id)
        execute_scrape_task.apply_async(args=[user_id, queue], queue=queue, task_id=task_id)
    except Exception:
        release_scrape(user_id, task_id)
        raise
    return task_id
