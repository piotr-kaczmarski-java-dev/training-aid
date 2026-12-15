@AGENTS.md

## Claude Code specifics

- Project skills in `.claude/skills/`: `verify` (full local verification incl. e2e + screenshot review),
  `new-adr` (record a decision), `ship-feature` (end-to-end checklist for a feature).
- The user tests on their Android phone often: after user-visible changes, say what to test and how.
- When unsure about a product decision with several sensible options, ask; if only one is sensible, do it
  and note it in the summary.
- View generated screenshots with the Read tool to check UI — don't rely on tests alone for layout.
