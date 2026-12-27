# Software design

## Overview

```
┌──────────────── Android phone (Chrome, installed PWA) ────────────────┐
│  UI (Preact components, src/ui)                                        │
│     │ reads signals            │ calls                                 │
│     ▼                          ▼                                       │
│  Store (src/store)  ── data: Signal<AppData> ── update(draft=>…) ──┐   │
│     │ uses pure functions                         debounced save   │   │
│     ▼                                                              ▼   │
│  Domain (src/domain, pure TS, unit-tested)          localStorage (JSON)│
│  Platform (src/platform): audio, vibrate, notifications, wake lock     │
│  Service worker (dist/sw.js): precache → full offline                  │
└────────────────────────────────────────────────────────────────────────┘
        ▲ static files                     ⇅ copy/paste (Markdown out, JSON in)
   GitHub Pages ◄── GitHub Actions          any AI chat (no API)
```

No backend. Everything is static files + browser storage. See ADRs 0001–0006.

## Layers

| Layer | Folder | Rules |
|---|---|---|
| Domain | `src/domain` | Pure functions over plain data. No DOM, no signals, no `Date.now()` inside (pass `now`). Unit tests next to the code. |
| Store | `src/store` | One `AppData` signal. `update(fn)` = structuredClone → mutate draft → publish → debounced save (250 ms) + flush on `pagehide`/hidden. Actions in `actions.ts`. |
| UI | `src/ui` | Preact function components reading `data.value`/`computed`. Local UI state in `useState`. No business rules. |
| Platform | `src/platform` | Feature-detected browser APIs; every call must fail silently. |
| i18n | `src/i18n` | `t(key, params)`; `en.ts` defines keys, `pl.ts` is type-checked for completeness. |

## Data model (persisted, `schemaVersion: 2`)

```ts
AppData {
  plans: Plan[]            // Plan → WorkoutDef[] → ExerciseDef[] → SetTemplate[] (tier L/M/H, target, defaultReps)
  activePlanId
  activeSession: Session | null   // in-progress workout, survives reloads
  history: Session[]       // finished sessions; ExerciseLog snapshots name/load/measure (plan edits don't rewrite history)
  cardio: CardioEntry[]    // { date: 'YYYY-MM-DD' local, type, minutes, note }
  targets: Record<exerciseId, ExerciseTarget>   // imported AI suggestions, positional per set
  settings, timer
}
```

- **Exercise ids** are stable and globally unique; history and targets reference them. Duplicating a plan
  generates new ids (the copy starts with clean history → by design, avoids cross-plan mixing).
- **Load modes:** `added` (+kg on top of bar/handle — the owner's notation), `total`, `bodyweight`.
  Volume = Σ weight × reps of done rep-sets (for `added`, the added load).
- **English name** (`nameEn`, optional): used for the YouTube technique link. When empty, `domain/technique.ts`
  derives it from common Polish names, falling back to the exercise name.
- **Measure:** `reps` or `time` (seconds; plank).

## Key flows

### Prefill (domain/session.ts → `prefillSet`)
For set *i* of an exercise, each field (weight, reps) independently:
1. active **AI target** (`targets[exId].sets[i]`, only if imported *after* the exercise was last logged),
2. else the **same set index last time** (or last set of the same tier if the session is longer),
3. else the **template** default reps (weight empty).

Editing a weight carries the new value to later, not-done sets of the same tier that had the old value.

### Session lifecycle
Start (choose workout + 3/4/5 sets) → tick sets (auto rest timer) → Finish (optional body weight + note) →
`finalizeSession` keeps only ticked sets → appended to history. Discard deletes the active session.

### Rest timer (store/timer.ts)
Stored as absolute `endAt` (epoch ms) in AppData → correct after sleep/reload. A 250 ms UI tick checks
for the end; alerts once per `endAt` (sound via WebAudio — unlocked on first tap, vibration, optional
system notification through the service worker when the app is in background). Ended long ago (> 10 s)
⇒ cleared silently. The floating button is draggable; its position is a UI pref in its own localStorage key.

### AI exchange (domain/exchange.ts, spec: [data-formats.md](data-formats.md))
Export: Markdown with task instructions, the exact JSON answer schema, the plan with exercise ids, the N
latest sessions and recent cardio. Import: lenient parser (```json fence → whole text → outermost
`{}`/`[]`), unknown ids skipped with warnings, numbers like `"17,5 kg"` accepted; preview before apply.

### Offline & updates (src/sw, vite.config.ts)
Build plugin lists every output file and writes `dist/sw.js` with a content-hash version. Install precaches
everything; fetch is cache-first; navigations get cached `index.html`. New version → "Update" bar →
`SKIP_WAITING` → reload (only when the user asked; ADR-0003, lessons-learned).

## Testing strategy

- **Unit (Vitest, node):** domain + migrations/backup. Fast, the bulk of logic.
- **E2E (Playwright, Pixel 7 profile, prod build):** core flows — log & finish a workout, reload mid-session,
  cardio calendar, AI export/import round trip.
- **Visual:** `npm run screenshots` → inspect PNGs (also used in README).

## Deployment

GitHub Actions `ci.yml`: typecheck → unit → build → e2e → (main only) deploy `dist/` to GitHub Pages.
`base: './'` makes the build work under any Pages sub-path.
