# 0004. Persist all data as one JSON document in localStorage

- Status: Accepted
- Date: 2026-12-15

## Context

Single user, single device. Data volume: ~5 kB per session → ~1 MB after several years. Must survive app
kills mid-workout. Must be easy to back up, migrate and reason about.

## Decision

One `AppData` object (versioned by `schemaVersion`) in `localStorage['training-aid:data']`. Writes are
debounced (250 ms) and flushed on `pagehide`/`visibilitychange:hidden`. `navigator.storage.persist()` is
requested on first workout. Loading runs `migrate()`; a corrupt copy is preserved under another key.

## Alternatives considered

- **IndexedDB** (raw or Dexie) — async, more code, needed only for much larger data; revisit if > 2 MB.
- **Backend/sync (Supabase, Firebase)** — accounts, secrets, privacy concerns in a public repo; not needed now.
- **File System Access API** — poor Android support.

## Consequences

+ Trivial backup (same JSON), simple migrations, synchronous reads at startup.
− ~5 MB quota per origin; browser data clearing wipes it → backup reminders/export matter.
− Whole-document write on each change (fine at this size).
