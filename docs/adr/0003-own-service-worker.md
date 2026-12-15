# 0003. Hand-written service worker generated at build time

- Status: Accepted
- Date: 2026-12-15

## Context

Offline is mandatory (garage). The app is a handful of static files. `vite-plugin-pwa`/Workbox pulled
dependencies with open `npm audit` advisories and adds configuration surface we would rarely use.

## Decision

A ~50-line service worker template (`src/sw/sw.js`). A small Vite plugin in `vite.config.ts` lists every
build output after bundling and writes `dist/sw.js` with the precache list and a content-hash version.
Strategy: precache all on install, cache-first fetch, navigations → cached `index.html`. Updates wait; the
app shows an "Update" bar and activates the new worker only on user request.

## Alternatives considered

- **vite-plugin-pwa (Workbox)** — feature-rich (runtime caching, injectManifest) but heavier, with audit noise.
- **No service worker** — no offline, no install prompt quality.

## Consequences

+ Fully understood, zero deps, version changes exactly when any shipped byte changes.
− We own edge cases. One already bitten: first-install `controllerchange` must not reload the page
  (see lessons-learned 2026-12-15).
