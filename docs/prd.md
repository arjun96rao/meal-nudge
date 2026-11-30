# Minimal PRD — Meal Nudge (POC)

## 1. Problem Statement
Existing task/reminder apps (Google Tasks, TickTick) fail for tracking irregular daily meals because:
1. **High setup friction:** Repeating tasks are tedious to configure and maintain when daily schedules shift.
2. **Rigid, high-pressure timing:** Fixed exact alarms punish fluctuating schedules instead of supporting flexible **eating windows** that can be snoozed, revisited, or logged retroactively.
3. **Wrong interaction model:** Generic checklist UIs feel nagging and make it awkward to record *skipped* meals or quickly note *what* was actually eaten.

## 2. Value Proposition
A calm, mobile-native-feeling web app on Android that gently checks in during rough eating windows, captures whether and what you ate (or skipped) in seconds, and stores clean timestamped logs locally so future trend analysis can adapt suggested eating windows to your real life.

## 3. Target User & Lifecycle
- **User:** Single user (self-use POC) on **Android** with a day-to-day fluctuating schedule.
- **Lifecycle:** Throwaway POC web app hosted on **Cloudflare** (random URL is fine) to validate interaction design and habit fit before potentially building a native Android (Kotlin) version.

## 4. Hard POC Constraints
| Constraint | Requirement |
|---|---|
| **Mobile UX** | Mobile-first, feels native in thumb reach on Android Chrome / installed PWA |
| **Reminders** | Strictly self-contained **Web Push (PWA)** on Android — no Telegram/ntfy/SMS/email dependencies |
| **Hosting** | **Cloudflare** (`Pages` / `Workers` free tier, random URL) with minimal account/infra setup |
| **Meal Persistence** | **Strictly local-only on phone** (`IndexedDB` or `localStorage` + JSON/CSV export). *(Note: If Web Push scheduling requires a minimal Cloudflare Worker Cron / Durable Object alarm, it should only hold the push subscription + window timing — meal logs stay strictly local on-device.)* |
| **Input (Now vs. Later)** | **Now:** Fast text input box + 1-tap actions. **Later (design-ready, not built in POC):** AI-native voice input & meal parsing. |
| **Trend Readiness** | Every log event must capture structured timestamps (scheduled window start/end, reminder sent/opened time if available, actual logged time, status: `eaten` / `skipped` / `snoozed`, free-text note) for future trend analysis. |

## 5. Core MVP Capabilities (In Scope)
1. **Rough Eating Window Schedule:** Configure 2–4 flexible daily windows (e.g., *Breakfast 8:30–10:30*, *Lunch 12:30–14:30*, *Dinner 18:30–20:30*) in seconds — editable anytime.
2. **Gentle Nudge & Landing View:** Tapping a push notification (*"Hey, did you eat?"*) or opening the app shows **one focused, low-pressure card** for the active/most recent window — not an overwhelming task list.
3. **Three 1-Tap Outcomes:**
   - **Ate** → focuses a lightweight text box ("What did you eat?" — optional/skippable) + optional quick timestamp adjust ("Just now" / "30m ago" / custom) → Save.
   - **Snooze / Later** → quiet defer (e.g., +30m / +60m / later in window) without guilt or red overdue badges.
   - **Skipped** → 1-tap neutral acknowledgment (optional quick reason/note) so the window closes cleanly and trend data distinguishes *skipped* from *forgot to log*.
4. **Simple History & Local Export:** Clean daily timeline of logged/skipped meals + 1-tap JSON/CSV export from local storage.

## 6. Explicit Anti-Goals (Out of Scope for POC)
- No user accounts, login, OAuth, or multi-device cloud sync.
- No calorie counting, macro tracking, nutrition databases, or diet-shaming streaks/red overdue counters.
- No generic to-do list, subtasks, folders, or Kanban/calendar clutter.
- No real AI/LLM/voice transcription integration in v0 (only keep UI & schema cleanly extensible for a future mic button).
- No native Android/Kotlin wrapper yet.

## 7. Data Model (Local-Only, Trend-Ready)
```json
{
  "windows": [
    { "id": "lunch", "label": "Lunch", "startTime": "12:30", "endTime": "14:30", "enabled": true }
  ],
  "logs": [
    {
      "id": "uuid",
      "date": "2026-11-30",
      "windowId": "lunch",
      "windowStart": "12:30",
      "windowEnd": "14:30",
      "status": "eaten | skipped",
      "loggedAt": "2026-11-30T13:42:00-08:00",
      "eatenAt": "2026-11-30T13:15:00-08:00",
      "snoozeCount": 1,
      "note": "chicken burrito bowl",
      "inputMethod": "text"
    }
  ]
}
```
