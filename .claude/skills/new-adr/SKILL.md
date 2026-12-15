---
name: new-adr
description: Record an architecture decision record (ADR) in docs/adr/. Use when choosing a library, storage, data format, platform API, deployment approach, or anything costly to reverse, or when the user says "write an ADR" / "record this decision".
---

# New ADR

1. List `docs/adr/` and take the next number (4 digits, e.g. `0007`).
2. Copy `docs/adr/0000-template.md` to `docs/adr/NNNN-kebab-title.md`.
3. Fill in: Status (`Accepted` unless the user is still deciding → `Proposed`), Date (today, ISO),
   Context (forces, constraints — phone, offline, public repo, solo dev), Decision, Alternatives
   considered (each with why not), Consequences (good and bad, follow-ups).
4. If it replaces an older ADR, set the old one's status to `Superseded by NNNN` and link both ways.
5. Add the ADR to the index table in `docs/adr/README.md`.
6. If the decision changes architecture, update `docs/design.md` in the same change.

Keep it under ~60 lines. Write for a future reader (or agent) who has none of today's context.
