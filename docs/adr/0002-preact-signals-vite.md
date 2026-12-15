# 0002. Preact + Signals + Vite + TypeScript, no UI/CSS framework

- Status: Accepted
- Date: 2026-12-15

## Context

Small app, phone-first, must load instantly and work offline. Developed mostly by AI agents, so the code must
be easy to read and hard to break; strict typing catches agent mistakes early.

## Decision

- **Preact** (React-compatible API, ~4 kB) for components, **@preact/signals** for state.
- **Vite** for dev/build; JSX compiled by Vite's built-in transformer (`oxc.jsx.importSource = 'preact'`),
  without `@preact/preset-vite` (its prerender dependency chain carried audit advisories we don't need).
- **TypeScript strict** (+ `noUncheckedIndexedAccess`), **Vitest** for unit tests, **Playwright** for e2e.
- Plain CSS with custom properties; no component or CSS framework.

## Alternatives considered

- **React** — 10× bigger for no benefit here.
- **Svelte/Solid** — fine, but React-style JSX is what most agents/readers know best.
- **Vanilla JS/Web Components** — more boilerplate for state → DOM sync; the Gemini prototype showed how
  hand-written render functions grow.
- **Tailwind / UI kits** — extra build deps; the UI is small.

## Consequences

+ ~27 kB gzip total JS, 3 runtime deps. Easy to audit.
− No Preact HMR "fast refresh" in dev (full reload) — acceptable.
