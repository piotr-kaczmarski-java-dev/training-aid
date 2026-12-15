---
name: verify
description: Full local verification of Training Aid before calling work done — typecheck, unit tests, build, Playwright e2e, and a visual check of regenerated screenshots. Use after any code change, before committing, or when asked to "check", "test" or "verify" the app.
---

# Verify

Run from the repo root in Git Bash. Stop at the first failure, fix the root cause, re-run.

1. `npm run check` — typecheck, unit tests, production build.
2. `PW_CHANNEL=msedge npm run e2e` — Playwright against the prod build (uses installed Edge; CI uses Chromium).
   - Flaky only under parallel runs? Suspect timing/reload issues in the app first (see lessons-learned:
     the service-worker reload bug was found this way), not the test.
3. If UI changed: `PW_CHANNEL=msedge npm run screenshots`, then **Read** the changed PNGs in
   `docs/screenshots/` and look for overlap, clipping, unreadable contrast, broken layout at 412 px width.
   Commit refreshed screenshots only if the change is user-visible.
4. `npm audit` should report 0 vulnerabilities.
5. `git status` — make sure nothing from `private/` or any personal data is staged.

Report: what ran, pass/fail counts, anything skipped and why, and what the user should test on the phone.
