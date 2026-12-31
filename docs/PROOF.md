# Storybook preview proof matrix

One proof matrix for the B2B upstream and the preview repo. A component is ready to merge when every row below is green on the final tree.

| Layer | Where it runs | Command or check | Evidence |
|---|---|---|---|
| Upstream pin | B2B Commerce | `upstream.json` commit matches the merged B2B main commit | Commit SHA recorded in generated JSON |
| Upstream registers | B2B Commerce | `proof_gate.py --self-test`; `proof_gate.py --since 2026-12-30 --base origin/main` | Proof gate PASS with no public RAID inputs |
| Guide data and screens | B2B Commerce | `validate_guide.py`; `check_screens.py --root DeliveryGuide --mode publish`; `check_template.py` | Validator, screen and template PASS |
| Repo safety | B2B Commerce | `check_repo_files.py`; page gate | File and page gate PASS |
| Deterministic generator | Preview repo | `npm run generate`; `npm run generate:check` | Generated component catalog, CMP-107 data, fixtures, dxp hook inventory/layers and CSS match upstream pin |
| Fixture and seed checks | Preview repo | `npm run test:generator` | Generator, catalog, register visibility, fixture validator, seeded negative fixture, token and quantity rule tests PASS |
| Storybook build | Preview repo | `npm run build-storybook` | `storybook-static/index.html` built; all 98 stories indexed (14 components x 7 states) |
| Story play tests | Preview repo | Storybook play functions in `src/stories/*.stories.jsx` | Play functions verify mount, component identity, state attribute and accessible label; detailed state-specific content, visibility and action assertions live in Playwright e2e |
| Component catalog | Preview repo | `src/stories/StorefrontComponents.stories.jsx` + `tests/e2e/storefront-components.spec.js` | All 14 SCR-015 components (11 leaf, 3 container) and 7 states per component; rendered visibility matches generated data-point rules, container children appear/absent per state, container state messages appear once, CMP-108 quantity changes drive Add to cart, notice roles/tones and axe 0 |
| Browser and accessibility | Preview repo | `npm run test:e2e` | Playwright tests PASS for seven CMP-107 Storybook stories, 13 component catalogs (91 states) with visibility assertions and CMP-108 interaction, 11 compact embed tests; `@axe-core/playwright` reports 0 violations; body ink not bright blue |
| Pull-request gate | Preview repo | `storybook-pull-request` workflow + `npm test` + seeded negative fixture | Read-only PR job runs the full generator, unit, Storybook, Playwright and seeded-negative proof; deployment remains main-only |
| Compact embed | Preview repo | `embed.html?state=...` or `#state` + `tests/e2e/embed.spec.js` | Reuses QuantitySelector.jsx + fixtures, no Storybook heading/background/spacing, synthetic notice, seven states, query/hash routing, focus and height messaging PASS |
| Live preview | GitHub Pages | `storybook-pages` workflow build and deploy jobs | Workflow verifies live URL and story index after deploy |
| Component completion | Preview repo | One component manifest row + generated files + stories + tests + Pages live check | All rows above green before merge |

## Current catalog evidence

- Upstream pin: B2B Commerce `d38b6ad22ab4db14e1ad74edd395097f58142549`.
- Catalog: all 14 `SCR-015` components (11 leaf, 3 containers) from the frozen `components.csv` at the pinned commit, each with seven state stories: Loading, Available, OutOfStock, InvalidQuantity, Error, Unavailable, PriceMissing.
- Pilot: `SCR-015` / `CMP-107` quantity selector with seven stories: Loading, Available, OutOfStock, InvalidQuantity, Error, Unavailable, PriceMissing, plus compact embed.
- Unit and generator tests: 14 passing including component catalog, register visibility alignment, embed route and seeded green-palette fixture.
- Playwright tests: 36 passing with axe 0 violations: 7 CMP-107 story-state tests, 3 CMP-107 interaction/focus tests, 13 component-catalog tests covering 91 state stories with data-point visibility and container child assertions, 1 CMP-108 quantity-action interaction test, 1 catalog-index test and 11 compact embed tests covering all seven states, hash/query routing, validation, focus, mobile overflow and height messaging.
- Component catalog generator: deterministic output from pinned CSVs; containers `CMP-102`, `CMP-108` and `CMP-111` compose their leaves; `CMP-108` reuses `QuantitySelector` without duplicate action buttons and propagates resolved quantity state to its separate Add to cart / Request quote actions. Storybook e2e uses local static server `scripts/serve-storybook.mjs` to avoid module-fetch flakiness under repeated iframe navigation. A read-only pull-request workflow runs the full proof before merge while deployment stays main-only.
- Semantic SLDS preview: page `#f3f3f3`, card `#ffffff` with SLDS shadow, input and secondary borders `#747474`, primary button `#0176d3` with white text and `#014486` hover, disabled controls `#f3f3f3`/`#5c5c5c`/`#c9c9c9`, pale status surfaces, focus outline `#0b5cab`; no legacy green palette remains in generated or built CSS.
- Synthetic-data notice: one banner in every story from `storefront.preview.synthetic.notice`; verified desktop and 390 px mobile with no horizontal overflow.
- Storybook static output uses relative asset and iframe paths for project-site GitHub Pages hosting.
- Live URL: https://aispanda.github.io/abc-b2b-storefront-preview/

## Scale rules

- Deterministic generator only: every component reads upstream CSVs at the pinned commit; no hand-edited generated JSON or fixtures.
- Seeded negative fixture stays failing until fixed; a check without a failing fixture is not proof.
- Preview emits only T2 literal fallbacks and T3 dxp variable dependencies from the 37-hook inventory; 24 unknown U hooks stay unset/null. Preview fallback values are verified Salesforce Lightning Design System 2.264.3 values with a source map, labelled as preview values and not claimed as LWR runtime org values.
- No component skips Storybook play checks, Playwright interaction checks or axe accessibility checks.
- GitHub Pages deploy waits for the full test job and verifies the live URL and story index.
