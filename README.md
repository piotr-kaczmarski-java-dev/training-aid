# Training Aid

**Offline-first workout log for Android, built as an installable PWA.** It covers full-body strength sessions with prefilled weights, a floating rest timer, a cardio calendar, and an AI round trip with no API: you export your diary, ask any AI, and paste its suggestions back in.

[![CI / Deploy](https://github.com/piotr-kaczmarski-java-dev/training-aid/actions/workflows/ci.yml/badge.svg)](https://github.com/piotr-kaczmarski-java-dev/training-aid/actions/workflows/ci.yml)

**▶ Live app:** https://piotr-kaczmarski-java-dev.github.io/training-aid/ (open it on Android in Chrome, then use ⋮ → *Install app*)

| Pick workout | Log sets | Rest timer | Cardio calendar | AI export / import |
|---|---|---|---|---|
| ![](docs/screenshots/1-pick-workout.png) | ![](docs/screenshots/2-session.png) | ![](docs/screenshots/3-rest-timer.png) | ![](docs/screenshots/4-calendar.png) | ![](docs/screenshots/7-data.png) |

## Why

This app replaces an LLM notebook that kept forgetting the plan and inventing numbers. Here the app is the source of truth. An AI only reads an export and answers in a strict JSON format, which the app checks before importing ([ADR-0005](docs/adr/0005-ai-exchange-copy-paste.md)).

## Features

- **Plans**: full-body A/B/C workouts. You can edit exercises, rest times, the load mode (+kg on the bar, total weight, or bodyweight), timed sets, per-side sets, and the Light/Moderate/Hard set pyramid.
- **Workout log**: each set's weight and reps are prefilled, in this order of preference: the imported AI target, then the same set from last time, then the template default. You can still edit everything. A changed weight carries over to the following sets of the same tier. The app suggests the next workout in the rotation, and you pick 3, 4 or 5 sets for the week phase.
- **Technique link**: each exercise shows its English name and opens YouTube search results for proper form. Common Polish names are translated automatically, and you can set your own.
- **Floating rest timer**: starts when you tick a set. It can be dragged out of the way and has ±15 s and preset buttons. When the rest ends it plays a sound, vibrates, and can show a notification. It keeps the right time through screen lock and reloads.
- **Cardio calendar**: a month view showing strength sessions and cardio minutes, with a weekly goal progress bar (default 150 min).
- **AI round trip**: export a Markdown diary (copy, share or download) that includes instructions and the answer schema. Paste the AI's reply back in, check the preview, and import it.
- **Backup and restore** of all data as JSON, for moving to a new phone.
- **Offline PWA**: no account, no tracking, and no background network requests after install apart from app updates. YouTube opens only when you tap a technique link. The UI is in Polish and English.

## Tech

Preact + Signals, TypeScript (strict), and Vite. The service worker is hand-written ([ADR-0003](docs/adr/0003-own-service-worker.md)). Tests run on Vitest (unit) and Playwright (e2e on a Pixel 7 profile). GitHub Actions builds, tests and deploys to GitHub Pages. The app needs 3 runtime dependencies, ships about 28 kB of gzipped JS, and `npm audit` is clean.

```bash
npm ci
npm run dev        # http://localhost:5173 (and LAN URL for the phone)
npm run check      # typecheck + unit tests + build
PW_CHANNEL=msedge npm run e2e   # e2e with an installed browser (omit PW_CHANNEL to use Playwright's Chromium)
```

## Docs

- [Requirements](docs/requirements.md) · [Software design](docs/design.md) · [Data formats](docs/data-formats.md)
- [Architecture decisions](docs/adr/README.md) · [Lessons learned](docs/lessons-learned.md) · [Backlog](docs/backlog.md)
- [Install & test on Android](docs/android-install.md)
- [AGENTS.md](AGENTS.md) / [CLAUDE.md](CLAUDE.md): instructions for AI coding agents working on this repo

## Privacy

All data stays in your browser's storage on your device. The repository contains only a generic sample plan ([ADR-0006](docs/adr/0006-privacy-public-repo.md)).

## License

[MIT](LICENSE)
