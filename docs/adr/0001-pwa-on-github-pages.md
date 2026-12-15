# 0001. Ship as a PWA hosted on GitHub Pages

- Status: Accepted
- Date: 2026-12-15

## Context

The owner wants a lightweight app on Android to replace an LLM notebook, built and deployed via GitHub
Actions from a public repo, doubling as a portfolio piece. Needs: offline use in a garage gym, a rest timer
with sound/vibration, local storage, file export/import, frequent testing by the owner.

## Decision

Build an installable **Progressive Web App** (static HTML/JS/CSS + service worker), deployed to **GitHub
Pages** by GitHub Actions. Install on Android via Chrome → "Add to Home screen / Install app".

## Alternatives considered

- **Claude app Android Home-Screen widget** — great for glanceable info, but lives inside the Claude app,
  not in this repo/CI, and is not suited to a full logging UI with a floating timer and file import/export.
  Could later be a companion (e.g. "next workout" widget) — see backlog.
- **Native Android (Kotlin/Compose)** — best background timer/notifications, but heavy toolchain, APK
  signing/sideloading or Play Store, slower iteration for testing on the phone.
- **Capacitor / TWA wrapper** — keeps web code but adds Android build complexity; can be added later on top
  of this PWA if background alarms become essential (see ADR follow-ups).
- **React Native / Flutter** — overkill for one user and one device type.

## Consequences

+ Zero-cost hosting, every push to `main` is live on the phone within minutes (update bar in the app).
+ One codebase testable in desktop browsers and Playwright.
− Background limitations: if Chrome is killed while the screen is off, the rest-end alert may be late or
  missed (mitigated: absolute timer, notification option, wake lock during sessions).
− Data lives in browser storage → backup/export is the user's responsibility (Data tab).
