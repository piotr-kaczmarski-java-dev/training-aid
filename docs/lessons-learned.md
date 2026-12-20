# Lessons learned

Append-only log of non-obvious findings: root causes, platform quirks, process mistakes. Newest on top.
Format: date · area · **lesson** — context → what to do.

---

### 2026-12-15 · Service worker · **Don't reload on the first `controllerchange`**
A standard "reload when the new SW takes control" handler also fires on the very first install
(`clients.claim()`), reloading the page seconds after first open and wiping in-memory UI state. Found only
because e2e tests were flaky under parallel load (slower SW install → reload landed mid-test).
→ Reload only after the user explicitly accepted an update. Treat "flaky only in parallel" as a real timing bug
until proven otherwise.

### 2026-12-15 · Persistence · **The app flushes state on `pagehide` — seed data must come before boot**
Writing to localStorage from a test and then reloading did nothing: the running app flushed its in-memory copy
on `pagehide`, overwriting the seed. → Seed test data with `page.addInitScript` (before the app starts). Same
reason a restore must go through `replaceAll()`, never by writing localStorage behind the store's back.

### 2026-12-15 · Dependencies · **Check `npm audit` right after adding a dependency**
`vite-plugin-pwa` (Workbox) and `@preact/preset-vite` (prerender plugin) each brought moderate advisories via
transitive deps we didn't use. Both were replaceable by ~50 lines (own SW) or built-in Vite config.
→ Prefer platform/built-in features; record replacements in an ADR.

### 2026-12-15 · Product · **LLMs must not own state**
The Gemini-notebook prototype hallucinated and "forgot" the plan because the conversation was the database.
→ The app is the source of truth; the AI gets a read-only export and answers in a strict, validated format
(ADR-0005).

### 2026-12-15 · UI · **Floating elements cover the most-used column**
The rest timer bubble sat exactly over the ✓ buttons on the right. Caught by looking at screenshots, not by
tests. → Always review screenshots after layout changes; the timer is draggable and remembers its side.

### 2026-12-15 · Inputs · **Controlled numeric inputs eat "12." and "7,"**
Re-rendering a parsed number back into the field removes a trailing separator while typing. → `NumInput`
keeps its own text while focused, accepts comma decimals, uses `inputmode="decimal"`.

### 2026-12-15 · Tooling (Windows) · **Use an installed browser for Playwright locally**
`PW_CHANNEL=msedge` avoids downloading Chromium on the dev machine; CI installs Chromium. Watch out for shell
commands that read stdin (`cat > file` without heredoc) — they hang until the tool timeout.

### 2026-12-20 · UI · **`1fr` grid tracks don't shrink below an `<input>`'s intrinsic width**
On a 360 px phone the weight box showed "7" for 7.5: `1fr` means `minmax(auto, 1fr)`, the input's built-in
min width overflowed its track and got clipped, while the Pixel 7 (412 px) screenshots looked fine.
→ Use `minmax(0, 1fr)` + `min-width: 0` around inputs; set-row inputs size their font with container query
units (`cqi`). Check layout at 360 px and with a larger font, not only the default viewport.
