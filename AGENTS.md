# AGENTS.md — working on Training Aid

Canonical instructions for AI coding agents (Claude Code reads this via `CLAUDE.md`). Keep it short and true.

## What this is

Offline-first **PWA** training log for Android (installed from GitHub Pages). Full-body plans (A/B/C),
workout logging with prefilled weights, floating rest timer, cardio calendar, Markdown export for an
external AI and JSON import of its suggestions. **No backend, no AI API calls** — data lives in the
browser's localStorage on the phone. Public repo, portfolio piece.

## Commands

| Task | Command |
|---|---|
| Dev server (also on LAN for phone testing) | `npm run dev` |
| Typecheck | `npm run typecheck` |
| Unit tests (domain + store) | `npm test` |
| Everything before a commit | `npm run check` (typecheck + unit + build) |
| E2E (Playwright, prod build, Pixel 7 viewport) | `PW_CHANNEL=msedge npm run e2e` locally; CI downloads Chromium |
| README screenshots → `docs/screenshots/` | `PW_CHANNEL=msedge npm run screenshots` |
| Regenerate icons | `npm run icons` |

On this Windows machine use Git Bash syntax for env vars (`PW_CHANNEL=msedge npm run e2e`).

## Architecture map

```
src/domain/   pure TS, no DOM: types, seed plan, session/prefill logic, cardio, AI exchange  ← unit-tested
src/store/    signals store (one AppData object), actions, rest timer, migrations/backup
src/ui/       Preact screens: Workout(+SessionView), Calendar, History, Plan, Data, RestTimer
src/i18n/     en.ts (source of keys) + pl.ts (typed: must have every key)
src/platform/ browser APIs: audio, vibration, notifications, wake lock, clipboard/share/download
src/sw/sw.js  service worker template → dist/sw.js via plugin in vite.config.ts
e2e/          Playwright smoke tests + screenshot generator
docs/         design.md, requirements.md, data-formats.md, adr/, lessons-learned.md, backlog.md
```

Details: [docs/design.md](docs/design.md). Decisions: [docs/adr/](docs/adr/).

## Rules

1. **Privacy (public repo).** Never commit personal data: training logs, body weight, backups, AI chats,
   names/emails. Those live in `private/` (gitignored). Sample data in code must be generic.
2. **Domain logic goes in `src/domain/`** as pure functions with unit tests. UI stays thin.
3. **State changes only via `update(draft => …)`** in `src/store/store.ts` (or an action in `actions.ts`).
4. **Persisted shape change ⇒** bump `SCHEMA_VERSION` in `seed.ts`, add a step in `store/migrations.ts`
   + a test. Users' data must survive every update. Never drop unknown fields silently.
5. **AI exchange format** (`domain/exchange.ts`) is a public contract: keep `docs/data-formats.md` in sync,
   stay backward compatible, keep the parser lenient.
6. **Every UI string** goes through `t()`; add the key to `en.ts` and `pl.ts`.
7. **Mobile first:** tap targets ≥ 44 px, works one-handed, works offline, no external fonts/CDNs.
8. **No new runtime dependencies** without an ADR. Prefer platform APIs. Keep `npm audit` clean.
9. Before saying "done": `npm run check` passes; for UI changes also run e2e and look at screenshots.

## Docs upkeep (part of every change)

- Significant/irreversible decision → new ADR (`docs/adr/NNNN-title.md`, copy `0000-template.md`).
- Learned something non-obvious (a bug's root cause, a platform quirk, a process mistake) → append to
  [docs/lessons-learned.md](docs/lessons-learned.md).
- Feature done/added/descoped → update [docs/backlog.md](docs/backlog.md) and, if user-visible, README.

## Git

- `main` deploys to GitHub Pages via `.github/workflows/ci.yml` (only if all checks pass).
- Conventional-ish commit messages (`feat:`, `fix:`, `docs:`, `chore:`, `test:`).
