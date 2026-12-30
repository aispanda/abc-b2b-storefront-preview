# Storybook preview proof matrix

One proof matrix for the B2B upstream and the preview repo. A component is ready to merge when every row below is green on the final tree.

| Layer | Where it runs | Command or check | Evidence |
|---|---|---|---|
| Upstream pin | B2B Commerce | `upstream.json` commit matches the merged B2B main commit | Commit SHA recorded in generated JSON |
| Upstream registers | B2B Commerce | `proof_gate.py --self-test`; `proof_gate.py --since 2026-12-30 --base origin/main` | Proof gate PASS with no public RAID inputs |
| Guide data and screens | B2B Commerce | `validate_guide.py`; `check_screens.py --root DeliveryGuide --mode publish`; `check_template.py` | Validator, screen and template PASS |
| Repo safety | B2B Commerce | `check_repo_files.py`; page gate | File and page gate PASS |
| Deterministic generator | Preview repo | `npm run generate`; `npm run generate:check` | Generated component data, fixtures, dxp hook inventory/layers and CSS match upstream pin |
| Fixture and seed checks | Preview repo | `npm run test:generator` | Generator, fixture validator, seeded negative fixture, token and quantity rule tests PASS |
| Storybook build | Preview repo | `npm run build-storybook` | `storybook-static/index.html` built; all stories indexed |
| Story play tests | Preview repo | Storybook play functions in `src/stories/*.stories.jsx` | Play assertions cover each state, labels, notices and action flags |
| Browser and accessibility | Preview repo | `npm run test:e2e` | Playwright tests PASS; `@axe-core/playwright` reports 0 violations; body ink not bright blue |
| Live preview | GitHub Pages | `storybook-pages` workflow build and deploy jobs | Workflow verifies live URL and story index after deploy |
| Component completion | Preview repo | One component manifest row + generated files + stories + tests + Pages live check | All rows above green before merge |

## Current pilot evidence

- Upstream pin: B2B Commerce `0a9c5faa354be6647effdd48b9b53d9b005c0c4f`.
- Pilot: `SCR-015` / `CMP-107` quantity selector with seven stories: Loading, Available, OutOfStock, InvalidQuantity, Error, Unavailable, PriceMissing.
- Unit and generator tests: 9 passing.
- Playwright tests: 9 passing with axe 0 violations.
- Synthetic-data notice: one banner in every story from `storefront.preview.synthetic.notice`; verified desktop and 390 px mobile with no horizontal overflow; scripted non-text contrast checks PASS (disabled secondary button remains the documented WCAG-exempt exception).
- Storybook static output uses relative asset and iframe paths for project-site GitHub Pages hosting.
- Live URL: https://aispanda.github.io/abc-b2b-storefront-preview/

## Scale rules

- Deterministic generator only: every component reads upstream CSVs at the pinned commit; no hand-edited generated JSON or fixtures.
- Seeded negative fixture stays failing until fixed; a check without a failing fixture is not proof.
- Preview emits only T2 literal fallbacks and T3 dxp variable dependencies from the 37-hook inventory; 24 unknown U hooks stay unset/null. Preview fallback values are explicitly temporary and not Salesforce standard until owner approval.
- No component skips Storybook play checks, Playwright interaction checks or axe accessibility checks.
- GitHub Pages deploy waits for the full test job and verifies the live URL and story index.
