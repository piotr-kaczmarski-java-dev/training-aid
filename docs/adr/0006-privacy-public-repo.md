# 0006. Public repo hygiene: no personal data, generic sample plan

- Status: Accepted
- Date: 2026-12-15

## Context

The repo is public (portfolio). The owner's original material contains health data (body weight, training
history) and personal plan details.

## Decision

- The app ships a **generic English sample plan**; personal plans/history enter only via backup restore on
  the device.
- Personal files live in `private/` (gitignored), together with backup/diary export filename patterns.
- No analytics, no third-party requests (no CDN fonts/scripts) → nothing leaves the device.
- No secrets exist; CI uses only the default `GITHUB_TOKEN` with minimal permissions.

## Consequences

+ Safe to publish; GDPR-trivial (no data processing outside the device).
− Owner must restore their own plan once per device (provided as a backup file in `private/`).
