# Requirements

Source: the owner's brief (2026-12-15) and the Gemini-notebook prototype it replaces (kept privately).
Status: ✅ done in v0.1 · 🔜 planned (see [backlog](backlog.md)).

## Problem

The previous training aid was an LLM notebook: it "forgot" the plan, hallucinated numbers and lost state.
A deterministic app must own the plan, the log and the timer; the AI is used only as an offline advisor
through copy/paste.

## Platform

- ✅ Runs on Android with no app store, lightweight, works offline in a garage gym (PWA, installable).
- ✅ Public repository, safe to publish: no personal data, no secrets. Builds via GitHub Actions.
- ✅ Portfolio quality: tests, CI/CD, documented design and decisions.

## Functional

| # | Requirement | Status |
|---|---|---|
| F1 | Select a schedule (plan); plans contain workouts; only **full body** plan type for now | ✅ |
| F2 | Select exercises within a workout; edit/add/remove/reorder exercises; set pyramid template (L/M/H) | ✅ |
| F3 | Week phase: choose 3/4/5 sets per exercise for a session; add/remove sets during the session | ✅ |
| F4 | Worklog: weights and reps **prefilled automatically**, editable when the user did something different | ✅ |
| F5 | **Floating rest timer** started automatically when a set is ticked; ±15 s, presets, pause; alerts by sound/vibration/notification | ✅ |
| F6 | Track days like a calendar for **cardio** (type, minutes, note) with a weekly minutes goal; strength days visible too | ✅ |
| F7 | **Export the diary** in a form an AI can analyse (Markdown + instructions + response format) — copy/share/download | ✅ |
| F8 | **Import weights from the AI** (paste its JSON answer) → used to prefill the next session | ✅ |
| F9 | No AI integration (no API calls) for now | ✅ by design |
| F10 | History of sessions; backup/restore of all data (phone change) | ✅ |
| F11 | Polish and English UI | ✅ |
| F12 | Quick technique check: English exercise name with a link to YouTube search results | ✅ |

## Non-functional

- Data never leaves the device unless the user exports it.
- Session state survives screen lock, app switch, reload and browser kill (persist on every change + pagehide).
- Rest timer correct even when the phone sleeps (absolute end time, not a counter).
- Usable one-handed with sweaty hands: ≥ 44 px targets, big numbers, dark theme.
- Bundle small (< 40 kB gzip), no external fonts/CDNs, `npm audit` clean.
