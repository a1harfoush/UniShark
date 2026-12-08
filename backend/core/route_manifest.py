PUBLIC = {
    ("GET", "/api/health"),
    ("GET", "/api/readiness"),
    ("POST", "/api/clerk/webhook"),
}

AUTHENTICATED = {
    ("GET", "/api/automation-status"),
    ("GET", "/api/dashboard"),
    ("GET", "/api/errors/history"),
    ("GET", "/api/errors/recent-logs"),
    ("GET", "/api/errors/status"),
    ("GET", "/api/errors/summary"),
    ("GET", "/api/history"),
    ("GET", "/api/history/get-all-data-archive"),
    ("GET", "/api/history/stats"),
    ("GET", "/api/history/{scrape_id}"),
    ("GET", "/api/scrape/task-status/{task_id}"),
    ("GET", "/api/settings"),
    ("POST", "/api/errors/reset-suspension"),
    ("POST", "/api/feedback"),
    ("POST", "/api/scrape/run-manual"),
    ("POST", "/api/settings"),
    ("POST", "/api/settings/validate-and-hunt"),
}

ADMIN = {
    ("GET", "/api/scheduler-status"),
    ("POST", "/api/force-queue-all-users"),
    ("POST", "/api/test-scheduler"),
    ("POST", "/api/test-scrape"),
}

ROUTE_TRUST_TIERS = {"public": PUBLIC, "authenticated": AUTHENTICATED, "admin": ADMIN}
