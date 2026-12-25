# 🦈 UniShark - Your Ultimate Academic Assistant

<div align="center">

![UniShark Logo](logo/_Image%2022.png)

[![Live App](https://img.shields.io/badge/Live-unishark.harfoush.dev-00E5FF.svg)](https://unishark.harfoush.dev)
[![Arabic Landing](https://img.shields.io/badge/العربية-unishark.harfoush.dev%2Far-00E5FF.svg)](https://unishark.harfoush.dev/ar)
[![License: Proprietary](https://img.shields.io/badge/License-Proprietary-red.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.11+-blue.svg)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-green.svg)](https://fastapi.tiangolo.com)
[![Next.js](https://img.shields.io/badge/Next.js-15-black.svg)](https://nextjs.org)
[![Vercel](https://img.shields.io/badge/Frontend-Vercel-black.svg)](https://vercel.com)
[![Heroku](https://img.shields.io/badge/Backend-Heroku-purple.svg)](https://heroku.com)

**🎓 Never miss a deadline again! UniShark monitors your university portal for assignments, quizzes, grades, absences, and course registration updates.**

[Open UniShark (EN)](https://unishark.harfoush.dev) · [النسخة العربية (AR)](https://unishark.harfoush.dev/ar)
</div>

---

## 🌟 What is UniShark?

UniShark is an academic monitoring platform built for Delta University's Learning Management System (DULMS) and adaptable to other university portals. It turns quiet portal updates into a unified dashboard, tactical calendar, absence risk tracker, gradebook feed, and multi-channel alerts across Discord, Telegram, and Email.

### 🎯 Key Features

<details open>
<summary>🌐 <strong>Bilingual Landing & Terminal Glow UI</strong></summary>

- **English & Arabic (RTL) Landing Pages**: Dedicated `/` and `/ar` routes with header language switching, self-hosted fonts (`Cairo` for Arabic), and `hreflang` SEO metadata
- **Horizontal Student Stories**: Swipeable, keyboard-accessible testimonials carousel supporting both LTR and RTL layouts
- **Fast Initial Render**: Server-rendered hero and student stories with on-demand third-party scripts and a shared React Query cache across app pages

</details>

<details>
<summary>🤖 <strong>Opt-In Automated Monitoring & Scraping</strong></summary>

- **Explicit Opt-In Automation**: Automatic scraping stays off until enabled in Settings, with a save-only option alongside manual hunts
- **Single-Flight Scraping**: Per-user Redis leases prevent duplicate overlapping scrapes from manual triggers and scheduled runs
- **Gradebook & Portal Parsing**: Tracks assignments, quizzes (including grade updates/corrections), absences, and available registration courses while safely ignoring empty hidden course panels
- **Smart Failure Protection**: Tracks consecutive errors and suspends failing accounts cleanly with clear recovery status

</details>

<details>
<summary>🔔 <strong>Multi-Platform Notifications</strong></summary>

- **Discord Webhooks**: Validated HTTPS Discord webhook delivery with redirect protection and mention suppression
- **Telegram Bot**: Private-chat commands (`/start`, `/absence`, `/assignments`, `/quizzes`, `/upcoming`, `/hunt`) plus instant push alerts
- **Email Alerts**: Authenticated transactional HTML emails via Brevo (`alerts@notify.unishark.harfoush.dev`)
- **Customizable Personalities & Reminders**: Selectable alert tone, configurable reminder windows, deduplicated delivery, and countdown deadlines anchored to `scraped_at`

</details>

<details>
<summary>📊 <strong>Comprehensive Dashboard & Analytics</strong></summary>

- **Unified Dashboard (`/dashboard`)**: Live hunt status tracking, upcoming targets, and recent activity feed
- **Tactical Calendar (`/calendar`)**: Weekly and split-view schedule displaying all deadlines and events
- **Absence Drill-Down (`/absence`)**: Per-course attendance breakdown and absence risk tracking
- **Scrape History (`/history`)**: Persistent hunt history with automatic local archive cleanup on sign-out
- **Settings (`/settings`)**: Encrypted credential management, masked secret round-trips, explicit secret clearing, and channel test sends

</details>

<details>
<summary>🛡️ <strong>Security-by-Construction</strong></summary>

- **Explicit Route Manifest**: Every FastAPI endpoint declares a `public`, `authenticated`, or `admin` tier verified at startup and in automated tests
- **Verified Authentication**: Clerk RS256 JWT verification against JWKS (`clerk.unishark.harfoush.dev`), Svix-verified Clerk webhooks with account-deletion enforcement, and allowlisted admin access
- **Encrypted Secrets & RLS**: Fernet encryption for stored DULMS passwords, CAPTCHA keys, and webhooks; restrictive Row-Level Security (RLS) across all Supabase tables and views
- **Defense in Depth**: Per-user Redis rate limiting, task ownership checks, non-root Docker runtime, and `/api/readiness` dependency checks (Supabase, Redis, Clerk JWKS)

</details>

---

## 🏗️ Architecture Overview

```mermaid
graph TB
    A[🌐 Next.js 15 Frontend on Vercel] --> B[🔐 Clerk Authentication]
    A -->|/api proxy| C[⚡ FastAPI Backend on Heroku]
    C --> D[🗄️ Supabase PostgreSQL + RLS]
    C --> E[🔴 Redis Cloud Queue & Locks]
    E --> F[⚙️ Celery Worker & Beat]
    F --> G[🕷️ Headless Chromium Scraper]
    G --> H[🎓 University Portal]
    F --> I[🔔 Unified Notifier]
    I --> J[💬 Discord Webhooks]
    I --> K[📱 Telegram Bot]
    I --> L[📧 Brevo Email]
    G --> M[🤖 CAPTCHA Solvers]
    M --> N[🔓 NopeCHA API]
    M --> O[🔓 FreeCaptchaBypass API]
```

### 🛠️ Tech Stack

#### Frontend (`frontend/`)
- **Next.js 15 (App Router)** & **React 19** - Server-rendered landing pages and client app workspace
- **TypeScript** & **Tailwind CSS** - Type-safe UI with Terminal Glow styling
- **Clerk (`@clerk/nextjs`)** - Authentication and Google OAuth sign-in
- **TanStack React Query** - Shared client caching and background polling
- **Jest & Testing Library** - Automated unit and integration test suite

#### Backend (`backend/`)
- **FastAPI** & **Uvicorn** - Tier-guarded REST API and readiness/health endpoints
- **Celery & Beat** - Distributed manual and scheduled scrape queues
- **Redis Cloud** - Broker, result backend, rate limiting, and single-flight leases
- **Supabase (PostgreSQL)** - Persistent storage with RLS migrations ([001_finalize_schema.sql](backend/db/migrations/001_finalize_schema.sql))
- **Selenium (Headless Chromium)** - Portal and gradebook scraping
- **python-telegram-bot** & **Brevo SDK** - Interactive Telegram bot and email notifications

#### Infrastructure & CI
- **Vercel** - Production frontend hosting (`unishark.harfoush.dev`)
- **Heroku Container Stack** - Non-root Dockerized `web` (FastAPI + Telegram bot) and `worker` (Celery + Beat) dynos
- **GitHub Actions** - Automated CI running backend `pytest` (110 tests) and frontend typecheck, ESLint, Jest (466 tests), and production build ([ci.yml](.github/workflows/ci.yml))

---

## 🧪 Testing & Verification

### Backend
```bash
python -m compileall -q backend scripts
pytest backend -v
```

### Frontend
```bash
cd frontend
npm run typecheck
npm run lint
npm test -- --watchAll=false
npm run build
```

---

## 🛡️ Privacy & Security

### Data Protection
- User portal passwords, CAPTCHA API keys, and Discord webhooks are encrypted at rest before storage
- Stored secrets are never echoed back to the browser; APIs return configured/masked flags only
- Local browser academic archives are purged automatically on sign-out
- Restrictive Supabase RLS denies anonymous access across all tables and views

### University Portal Safety
- Explicit opt-in scheduling with configurable intervals
- Single-flight per-user locks prevent concurrent duplicate logins
- Graceful error tracking and automatic suspension after consecutive failures

---

## 📄 License

**Proprietary License - All Rights Reserved**

This software is proprietary and confidential. Unauthorized copying, distribution, or modification is strictly prohibited.

### Educational Use Only
This project is intended for educational purposes only. Users are responsible for complying with their university's terms of service and applicable laws.

For inquiries or concerns, open the [UniShark dashboard](https://unishark.harfoush.dev/dashboard), select the bug icon and choose “General Question”.

---

## 📈 Roadmap

### Upcoming Features
- 🔄 **Multi-University Support**: Expand beyond DULMS to additional university portals
- 🤖 **AI Study Assistant**: Smart recommendations and study planning
- 🔗 **External Calendar Sync**: Export deadlines to Google Calendar and Outlook
- 👥 **Study Groups**: Collaborative tracking features for students

### Version History
- **v2.1.0** (Current) - Migrated to `unishark.harfoush.dev`, added Arabic `/ar` landing page and horizontal testimonials, security hardening (route manifest, Clerk JWKS, RLS, encrypted secrets, single-flight scraping), save-only opt-in automation, anchored deadline reminders, and full backend/frontend CI test suites
- **v2.0.0** - Multi-platform notifications (Discord, Telegram, Email), gradebook scraping, absence tracking, and enhanced dashboard UI
- **v1.5.0** - CAPTCHA bypass integration
- **v1.0.0** - Initial release with basic scraping and notifications

---

<div align="center">

**Made with ❤️ for students, by students**

🦈 **UniShark** - Swimming through academia, one deadline at a time!

[⭐ Star this repo](https://github.com/a1harfoush/UniShark)
</div>
