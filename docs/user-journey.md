# User Journey Map & Core User Stories — Meal Nudge (POC)

## High-Level User Journey

| Stage | User Trigger / Context | App Experience (Mobile-First) | Emotional Goal | Data Captured (Local) |
|---|---|---|---|---|
| **1. Quick Setup** *(Day 1, < 60 sec)* | Opens Cloudflare URL on Android Chrome; installs to Home Screen | Preset rough eating windows (Breakfast / Lunch / Dinner) with drag/tap time ranges + single "Enable gentle nudges" permission button | Effortless — zero form fatigue | `windows[]` in local storage (+ push subscription if Web Push enabled) |
| **2. Gentle Nudge** *(Inside window)* | Eating window opens (or mid-window) while user is busy | Android PWA notification: *"Lunch window is open — did you grab something?"* (no alarmist wording; optional action buttons) | Calm, non-nagging awareness | Notification timestamp / snooze counter |
| **3. Fast Check-In** *(5–10 sec)* | User taps notification or opens app later | Single focused card for the current/recent window with 3 thumb-friendly choices: **Ate**, **Snooze**, **Skipped** | Zero pressure, instant clarity | Action selection |
| **4a. Log Meal ("Ate")** | User already ate or just finished | Text box auto-focused (*"What did you eat?"*, optional) + quick time chips (`Just now`, `30m ago`, `1h ago`) + Save | Frictionless capture (future mic button sits right beside input) | `status: "eaten"`, `note`, `eatenAt`, `loggedAt`, `windowId` |
| **4b. Defer ("Snooze")** | Busy right now, will eat soon | 1-tap `+30m` / `+1h` defer; card dims gently without red overdue badges | In control, zero guilt | `snoozeCount++` |
| **4c. Acknowledge ("Skipped")** | Intentionally skipping this meal today | 1-tap **Skipped** closes the window neutrally (optional short tag/note) | Accepted & honest tracking | `status: "skipped"`, `loggedAt`, `windowId` |
| **5. Retroactive Catch-Up** | User forgot to tap notification and opens app hours later | Recent open window still calmly accepts a quick retroactive log or skip without looking "failed" | Forgiving of messy days | Backfilled `eatenAt` vs `loggedAt` delta |
| **6. Review & Export** *(Later)* | End of week, wants to see actual eating patterns | Minimal daily timeline view + 1-tap JSON/CSV export to inspect trends and manually (later automatically) shift windows | Insightful, owns own data | Full structured log history |

## Core User Stories (Strict MVP)

1. **Setup Rough Windows:** *As a user with a fluctuating schedule, I want to define rough eating time windows (start–end) in under a minute so I don't have to manage daily recurring tasks.*
2. **Receive Low-Pressure Nudge:** *As a busy Android user, I want a self-contained PWA push notification during my eating window so I don't forget to eat or forget to log, without setting up third-party messaging apps.*
3. **Log What I Ate Fast:** *As a user opening the app from a reminder, I want to tap "Ate", type a quick note (or leave it blank), optionally pick "30m ago", and be done in under 10 seconds.*
4. **Snooze Without Guilt:** *As a user mid-task, I want to snooze a meal check-in cleanly so the app checks back later without piling up overdue task clutter.*
5. **Mark Skipped Explicitly:** *As a user who skips a meal, I want a 1-tap "Skipped" option so my log accurately distinguishes skipped meals from forgotten logs.*
6. **Capture Trend-Ready Local Data:** *As a user planning future schedule adaptation, I want my meal logs stored locally on my phone with window vs. actual timestamps and a 1-tap export so I can analyze trends without running a cloud database.*
