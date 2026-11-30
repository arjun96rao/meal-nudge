# Meal Nudge

A throwaway, mobile-first PWA proof-of-concept for **low-pressure eating window reminders** and **zero-friction meal logging** on Android — designed to validate the workflow before deciding whether to build a native Android (Kotlin) app.

## Core Idea
Unlike rigid task managers (Google Tasks, TickTick), Meal Nudge models eating as **flexible time windows** rather than strict alarms. When a window opens, you get a gentle check-in (*"Hey, did you eat?"*), log what you ate with minimal friction (text input for POC, voice/AI-ready later), snooze gently, or mark a meal skipped with zero guilt — building a clean local log ready for future schedule-adaptation trend analysis.

## Constraints (POC)
- **Target device:** Android mobile browser / installable PWA
- **Reminders:** Strictly self-contained Web Push (PWA) — no third-party messaging apps
- **Hosting:** Cloudflare (random `*.pages.dev` / `*.workers.dev` URL)
- **Meal data storage:** Strictly local-only on phone (`IndexedDB` / `localStorage` + JSON/CSV export) to keep setup friction near zero

## Docs
- [Minimal PRD](docs/prd.md)
- [User Journey Map & Stories](docs/user-journey.md)
- `docs/research/` — Dual-agent (Claude + Grok 4.7) stack & MVP-tier research and interactive comparison report
