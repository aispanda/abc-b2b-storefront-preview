# GATES

Repo-specific executable gates for this preview repository. Role rules stay repo-neutral; commands live here.

Every gate exits 0 on pass and nonzero on failure. Paste each command and its last 5 output lines into the run report.

## Required gates

- Full clone check: `git rev-parse --is-shallow-repository` must print `false` when run in a full clone.
- Generator drift: `npm run generate:check`
- Generator, fixture, rule, privacy and token unit checks: `npm run test:generator`
- Browser runtime, Storybook play assertions, interaction and accessibility proof: `npm test`
  - Storybook play tests are folded into this single command. `npm test` runs `generate:check`, the unit/privacy tests, `build-storybook`, and Playwright over every story; each story runs with its play assertions and axe checks.
- Automation v2 parallel gate (v1 remains mandatory): `npm run test:automation-v2`
  - Runs the baseline gate (686-story index inventory, 666 page-contract previews), the 40 isolated seeded mutation diagnostics (exact expected errors, including 20 missed by the v1 checker alone), and 272 local artifact observations against the built Storybook index. Public smoke is limited to the six observations in `tools/automation-v2/README.md` only after cooldown; on HTTP 429 stop and report blocked, never bypass throttling.
- Seeded negative fixture must fail: `sh -c 'node scripts/validate-fixture.mjs fixtures/negative/quantity-selector.invalid.fixture.json; test $? -ne 0'`
- Seeded negative page contract must fail: `sh -c 'node scripts/check-page-contracts.mjs --contract fixtures/negative/page-contracts.invalid.json; test $? -ne 0'`

## Always-on checks

- `git status` shows no untracked files outside the brief `edits` allowlist.
- No generated file is hand-edited; regenerate with `npm run generate`.
- If any gate fails twice with the same error, stop with status `GATE_FAILED` and paste both outputs.
