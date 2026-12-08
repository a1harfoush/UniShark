# UniShark Landing Page Integration Plan

## Scope

This plan merges the newer landing page from `unishark-academic-monitoring-dashboard (2)/src` into the production Next.js frontend and applies the agreed quick fixes.

### Decisions

- Integration: port the React source into the existing Next.js app.
- Boot intro: play on the first browser visit only, using `localStorage`.
- Quick fixes: mount error tracking, remove the duplicate scheduler route, share the backend auth dependency, stop logging authorization secrets, and remove confirmed dead code.
- No git commit is included in this work unless explicitly requested.
- Existing unrelated worktree changes must be preserved.

## Current Findings

### Backend issues addressed by this plan

- `backend/api/error_tracking.py` defines `/api/errors/*`, but its router was not mounted.
- `POST /api/test-scheduler` was registered by both `testing.py` and `scheduler.py`.
- `testing.py` duplicated JWT verification and hardcoded the production Clerk issuer, which conflicts with development auth configuration.
- `backend/main.py` logged all request headers and the first 50 characters of bearer tokens.
- `backend/main.py` imported `User` without using it.

### Frontend and integration issues addressed by this plan

- The new landing source uses Tailwind v4 tokens while the main app uses Tailwind v3.4.
- Bare landing color names such as `cyan`, `green`, `red`, and `orange` would collide with Tailwind's existing color scales used by dashboard components.
- The prototype expects `font-mono` to mean Share Tech Mono, while the existing application uses that utility broadly for its current monospace stack.
- The global app scanline overlay would be rendered together with the landing page scanline texture.
- The new CTAs point to dead anchors: `#mission-control` and `#terms`.
- The prototype uses `motion/react` and `@chenglou/pretext`, which are not currently frontend dependencies.
- The boot component uses `sessionStorage`; the agreed behavior is browser-level first visit, so it must use `localStorage`.

## Implementation Checklist

### Phase 0: Documentation and baseline

- [x] Create this implementation plan and progress checklist.
- [x] Inspect the final diff before verification and confirm unrelated worktree changes remain intact.

### Phase 1: Backend quick fixes

- [x] Import `error_tracking` in `backend/main.py`.
- [x] Mount `error_tracking.router` without an additional prefix because the router already declares `/api/errors`.
- [x] Remove the duplicate `POST /test-scheduler` handler from `backend/api/testing.py`.
- [x] Keep the richer scheduler implementation in `backend/api/scheduler.py`.
- [x] Remove the local JWT/JWKS implementation from `backend/api/testing.py`.
- [x] Import `get_current_clerk_id` from `backend/core/auth.py` in `testing.py`.
- [x] Remove imports made unused by the auth cleanup.
- [x] Keep request method/path logging but remove full headers and authorization values from `backend/main.py`.
- [x] Remove the unused `User` import from `backend/main.py`.

### Phase 2: Frontend dependencies and font loading

- [x] Add `motion` to `frontend/package.json` and lockfile.
- [x] Add `@chenglou/pretext` to `frontend/package.json` and lockfile.
- [x] Add Geist and Share Tech Mono to the existing font loading strategy.
- [x] Preserve the existing Clerk, dashboard, and app-shell font configuration outside the landing page.

### Phase 3: Landing design tokens and styles

- [x] Add a `landing` namespace to `frontend/tailwind.config.ts` for the prototype palette.
- [x] Add `px` and `tech` font families for VT323 and Share Tech Mono.
- [x] Do not override Tailwind's flat `cyan`, `green`, `red`, `yellow`, or `orange` scales.
- [x] Port the prototype landing CSS into `frontend/src/app/globals.css`.
- [x] Scope landing-specific selectors under `.landing-root` where they affect page-level behavior.
- [x] Port grid, panel, buttons, corner brackets, reveals, ticker, radar/sonar, shark stream, boot overlay, dispatch packet, tab, reduced-motion, responsive, and scanline-reveal styles.
- [x] Avoid importing the prototype's unused shadcn OKLCH scaffolding or Tailwind v4-only CSS directives.
- [x] Add a route-aware scanline overlay component so the existing app overlay is disabled on `/` and retained elsewhere.

### Phase 4: Port and wire the landing components

- [x] Port the latest source components: `BootOverlay`, `BackgroundCanvas`, `Ticker`, `Hero`, `Radar`, `SystemStatus`, `Features`, `SharkStream`, `HowItWorks`, `Globe`, `Alerts`, and `Footer`.
- [x] Port `ui/webgl-shader`, `ui/display-cards`, and `ui/plug-connected-icon`.
- [x] Port `useReveal` and `useScanClock` into the existing frontend hooks area.
- [x] Reuse the existing `frontend/src/lib/utils.ts` `cn` helper.
- [x] Add client boundaries to interactive landing components.
- [x] Rename landing color utilities to the `landing-*` namespace.
- [x] Rename landing-only `font-mono` uses to `font-tech`.
- [x] Replace prototype-only `animate-in`, `fade-in-0`, `bg-background`, and `outline-border` utilities with supported equivalents.
- [x] Change `Hero` dashboard CTA to `/dashboard`.
- [x] Change the footer dashboard CTA to `/dashboard`.
- [x] Change the footer terms CTA to `/terms`.
- [x] Keep the valid `#hero`, `#how`, and GitHub links.
- [x] Add the first-visit localStorage boot behavior and prevent a returning-user overlay flash during hydration.
- [x] Replace `frontend/src/app/page.tsx` with the new landing experience while preserving Next.js routing.
- [x] Remove the old landing implementation after the new page is wired.

### Phase 5: Dead-code cleanup and adjacent broken call

- [x] Remove unused old landing components: `ActivityLog`, `StatsPanel`, `GlobeVisual`, and `DisclaimerCard`.
- [x] Remove confirmed unused debug/demo components and the public `/test-auth` page.
- [x] Remove unused monitoring example files only where imports/tests confirm they are orphaned.
- [x] Remove the deprecated backend scraper notifications module only after confirming no imports.
- [x] Remove the stale root-level `scrape_gradebook.py` duplicate only after confirming no scripts invoke it.
- [x] Remove the dead `data-recovery-engine.ts:refreshFromServer` strategy and its unauthenticated endpoint call.
- [x] Keep the untracked prototype source folder as a user-owned reference; it was not destructively deleted.
- [ ] Remove the prototype folder after verification only if the user explicitly wants the reference project deleted.

### Phase 6: Verification

- [x] Run the frontend production build.
- [x] Run targeted frontend lint/type checks for the new landing files; the production build also checks TypeScript.
- [x] Verify the live Next.js server returns 200 for `/` and `/terms`.
- [x] Implement the boot intro so it stores `unishark.bootSeen` in localStorage and skips on later visits.
- [x] Implement reduced-motion behavior that skips the boot intro and disables landing animation durations.
- [x] Verify the landing source includes the radar, particle canvas, globe, WebGL shader, ticker, scroll reveals, alert tabs, glossary, and footer interactions.
- [x] Verify the Next.js build still generates `/dashboard`, `/history`, `/settings`, `/absence`, `/calendar`, `/terms`, `/sign-in`, and `/sign-up`.
- [ ] Manually inspect responsive layouts at approximately 375px, 768px, and 1280px widths.
- [x] Run backend import/startup and syntax checks.
- [x] Verify `/api/health` returns 200.
- [x] Verify `/api/errors/history` is protected and returns 401 without a token rather than 404.
- [x] Verify `/api/test-scheduler` has one registration and returns 401 without a token.
- [x] Verify request logs do not include authorization header values.
- [ ] Review `git diff` and `git status` for unintended changes.

## Token Mapping

The prototype's flat classes map to namespaced Tailwind classes in the main app:

| Prototype token | Next.js token |
| --- | --- |
| `bg` | `landing-bg` |
| `bg-deep` | `landing-bg-deep` |
| `cyan` | `landing-cyan` |
| `cyan-hard` | `landing-cyan-hard` |
| `green` | `landing-green` |
| `yellow` | `landing-yellow` |
| `red` | `landing-red` |
| `orange` | `landing-orange` |
| `muted` | `landing-muted` |
| `bright` | `landing-bright` |
| `soft` | `landing-soft` |
| `font-px` | `font-px` |
| `font-mono` | `font-tech` in landing files only |

The namespace is required because existing application code uses Tailwind scale utilities such as `text-green-400`, `text-red-500`, and `text-blue-600`.

## Deferred Backlog

These findings were intentionally excluded from the approved quick-fix scope and should remain follow-up work:

- Configure the existing Jest tests with Next.js transforms and the `@/` alias.
- Document `NEXT_PUBLIC_API_BASE_URL`, worker settings, and frontend environment requirements.
- Consolidate the five page-level `QueryClient` instances.
- Align the existing dashboard design tokens with `VISUAL_DESIGN_REFERENCE.md`.
- Fix the stale nested `last_scrape.scraped_data` fallback.
- Replace the hardcoded development Clerk tenant with environment-derived configuration.
- Remove or wire the unread `hunt=started` query parameter.

## Verification Notes

### Passed

- `python -m compileall -q backend`
- `.venv/Scripts/python.exe` import check: `/api/health` present, `/api/errors/history` present, and `/api/test-scheduler` registered once.
- FastAPI `TestClient`: `/api/health` returned 200; protected error and scheduler endpoints returned 401 without tokens.
- `npm run build`: passed; Next.js generated 11 routes including the landing and authenticated app routes.
- Targeted ESLint for `src/components/landing`, `src/hooks/useReveal.ts`, `src/hooks/useScanClock.ts`, `src/components/ScanlineOverlay.tsx`, and `src/app/page.tsx`: passed.
- Live `next start` smoke check: `/` and `/terms` returned 200.

### Known verification gap

- Full `npm run lint` still fails across the pre-existing application and test suite with many `any`, unused-variable, JSX text, hook-order, and test configuration issues. The new landing files no longer add targeted lint errors, but the repository-wide lint baseline remains unresolved.
- Manual browser visual checks at 375px, 768px, and 1280px were not available in this environment; the source includes the prototype responsive and reduced-motion rules.
- The untracked prototype folder remains intentionally available as the source reference.
- The worktree still contains unrelated pre-existing changes and untracked files; they were preserved and not folded into this implementation.
- `git diff --check` is clean for implementation files; it still reports one trailing-space line in the unrelated pre-existing `frontend/src/components/ui/TestimonialButton.tsx` change.
