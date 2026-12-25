# UniShark Production Readiness Plan

> Generated from the full security and health audit of the DULMS Watcher codebase.
> This document is the single source of truth for all remaining work before the app
> can be considered production-hardened. Nothing in this plan modifies code — it is
> a reference for implementation.

---

## Current State Snapshot

| Attribute | Value |
|---|---|
| Local branch | `local` at `5670540` |
| GitHub `origin/local` | `d7c53a5` (9 commits behind local) |
| Working tree | 81 dirty entries (34 modified, 22 deleted, 25 untracked) |
| Landing page source | Untracked — not reproducible from a fresh clone |
| Build (`npm run build`) | Clean (11 routes), ESLint warnings suppressed via `ignoreDuringBuilds` |
| Backend compile check | Clean (`python -m compileall`) |
| Live smoke test | `/` and `/terms` return 200; `/api/health` returns 200 |
| Known secret exposures | `frontend/.env.production` tracked in history; `scripts/redis_reset.py` hardcoded Redis URL |
| Admin authorization | Missing on all scheduler/testing/force-queue endpoints |
| Diagnostic routes | Multiple unauthenticated test endpoints in production |

---

## Guiding Principles

1. No secret value ever appears in source code, logs, error responses, or Docker layers.
2. Every commit on `local` must produce a deployable, buildable, lintable artifact.
3. Least-privilege: users can only access their own data; admin actions require an explicit allowlist.
4. Fail closed: authentication/authorization failures return generic messages with no internal details.
5. All changes are atomic and independently reversible.

---

## Phase 0 — Repository Hygiene & Release Integrity

Goal: make the working tree committable and the repository reproducible from a fresh clone.

### 0.1 Track the landing page source

All new landing components, hooks, and utilities are currently untracked. They must be staged and committed so a checkout of HEAD reproduces the working app.

Files to stage:

```
frontend/src/components/landing/Alerts.tsx
frontend/src/components/landing/BackgroundCanvas.tsx
frontend/src/components/landing/BootOverlay.tsx
frontend/src/components/landing/Features.tsx
frontend/src/components/landing/Footer.tsx
frontend/src/components/landing/Globe.tsx
frontend/src/components/landing/Hero.tsx
frontend/src/components/landing/HowItWorks.tsx
frontend/src/components/landing/LandingExperience.tsx
frontend/src/components/landing/Radar.tsx
frontend/src/components/landing/SharkStream.tsx
frontend/src/components/landing/SystemStatus.tsx
frontend/src/components/landing/Ticker.tsx
frontend/src/components/landing/ui/*
frontend/src/components/ScanlineOverlay.tsx
frontend/src/components/DashboardGrid.tsx
frontend/src/components/dashboard/EnhancedKPICard.tsx
frontend/src/components/charts/*
frontend/src/hooks/*
frontend/src/utils/*
```

### 0.2 Update `.gitignore` rules

The root `.gitignore` line 55 has `*.md` which blocks tracking of documentation files like this one. Either:

Option A (recommended): Add a negation rule `!docs/*.md` so all docs are tracked.

Option B: Rename docs to a tracked extension (`.txt`, `.adoc`).

Additional entries to add to root `.gitignore`:

```gitignore
# Testing artifacts
testing/

# Claude/AI config
.claude/

# Prototype source (already ported)
unishark-academic-monitoring-dashboard (2)/
```

### 0.3 Add `backend/.dockerignore`

Create `backend/.dockerignore` to prevent secrets and dev files from leaking into Docker image layers:

```dockerignore
.env
.env.*
__pycache__/
*.pyc
tests/
*.md
.git/
```

### 0.4 Clean up prototype folder

The directory `unishark-academic-monitoring-dashboard (2)/` is the original prototype that has been fully ported. Decision needed: delete it from the working tree, or just ignore it (step 0.2 handles ignoring).

Recommendation: delete it. It is 100% superseded and adds confusion.

### 0.5 Commit strategy

Create a single well-scoped commit (or a small series) that captures:

1. All landing page source (0.1)
2. All backend quick-fixes already in the working tree (error router mount, duplicate route removal, auth consolidation, middleware cleanup)
3. All dead code deletions already in the working tree
4. Dependency additions (`motion`, `@chenglou/pretext`)
5. Font and metadata changes
6. `.gitignore` updates (0.2)
7. `.dockerignore` addition (0.3)

Do NOT include any security fixes in this commit — those come in Phase 1 with credential rotation.

---

## Phase 1 — P0 Security Containment

Goal: eliminate all secret exposures, enforce authorization boundaries, and remove unsafe diagnostic surfaces.

### 1.1 Remove tracked secrets from Git history

**Problem:** `frontend/.env.production` was committed at `ca2e117` and contains `CLERK_SECRET_KEY`. Git ignore rules do not retroactively remove tracked files.

**Steps:**

1. Remove from the index without deleting the local file:
   ```bash
   git rm --cached frontend/.env.production
   ```
2. Verify `.gitignore` coverage (already covered by `frontend/.gitignore` line 34: `.env*`).
3. Commit the removal.
4. Scrub from all history using `git filter-repo` (preferred) or BFG Repo Cleaner:
   ```bash
   # Install if needed
   pip install git-filter-repo

   # Scrub the file from all commits
   git filter-repo --invert-paths --path frontend/.env.production --force
   ```
5. Force-push the rewritten history to `origin`:
   ```bash
   git push origin --force --all
   git push origin --force --tags
   ```
6. Notify any collaborators to re-clone (force-push rewrites SHAs).

**Post-scrub verification:**
```bash
git log --all --full-history -- frontend/.env.production
# Should return empty
```

### 1.2 Remove hardcoded Redis credential

**File:** `scripts/redis_reset.py:4-6`

**Current code:**
```python
UPSTASH_REDIS_URL = os.getenv(
    "UPSTASH_REDIS_URL",
    "rediss://default:gQAA...@live-badger-95845.upstash.io:6379",
)
```

**Fix:** Remove the fallback string entirely:
```python
UPSTASH_REDIS_URL = os.getenv("UPSTASH_REDIS_URL")
if not UPSTASH_REDIS_URL:
    print("Error: UPSTASH_REDIS_URL environment variable is required.")
    sys.exit(1)
```

Also audit these files for similar patterns:
- `backend/test_redis_simple.py` — uses env var only (safe, but prints partial URL at line 10)
- `backend/check_redis.py` — uses env var only (safe, but prints partial URL at line 20)
- `deploy_heroku.py:37-38, 119-138` — can echo secret-bearing Heroku CLI commands to stdout

**For `deploy_heroku.py`:** Either delete the file (if manual Heroku deploys are not used) or mask secret values in any printed commands.

### 1.3 Rotate all exposed credentials

After scrubbing history, rotate every credential that was ever committed or hardcoded:

| Credential | Where exposed | Rotation action |
|---|---|---|
| `CLERK_SECRET_KEY` | `frontend/.env.production` in git history | Regenerate in Clerk Dashboard > API Keys; update Vercel and Heroku env vars |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Same file | Regenerate alongside secret key |
| Redis URL + password | `scripts/redis_reset.py` hardcoded | Regenerate password in Upstash console; update Heroku `CELERY_BROKER_URL` and `UPSTASH_REDIS_URL` |
| Discord webhook URLs | Stored per-user in Supabase, returned to browser | See step 1.7 for masking; webhooks themselves are user-owned |
| CAPTCHA site/secret keys | Returned by settings API | See step 1.7; rotate if the secret key was ever logged |

**Verification after rotation:**
- Backend health check returns 200
- Clerk sign-in/sign-up works
- Celery worker connects to Redis
- Scheduled scrapes execute
- Telegram notifications deliver
- Discord notifications deliver

### 1.4 Add admin authorization

**Problem:** Any authenticated user can hit privileged endpoints.

**Affected endpoints and files:**

| Endpoint | File | Line |
|---|---|---|
| `POST /api/test-scheduler` | `backend/api/testing.py` | ~15 |
| `POST /api/force-queue-all-users` | `backend/api/scheduler.py` | ~45 |
| `GET /api/scheduler-status` | `backend/api/scheduler.py` | ~80 |
| `POST /api/test-scrape` | `backend/api/testing.py` | ~30 |
| `GET /api/scrape/task-status/{task_id}` | `backend/main.py` | 74 |

**Implementation plan:**

1. Create `backend/core/admin.py` with an admin check dependency:
   ```python
   import os
   from fastapi import HTTPException, Depends
   from core.auth import get_current_clerk_id

   ADMIN_CLERK_IDS = set(os.getenv("ADMIN_CLERK_IDS", "").split(","))

   async def require_admin(clerk_user_id: str = Depends(get_current_clerk_id)):
       if clerk_user_id not in ADMIN_CLERK_IDS:
           raise HTTPException(status_code=403, detail="Forbidden")
       return clerk_user_id
   ```
2. Set `ADMIN_CLERK_IDS` as a comma-separated env var in Heroku and local `.env`.
3. Add `Depends(require_admin)` to every privileged endpoint listed above.
4. For `task-status`: add ownership verification — look up the task's `user_id` from Supabase and compare to the requesting user. Return 404 (not 403) if mismatch, to avoid enumeration.

### 1.5 Remove or gate diagnostic routes

**Unauthenticated routes to remove in production:**

| Route | File | Line | Action |
|---|---|---|---|
| `GET /api/test-no-auth` | `backend/main.py` | 47-50 | Delete entirely |
| `GET /api/feedback/test` | `backend/api/feedback.py` | ~24 | Delete or gate behind admin |
| `POST /api/clerk/webhook/test` | `backend/api/clerk_webhooks.py` | ~17 | Delete or gate behind admin |

**Implementation:** Either remove the route definitions outright, or wrap them in an environment check:
```python
if os.getenv("ENVIRONMENT") != "production":
    @router.get("/test")
    def test_endpoint(): ...
```

Recommendation: delete them. Tests belong in a test suite, not in production routes.

### 1.6 Sanitize error responses and logging

**Problem:** Auth failures expose JWKS URLs, JWT decoding details, and internal exception messages. Logs print webhook headers, feedback content, and partial credentials.

**Fixes by file:**

`backend/core/auth.py`:
- Catch all `jwt.exceptions.*` and `httpx.HTTPError` exceptions.
- Return a single generic 401: `{"detail": "Authentication failed"}`.
- Log the real error at `logger.warning` level without including the token value.
- Remove or redact any `f"Token: {token}"` or `f"JWKS: {jwks_url}"` log lines.

`backend/api/clerk_webhooks.py:30-33`:
- Stop logging raw request headers. Log only the event type and user ID.

`backend/api/feedback.py:87-103`:
- Stop logging the full feedback message body. Log only the feedback ID and timestamp.

`backend/api/feedback.py:30`:
- Remove the `print()` call that outputs the Discord webhook URL.

`frontend/src/components/error-boundaries/ErrorFallback.tsx`:
- Remove stack trace display. Show a user-friendly message with a "Try Again" button.
- Log the error to the console only in development (`process.env.NODE_ENV === 'development'`).

`frontend/src/lib/hooks/useLocalScrapeData.ts` (and similar):
- Remove `console.log` calls that output academic data (grades, course names).

### 1.7 Mask sensitive fields in API responses

**Problem:** `backend/api/settings.py:48-62` returns CAPTCHA keys, Discord webhook URLs, and other secrets to the browser.

**Fix:**
- Never return `captcha_secret_key` to the frontend. The secret key is only needed server-side.
- Mask `discord_webhook_url` before returning: show only the last 8 characters.
  ```python
  masked = "****" + url[-8:] if url else None
  ```
- Apply the same masking to any other credential-like field.

**SSRF protection for Discord webhook:**
- When a user saves a webhook URL, validate that it matches `https://discord.com/api/webhooks/*` or `https://discordapp.com/api/webhooks/*`.
- Reject any other URL pattern.
- Store the validated URL; do not allow arbitrary redirect-following when posting to it.

**File:** `backend/api/settings.py:48-90` and `backend/notifications/unified_notifier.py:67-76`

### 1.8 Harden JWT authentication

**File:** `backend/core/auth.py`

**Current issues and fixes:**

| Issue | Fix |
|---|---|
| JWKS cached indefinitely (no TTL) | Add a TTL (e.g., 1 hour). Store `_jwks_fetched_at` and refetch when expired. |
| Algorithm taken from untrusted JWT header | Hardcode `algorithms=["RS256"]` in `jwt.decode()`. |
| No audience validation | Add `audience=os.getenv("CLERK_JWT_AUDIENCE")` or your frontend origin. |
| No issuer validation | Add `issuer=f"https://{os.getenv('CLERK_ISSUER_DOMAIN')}"`. |
| Hardcoded development Clerk instance URL | Move the Clerk frontend API URL to an env var. |
| Verbose error messages | Already addressed in step 1.6. |

### 1.9 Add rate limiting

**Problem:** No rate limiting on any endpoint. Scrape endpoints are especially expensive.

**Implementation:**
1. Add `slowapi` to `requirements.txt`.
2. Create a limiter instance in `backend/core/rate_limit.py`.
3. Apply per-endpoint limits:
   - `/api/scrape/run-manual`: 5 requests per minute per user
   - `/api/feedback`: 10 requests per minute per user
   - `/api/settings`: 30 requests per minute per user
   - All other endpoints: 60 requests per minute per user
4. Return `429 Too Many Requests` with a `Retry-After` header.

### 1.10 Tighten CORS

**Problem:** No explicit CORS configuration visible — FastAPI defaults to no CORS middleware, but if added later without an allowlist, it could be overly permissive.

**Implementation:**
1. Add `CORSMiddleware` to `backend/main.py` with an explicit origin allowlist:
   ```python
   from fastapi.middleware.cors import CORSMiddleware

   ALLOWED_ORIGINS = os.getenv("CORS_ALLOWED_ORIGINS", "").split(",")

   app.add_middleware(
       CORSMiddleware,
       allow_origins=ALLOWED_ORIGINS,
       allow_credentials=True,
       allow_methods=["GET", "POST", "PUT", "DELETE", "PATCH"],
       allow_headers=["Authorization", "Content-Type"],
   )
   ```
2. Set `CORS_ALLOWED_ORIGINS` to the Vercel production URL and any preview URLs.

---

## Phase 2 — Backend Reliability & Correctness

Goal: eliminate runtime surprises, enforce data boundaries, and prepare for safe schema evolution.

### 2.1 Use Pydantic `BaseSettings` for configuration

**Problem:** Config is scattered across `os.getenv()` calls with inconsistent defaults and no validation.

**Implementation:**
1. Create `backend/core/config.py`:
   ```python
   from pydantic_settings import BaseSettings

   class Settings(BaseSettings):
       environment: str = "development"
       clerk_secret_key: str
       clerk_jwt_audience: str = ""
       celery_broker_url: str
       supabase_url: str
       supabase_key: str
       admin_clerk_ids: str = ""
       cors_allowed_origins: str = ""
       # ... all other env vars

       class Config:
           env_file = ".env"

   settings = Settings()
   ```
2. Replace all `os.getenv()` calls with `settings.<field>`.
3. The app will fail fast on startup if a required field is missing.

### 2.2 Singleton Supabase client

**Problem:** `get_supabase_client()` in `backend/db/supabase_client.py` may create a new client on every call.

**Fix:** Use a module-level singleton or `@lru_cache(maxsize=1)`.

### 2.3 Add pagination to history endpoints

**Problem:** `backend/api/history.py` returns unbounded result sets.

**Fix:** Add `limit` (default 50, max 200) and `offset` query parameters. Apply `.range(offset, offset + limit - 1)` to Supabase queries.

### 2.4 Standardize on UTC timestamps

**Problem:** `backend/celery_app.py` uses Cairo timezone for Beat, but timestamps stored in Supabase and returned to the frontend are in mixed formats.

**Fix:** Store all timestamps as UTC in the database. Convert to the user's timezone only in the frontend display layer. Update `celery_app.py` Beat schedule to use UTC with explicit timezone-aware cron expressions.

### 2.5 Fix memory conversion

**File:** `backend/celery_app.py:57`

**Problem:** Memory conversion uses `* 1000` instead of `* 1024`.

**Fix:** Replace `* 1000` with `* 1024` for byte-to-kilobyte or kilobyte-to-megabyte conversions (as applicable in context).

### 2.6 Database migration strategy

**Problem:** Schema changes are applied via manual SQL files (`backend/db/create_error_tracking_tables.sql`, `backend/db/quick_migration_fix.sql`, `backend/db/add_notification_personality.sql`). There is no versioning, ordering, or idempotency guarantee.

**Options:**

Option A (lightweight): Number the SQL files (`001_create_users.sql`, `002_error_tracking.sql`, etc.) and add a `schema_migrations` table that tracks which have been applied.

Option B (recommended for growth): Integrate Alembic with the existing SQLAlchemy models (if any) or write raw-SQL Alembic migrations.

Regardless of option chosen:
- Make every migration idempotent (`CREATE TABLE IF NOT EXISTS`, `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`).
- Remove duplicate/conflicting SQL files.
- Document the migration run order.

### 2.7 Pin Python dependencies

**Problem:** `backend/requirements.txt` likely has unpinned or loosely pinned dependencies.

**Fix:** Run `pip freeze > requirements.lock` in the production venv and commit the lockfile. Use `requirements.txt` for direct dependencies with `~=` pins and `requirements.lock` for reproducible installs.

### 2.8 Separate Heroku processes

**File:** `heroku.yml:11` (or `Procfile`)

**Problem:** The Telegram bot runs in the background of the web process with `&`, and Celery Beat is embedded in the worker process.

**Fix:**
```yaml
web: uvicorn backend.main:app --host 0.0.0.0 --port $PORT
worker: celery -A backend.celery_app worker --loglevel=info
beat: celery -A backend.celery_app beat --loglevel=info
telegram: python backend/telegram_bot.py
```

This requires additional Heroku dynos (cost consideration). If cost is a concern, at minimum separate Beat from the worker using `celery -A backend.celery_app worker --beat` only as a temporary measure, and keep Telegram as a separate process.

### 2.9 Add structured health and readiness endpoints

**Current:** `/api/health` returns `{"status": "ok"}` unconditionally.

**Improvement:** Add a `/api/readiness` endpoint that checks:
- Supabase connection
- Redis connection
- Clerk JWKS reachability

Return 503 if any dependency is down. Keep `/api/health` as a lightweight liveness probe.

---

## Phase 3 — Frontend Production Quality

Goal: enforce type safety, remove debug artifacts, and improve user experience.

### 3.1 Consolidate QueryClient provider

**Problem:** Multiple `QueryClientProvider` instances may exist across route layouts.

**Fix:** Create a single `QueryClientProvider` in `frontend/src/app/layout.tsx` (or a dedicated `Providers.tsx` wrapper). Remove all other instances.

### 3.2 Replace `any` types with shared interfaces

**Problem:** API responses and component props use `any` extensively.

**Fix:**
1. Create `frontend/src/types/api.ts` with interfaces for every API response shape.
2. Create `frontend/src/types/domain.ts` with domain models (User, Course, Grade, Assignment, etc.).
3. Update all `fetch`/`axios` calls to use generics: `fetch<DashboardResponse>(...)`.
4. Update component props to reference domain types.

### 3.3 Add runtime response validation

**Problem:** If the backend changes a response shape, the frontend silently breaks.

**Fix:** Use `zod` schemas to validate API responses at the fetch layer. Log validation errors in development; fail gracefully in production with a user-visible fallback.

### 3.4 Remove all `console.log` / `console.error` in production

**Fix options:**

Option A: Use a custom logger that no-ops in production:
```typescript
export const log = process.env.NODE_ENV === 'development' ? console.log : () => {};
```

Option B: Add an ESLint rule (`no-console`) and fix all violations.

Recommendation: Option B, enforced in CI.

### 3.5 Re-enable ESLint in builds

**File:** `frontend/next.config.mjs:3-7`

**Current:** `eslint: { ignoreDuringBuilds: true }`

**Steps:**
1. Run `npx next lint` and capture the full error list.
2. Fix all errors (or disable specific rules with justification).
3. Remove `ignoreDuringBuilds: true`.
4. Verify `npm run build` still succeeds.

### 3.6 Add Jest configuration

**Problem:** Test scripts exist in `package.json` but there is no Jest config, so `npm test` fails.

**Steps:**
1. Install: `npm install -D jest @testing-library/react @testing-library/jest-dom jest-environment-jsdom ts-jest`
2. Create `frontend/jest.config.ts` with `jsdom` environment and path aliases matching `tsconfig.json`.
3. Verify existing test files pass (`DashboardErrorBoundary.test.tsx`).
4. Add a `test` script to `package.json` that runs `jest --passWithNoTests`.

### 3.7 Add a `typecheck` script

Add to `frontend/package.json`:
```json
"typecheck": "tsc --noEmit"
```

Run it and fix any type errors. Include in CI.

### 3.8 Use `next/font` for Google Fonts

**Problem:** Google Fonts are loaded via a `<link>` tag in `layout.tsx`, which blocks rendering.

**Fix:** Use `next/font/google` for `Geist`, `Share Tech Mono`, and any other families. This enables automatic font optimization and self-hosting.

### 3.9 Dynamic imports for heavy components

**Problem:** Landing page components (Globe, BackgroundCanvas, Radar, SharkStream) are heavy and loaded eagerly.

**Fix:**
```typescript
const Globe = dynamic(() => import('@/components/landing/Globe'), { ssr: false });
```

Apply to all canvas/WebGL/animation-heavy components. This improves initial load time for the landing page.

### 3.10 Accessibility improvements

**Areas to address:**
- Add `aria-label` to icon-only buttons (navbar, settings toggles).
- Add `role="dialog"` and focus trapping to modals.
- Ensure all form inputs have associated `<label>` elements.
- Add `aria-live="polite"` to toast/notification regions.
- Ensure color contrast meets WCAG AA for all landing page text on dark backgrounds.
- Add keyboard navigation to the calendar grid and timeline components.

### 3.11 Form validation

**File:** `frontend/src/components/forms/SettingsForm.tsx`

**Problem:** Client-side validation may be missing for credential fields, webhook URLs, etc.

**Fix:** Use `zod` + `react-hook-form` for client-side validation matching server-side rules. Display inline error messages.

---

## Phase 4 — CI/CD & Deployment

Goal: automate quality gates and create a repeatable deployment process.

### 4.1 GitHub Actions workflow

Create `.github/workflows/ci.yml`:

```yaml
name: CI
on: [push, pull_request]

jobs:
  frontend:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: frontend
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
          cache-dependency-path: frontend/package-lock.json
      - run: npm ci
      - run: npm run lint
      - run: npm run typecheck
      - run: npm test -- --ci
      - run: npm run build

  backend:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: backend
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.11"
      - run: pip install -r requirements.txt
      - run: python -m compileall . -q
      - run: python -m pytest tests/ -v  # once tests exist

  secrets-scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: gitleaks/gitleaks-action@v2
        env:
          GITLEAKS_LICENSE: ${{ secrets.GITLEAKS_LICENSE }}
```

### 4.2 Secret scanning in CI

Add `gitleaks` (see above) or `trufflehog` to catch any future secret commits before they reach `origin`.

### 4.3 Staging environment

Create a staging environment on Heroku (or a second Vercel project) that mirrors production. Deploy to staging first, run smoke tests, then promote to production.

### 4.4 Deployment runbook

Document the exact deployment steps:

**Backend (Heroku):**
1. Ensure CI passes on the target commit.
2. `git push heroku local:main` (or use Heroku GitHub integration).
3. Verify `/api/health` returns 200.
4. Verify `/api/readiness` returns 200.
5. Check Heroku logs for startup errors.
6. Run a manual scrape to verify end-to-end flow.

**Frontend (Vercel):**
1. Push to `local` branch (Vercel auto-deploys).
2. Verify the deployment URL loads.
3. Verify sign-in flow.
4. Verify dashboard data loads.
5. Check Vercel function logs for errors.

### 4.5 Rollback procedure

**Backend:** `heroku rollback` (reverts to previous release).
**Frontend:** Vercel dashboard > Deployments > Promote previous deployment.

---

## Phase 5 — Verification & Certification

Goal: confirm the live deployment matches expectations and all security controls work.

### 5.1 Authentication test matrix

| Request | Expected |
|---|---|
| `GET /api/health` (no auth) | 200 |
| `GET /api/dashboard/data` (no auth) | 401 |
| `GET /api/dashboard/data` (valid token) | 200 |
| `GET /api/dashboard/data` (expired token) | 401 |
| `POST /api/force-queue-all-users` (valid non-admin token) | 403 |
| `POST /api/force-queue-all-users` (valid admin token) | 200 |
| `GET /api/scrape/task-status/{other-users-task}` (valid token) | 404 |
| `GET /api/test-no-auth` | 404 (deleted) |

### 5.2 Secret exposure verification

```bash
# Verify no secrets in git history
git log --all -p | grep -i "CLERK_SECRET_KEY" && echo "FAIL" || echo "PASS"
git log --all -p | grep -i "rediss://default:" && echo "FAIL" || echo "PASS"

# Verify settings API does not return secret key
curl -H "Authorization: Bearer $TOKEN" $API_URL/api/settings | jq '.captcha_secret_key' 
# Should be null or absent

# Verify error responses are generic
curl -H "Authorization: Bearer INVALID" $API_URL/api/dashboard/data
# Should return {"detail": "Authentication failed"} — no JWKS URLs, no stack traces
```

### 5.3 Integration smoke tests

After every deployment, verify:

1. Landing page loads at `/` with boot overlay animation.
2. Sign-in redirects to Clerk and returns to `/dashboard`.
3. Dashboard displays cached data (or empty state for new users).
4. Manual scrape initiates and completes (check task status polling).
5. Settings save and load correctly.
6. History page loads with pagination.
7. Notifications deliver to Telegram and Discord.
8. Calendar and timeline render without console errors.

### 5.4 Deployment SHA verification

After deploying, confirm the running code matches the intended commit:

**Heroku:**
```bash
heroku releases --app unishark | head -5
# Check the commit SHA matches
```

**Vercel:**
Check the Vercel dashboard deployment details for the Git commit SHA.

---

## Ongoing Maintenance

### Per Pull Request
- [ ] CI passes (lint, typecheck, test, build, secret scan)
- [ ] No new `any` types introduced
- [ ] No `console.log` added
- [ ] No secrets in diff

### Weekly
- [ ] Review Heroku logs for unexpected errors
- [ ] Check Redis memory usage (Upstash dashboard)
- [ ] Review Supabase query performance
- [ ] Check Clerk usage/billing

### Monthly
- [ ] Run `npm audit` and update vulnerable dependencies
- [ ] Run `pip-audit` and update vulnerable Python packages
- [ ] Review Clerk JWKS key rotation status
- [ ] Review and rotate any long-lived API keys

### Per Release
- [ ] Update version in package.json (if versioning is adopted)
- [ ] Tag the release commit
- [ ] Deploy to staging first
- [ ] Run full smoke test suite
- [ ] Promote to production
- [ ] Monitor logs for 30 minutes post-deploy

---

## Decisions Needed

These items require your input before implementation:

| # | Decision | Options | Recommendation |
|---|---|---|---|
| 1 | Delete prototype folder? | Delete / Ignore via .gitignore | Delete |
| 2 | Heroku process separation (cost) | Separate dynos ($7+/mo each) / Keep combined | Separate at minimum Telegram |
| 3 | Database migration tool | Numbered SQL files / Alembic | Numbered SQL for now, Alembic later |
| 4 | Staging environment | Create staging / Skip | Create staging |
| 5 | Admin user identification | Env var allowlist / Clerk metadata / DB flag | Env var allowlist (simplest) |
| 6 | Existing user encrypted data after SECRET_KEY rotation | Re-encrypt / Accept data loss on affected fields | Depends on what uses SECRET_KEY |
| 7 | docs tracking (*.md in .gitignore) | Add negation rule / Use different extension | Add negation rule |

---

## Master Checklist

### Phase 0 — Repository Hygiene
- [ ] Stage and commit all untracked landing components
- [ ] Update root `.gitignore` (add negation for `docs/*.md`, ignore `testing/`, `.claude/`, prototype)
- [ ] Create `backend/.dockerignore`
- [ ] Delete prototype folder (pending decision)
- [ ] Create clean commit(s) for all working tree changes

### Phase 1 — Security Containment
- [ ] `git rm --cached frontend/.env.production`
- [ ] Scrub `frontend/.env.production` from git history with `git filter-repo`
- [ ] Remove hardcoded Redis URL from `scripts/redis_reset.py`
- [ ] Sanitize `deploy_heroku.py` or delete it
- [ ] Rotate Clerk API keys (secret + publishable)
- [ ] Rotate Redis password in Upstash
- [ ] Rotate any other exposed credentials
- [ ] Create `backend/core/admin.py` with admin dependency
- [ ] Add `require_admin` to all privileged endpoints
- [ ] Add task ownership check to `/api/scrape/task-status/{task_id}`
- [ ] Delete `/api/test-no-auth` endpoint
- [ ] Delete or gate `/api/feedback/test` endpoint
- [ ] Delete or gate `/api/clerk/webhook/test` endpoint
- [ ] Sanitize all auth error responses (generic 401)
- [ ] Remove header logging from `clerk_webhooks.py`
- [ ] Remove feedback body logging from `feedback.py`
- [ ] Remove webhook URL print from `feedback.py:30`
- [ ] Remove stack trace display from `ErrorFallback.tsx`
- [ ] Remove academic data console.log from hooks
- [ ] Stop returning `captcha_secret_key` in settings API
- [ ] Mask `discord_webhook_url` in settings API response
- [ ] Validate webhook URLs against Discord domain allowlist
- [ ] Add JWKS cache TTL (1 hour)
- [ ] Hardcode `algorithms=["RS256"]` in JWT decode
- [ ] Add audience and issuer validation to JWT decode
- [ ] Move Clerk instance URL to env var
- [ ] Add `slowapi` rate limiting
- [ ] Add `CORSMiddleware` with explicit origin allowlist

### Phase 2 — Backend Reliability
- [ ] Create `backend/core/config.py` with Pydantic `BaseSettings`
- [ ] Replace all `os.getenv()` calls with settings object
- [ ] Singleton Supabase client
- [ ] Add pagination to history endpoints
- [ ] Standardize timestamps to UTC
- [ ] Fix memory conversion (`* 1024`) in `celery_app.py`
- [ ] Organize and version database migrations
- [ ] Pin Python dependencies (`requirements.lock`)
- [ ] Separate Heroku processes (pending decision)
- [ ] Add `/api/readiness` endpoint with dependency checks

### Phase 3 — Frontend Quality
- [ ] Consolidate `QueryClientProvider` to single instance
- [ ] Create `types/api.ts` and `types/domain.ts`
- [ ] Add `zod` runtime response validation
- [ ] Remove all `console.log` / `console.error` from production code
- [ ] Re-enable ESLint in `next.config.mjs` and fix all errors
- [ ] Add Jest configuration and verify existing tests
- [ ] Add `typecheck` script to `package.json`
- [ ] Migrate Google Fonts to `next/font`
- [ ] Add dynamic imports for heavy landing components
- [ ] Accessibility improvements (labels, focus, contrast, keyboard nav)
- [ ] Form validation with `zod` + `react-hook-form`

### Phase 4 — CI/CD
- [ ] Create `.github/workflows/ci.yml`
- [ ] Add secret scanning (`gitleaks`)
- [ ] Set up staging environment (pending decision)
- [ ] Document deployment runbook
- [ ] Document rollback procedure

### Phase 5 — Verification
- [ ] Run authentication test matrix against live deployment
- [ ] Verify no secrets in git history
- [ ] Verify settings API masks sensitive fields
- [ ] Verify error responses are generic
- [ ] Run full integration smoke test
- [ ] Confirm deployment SHAs match intended commits
