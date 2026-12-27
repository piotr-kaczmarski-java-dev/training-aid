# Backlog

Rough priority order. Move items to "Done" with the version when shipped.

## Next

- [ ] Edit a finished session in History (fix a typo in weight/reps after the fact).
- [ ] Backup reminder (e.g. banner if last backup > 14 days and ≥ 3 new sessions).
- [ ] Per-exercise progress chart (top hard-set weight × reps over time) in History.
- [ ] "Copy last session" quick action / "same as last time" button per exercise.
- [ ] Plate calculator for `added` load (which plates per side).
- [ ] Session timer goal (50–55 min) with a gentle indicator.

## Later

- [ ] Other plan kinds (upper/lower, PPL) — `Plan.kind` already exists.
- [ ] Direct AI integration (optional API key, same `training-aid/targets` format) — needs an ADR.
- [ ] Companion Claude Android Home-Screen widget ("next workout", weekly cardio minutes).
- [ ] Capacitor/TWA wrapper if background rest alarms prove unreliable on the phone.
- [ ] Import cardio from a CSV (Health Connect export).
- [ ] Lint/format tooling (Biome) in CI.

## Done

- [x] Technique link: English exercise name + YouTube search in the session and the exercise editor (schema v2:
  optional `nameEn`, otherwise derived from common Polish names).
- [x] v0.1 — plans (full body) with exercise editor, session logging with prefill (AI target → history →
  template), floating draggable rest timer, cardio calendar with weekly goal, history, AI export (Markdown) /
  import (JSON), backup/restore, PL/EN, offline PWA, CI + Pages deploy, unit + e2e tests.
