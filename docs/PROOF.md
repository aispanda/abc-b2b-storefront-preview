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
| Storybook build | Preview repo | `npm run build-storybook` | `storybook-static/index.html` built; 209 stories indexed (98 SCR-015 + 111 wave-2 screen component states) |
| Story play tests | Preview repo | Storybook play functions in `src/stories/**/*.stories.jsx` | Play functions verify mount, component identity, state attribute and accessible label; detailed state-specific content, visibility and action assertions live in Playwright e2e |
| Component catalog | Preview repo | `src/stories/StorefrontComponents.stories.jsx` + `tests/e2e/storefront-components.spec.js` | All 14 SCR-015 components (11 leaf, 3 container) and 7 states per component; rendered visibility matches generated data-point rules, container children appear/absent per state, container state messages appear once, CMP-108 quantity changes drive Add to cart, notice roles/tones and axe 0 |
| Screen catalog wave 2 | Preview repo | `src/stories/screens/*.stories.jsx` + `tests/e2e/storefront-screens.spec.js` | SCR-001 Cart, SCR-013 PLP, SCR-014 Search, SCR-027 Orders and SCR-028 Order Details: 111 stories; own data-point visibility, messages, disabled action flags, child composition and axe 0 |
| Browser and accessibility | Preview repo | `npm run test:e2e` | Playwright tests PASS for SCR-015 (91 catalog states + CMP-107 pilot/embed) and wave-2 screens (24 component groups × 4–5 states with visibility/action/axe checks); `@axe-core/playwright` reports 0 violations; body ink not bright blue |
| Pull-request gate | Preview repo | `storybook-pull-request` workflow + `npm test` + seeded negative fixture | Read-only PR job runs the full generator, unit, Storybook, Playwright and seeded-negative proof; deployment remains main-only |
| Compact embed | Preview repo | `embed.html?state=...` or `#state` + `tests/e2e/embed.spec.js` | Reuses QuantitySelector.jsx + fixtures, no Storybook heading/background/spacing, synthetic notice, seven states, query/hash routing, focus and height messaging PASS |
| Live preview | GitHub Pages | `storybook-pages` workflow build and deploy jobs | Workflow verifies live URL and story index after deploy |
| Component completion | Preview repo | One component manifest row + generated files + stories + tests + Pages live check | All rows above green before merge |

## Current catalog evidence

- Upstream pin: B2B Commerce `7fc798492ec18c50a86d795a6e8ef021adbd30ee`.
- Catalog: all 14 `SCR-015` components (11 leaf, 3 containers) plus wave-2 register screens SCR-001, SCR-013, SCR-014, SCR-027 and SCR-028; 209 total stories. Wave-2 adds 24 components across 5 screens with 4–5 state stories each (111 component-state stories).
- Pilot: `SCR-015` / `CMP-107` quantity selector with seven stories: Loading, Available, OutOfStock, InvalidQuantity, Error, Unavailable, PriceMissing, plus compact embed.
- Unit and generator tests: 15 passing including SCR-015 catalog, register visibility alignment, wave-2 screen catalog, embed route and seeded green-palette fixture.
- Playwright tests: 61 passing with axe 0 violations: SCR-015 pilot/catalog/embed suite (36) plus wave-2 screen suite (25) covering 24 component groups across 5 states, own data-point visibility, messages, action flags, child composition and story index (111 wave-2 stories, 209 total).
- Component catalog generator: deterministic output from pinned CSVs; containers `CMP-102`, `CMP-108` and `CMP-111` compose their leaves; `CMP-108` reuses `QuantitySelector` without duplicate action buttons and propagates resolved quantity state to its separate Add to cart / Request quote actions. Wave-2 screen generator builds deterministic screen fixtures and per-screen stories from the same CSVs; generic renderer shows component trees, synthetic fields, state messages and disabled action flags using SLDS tokens. Storybook e2e uses local static server `scripts/serve-storybook.mjs` to avoid module-fetch flakiness under repeated iframe navigation. A read-only pull-request workflow runs the full proof before merge while deployment stays main-only.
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
