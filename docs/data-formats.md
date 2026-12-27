# Data formats

Public contracts. Change only in a backward-compatible way; update tests in `src/domain/exchange.test.ts`
and `src/store/migrations.test.ts`.

## 1. AI export (app → AI)

Markdown produced by **Data → Export diary for AI**. Sections:

1. Task for the AI + the exact answer format (below) + language for notes.
2. `## Plan` — each workout and exercise with its **id in backticks**, rest, set template (`L:20 M:15 H:10-12`),
   load mode (`weight = load ADDED to the bar/handle`, total, bodyweight), `reps are SECONDS` for timed, `per side`.
3. `## Sessions` — newest first: date, workout, duration, volume, body weight; per exercise the sets as
   `L +5 kg × 20 | M +5 kg × 15 | H +7.5 kg × 15` and notes.
4. `## Cardio` — latest entries and this week's minutes vs goal.

## 2. AI targets (AI → app)

```json
{
  "type": "training-aid/targets",
  "version": 1,
  "targets": [
    {
      "exerciseId": "sample-a1",
      "sets": [{ "weight": 10, "reps": 20 }, null, { "weight": 17.5, "reps": 12 }],
      "note": "optional short coaching note"
    }
  ]
}
```

- `sets` is positional: `sets[0]` = first set of the session (usually L). `null` or a missing field means
  "no suggestion" → the app falls back to last session's value.
- `weight` uses the exercise's load mode (for `added` exercises: kg added to the bar).
- Parser leniency: text around the JSON is ignored; a bare array of targets is accepted; ids may be wrapped in
  backticks; numbers may be strings with units/commas (`"17,5 kg"`). Unknown ids are skipped with a warning.
- A target applies to the **next** session of that exercise only: it is ignored once the exercise is logged
  after the import time.

## 3. Backup (device ↔ file)

```json
{ "type": "training-aid/backup", "exportedAt": "ISO-8601", "data": { "schemaVersion": 2, "...": "AppData" } }
```

Restore runs `migrate()` → older backups are upgraded; backups from a newer schema are refused with a message.
A bare `AppData` object (with `plans`) is also accepted. See `src/domain/types.ts` for the full shape.
