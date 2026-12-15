# 0005. AI integration by copy-paste: Markdown out, JSON in

- Status: Accepted
- Date: 2026-12-15

## Context

The owner wants an AI to suggest weights, but explicitly **no AI integration yet**. The previous LLM-notebook
approach failed because the LLM owned state. The app must stay the source of truth.

## Decision

- **Export**: Markdown that is readable by humans and LLMs, containing the task, the plan with stable
  exercise ids, recent sessions and cardio, and the exact JSON answer schema (`training-aid/targets@1`).
- **Import**: the user pastes the AI's reply; a lenient parser extracts the JSON, validates ids, shows a
  preview, then stores per-exercise **targets** that only prefill the next session (never rewrite history).

## Alternatives considered

- **Direct API calls (Claude/Gemini)** — needs keys (secrets in a client app), costs, privacy; out of scope now.
  The same targets format can be reused by a future API integration.
- **Free-text parsing of AI prose** (what the Gemini prototype did) — fragile, ambiguous numbers.

## Consequences

+ Works with any AI chat, offline-friendly, deterministic import with preview.
− A manual step; LLMs occasionally break JSON → parser leniency + clear error messages.
