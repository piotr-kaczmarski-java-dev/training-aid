---
name: ship-feature
description: End-to-end checklist for implementing a feature or user-visible change in Training Aid — domain logic with tests, store action, UI, i18n, docs, verification. Use when the user asks for a new feature or a behaviour change.
---

# Ship a feature

1. **Understand.** Re-read the relevant part of `docs/requirements.md` and `docs/design.md`. If the request
   has several sensible product answers, ask the user (one short question); if only one, proceed.
2. **Domain first.** Put logic in `src/domain/*.ts` as pure functions; add/extend `*.test.ts` next to it.
   Persisted shape change → schema bump + migration + test (see AGENTS.md rule 4).
3. **Store.** Add an action in `src/store/actions.ts` that calls `update(draft => …)`.
4. **UI.** Thin component in `src/ui/`. Strings via `t()` with keys in both `en.ts` and `pl.ts`.
   Tap targets ≥ 44 px, test at phone width.
5. **E2E.** If it's a core flow (logging, timer, export/import, backup), extend `e2e/app.spec.ts`.
6. **Verify.** Run the `verify` skill.
7. **Docs.** Update `docs/backlog.md`; README feature list if user-visible; `docs/data-formats.md` if the
   AI/backup format changed; ADR for significant decisions; `docs/lessons-learned.md` for surprises.
8. **Hand-off.** Summarise the change and tell the user exactly what to try on the phone.
