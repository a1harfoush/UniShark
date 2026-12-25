# /backend/celery_app.py

from celery import Celery
from celery.signals import worker_ready, worker_process_init
import os
from dotenv import load_dotenv
import logging
import ssl
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

load_dotenv()
logging.getLogger("httpx").setLevel(logging.WARNING)
logging.getLogger("httpcore").setLevel(logging.WARNING)

@worker_ready.connect
def configure_worker_logging(sender=None, **kwargs):
    """Configure Cairo timezone logging when worker is ready"""
    from utils.logging_config import configure_cairo_logging
    configure_cairo_logging()
    logging.info("Worker logging configured with Cairo timezone")

@worker_process_init.connect
def configure_worker_process_logging(sender=None, **kwargs):
    """Configure Cairo timezone logging for each worker process"""
    from utils.logging_config import configure_cairo_logging
    configure_cairo_logging()

def require_redis_tls(url: str | None, *, broker: bool = False) -> str | None:
    if not url or not url.startswith("rediss://"):
        return url
    parsed = urlsplit(url)
    options = dict(parse_qsl(parsed.query, keep_blank_values=True))
    options["ssl_cert_reqs"] = "required"
    options.pop("ssl_check_hostname", None)
    if broker:
        # Kombu gives SSL parameters in the broker URL priority over its SSL config.
        options["ssl_check_hostname"] = "true"
    return urlunsplit(parsed._replace(query=urlencode(options)))


# Celery reads these variables ahead of constructor or config settings.
for variable in ("CELERY_BROKER_URL", "CELERY_RESULT_BACKEND"):
    if (value := os.getenv(variable, "")).startswith("rediss://"):
        os.environ[variable] = require_redis_tls(value, broker=variable == "CELERY_BROKER_URL")

celery_app = Celery(
    "tasks",
    broker=os.getenv("CELERY_BROKER_URL"),
    backend=os.getenv("CELERY_RESULT_BACKEND"),
    include=["tasks"]
)

# Enhanced configuration for better Windows compatibility
celery_app.conf.update(
    redis_backend_use_ssl={"ssl_cert_reqs": ssl.CERT_REQUIRED, "ssl_check_hostname": True}
    if (os.getenv("CELERY_RESULT_BACKEND") or "").startswith("rediss://") else None,
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    timezone="Africa/Cairo",
    enable_utc=False,
    # Add transport options to prevent Redis connection drops
    broker_transport_options={
        'visibility_timeout': 43200  # 12 hours
    },
    task_always_eager=False,
    task_eager_propagates=True,
    # Connection settings for better reliability
    broker_connection_retry_on_startup=True,
    broker_connection_retry=True,
    broker_connection_max_retries=10,
    # Result backend settings
    result_expires=3600,  # 1 hour
    result_persistent=True,
    # Task execution settings
    task_acks_late=True,
    worker_prefetch_multiplier=1,
    # Memory optimization settings
    worker_max_tasks_per_child=50,  # Restart worker after 50 tasks to prevent memory leaks
    worker_max_memory_per_child=int(os.getenv("WORKER_MAX_MEMORY_MB", "200")) * 1024,  # Convert MiB to KiB
    task_soft_time_limit=300,  # 5 minutes soft limit
    task_time_limit=600,  # 10 minutes hard limit
    # Beat scheduler settings
    beat_scheduler="celery.beat:PersistentScheduler",
    beat_schedule_filename="/tmp/celerybeat-schedule" if os.getenv("ENVIRONMENT") == "production" else "celerybeat-schedule",
    # Queue definitions
    task_queues = {
        "celery": {
            "exchange": "celery",
            "routing_key": "celery",
        },
        "manual": {
            "exchange": "manual",
            "routing_key": "manual",
        },
        "background": {
            "exchange": "background",
            "routing_key": "background",
        },
    },
    task_routes = {
        'tasks.execute_scrape_task': {'queue': 'manual'},
        'tasks.queue_all_users_scrape': {'queue': 'background'},
        'tasks.check_for_deadline_reminders': {'queue': 'background'},
    }
)

# Configure Celery Beat schedule for automated scraping
celery_app.conf.beat_schedule = {
    'master-scheduler-every-hour': {
        'task': 'tasks.queue_all_users_scrape',
        'schedule': 3600.0, # 1 hour in seconds
        'options': {
            'expires': 3300,  # Expire after 55 minutes to avoid overlap
        }
    },
    'check-for-deadline-reminders-hourly': {
        'task': 'tasks.check_for_deadline_reminders',
        'schedule': 3600.0, # Every hour
    },
}
