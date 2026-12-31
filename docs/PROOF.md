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
| Storybook build | Preview repo | `npm run build-storybook` | `storybook-static/index.html` built; 666 stories indexed (530 component-state stories plus 136 full-page screen-state stories) |
| Story play tests | Preview repo | Storybook play functions in `src/stories/**/*.stories.jsx` | Play functions verify mount, component identity, state attribute and accessible label; detailed state-specific content, visibility and action assertions live in Playwright e2e |
| Component catalog | Preview repo | `src/stories/StorefrontComponents.stories.jsx` + `tests/e2e/storefront-components.spec.js` | All 14 SCR-015 components (11 leaf, 3 container) and 7 states per component; rendered visibility matches generated data-point rules, container children appear/absent per state, container state messages appear once, CMP-108 quantity changes drive Add to cart, notice roles/tones and axe 0 |
| Screen catalog all screens | Preview repo | `src/stories/screens/*.stories.jsx` + `tests/e2e/storefront-screens.spec.js` | All 29 non-PDP screens: 96 components, 129 states, 432 stories; own data-point visibility, messages, actions, child composition, Split Shipment pending placeholder state and axe 0 |
| Full-page stories all screens | Preview repo | `src/stories/pages/*.stories.jsx` + `tests/e2e/storefront-pages.spec.js` | All 30 screens: 136 full-page screen-state stories (129 standard + 7 PDP) assembled from registers with header/nav/footer, synthetic notice, one state message, static annotated actions, honest GAP placeholder badges, compact review disclosure, empty-cart visibility, PDP validation sync and axe 0 |
| Page contract gate and seed | Preview repo | `npm run check:page-contracts` + `tests/page-contracts.test.mjs` + `fixtures/negative/page-contracts.invalid.json` | Canonical contract passes; seeded failing fixture catches page/state/story counts, empty-cart visibility, DP-129 deferral, gap labeling, placeholder treatment, static action presentation, review metadata and PDP feedback/restriction regressions |
| Automation v2 parallel gate | Preview repo | `tools/automation-v2/` + `npm run test:automation-v2` | Frozen PR #22 baseline gate passes; 37/37 isolated seeded mutations produce exact diagnostics (v1 checker misses 20); 272/272 local artifact observations pass; v1 remains mandatory; public smoke limited to six observations after cooldown with 429 stop |
| Browser and accessibility | Preview repo | `npm run test:e2e` | Playwright tests PASS for SCR-015 (91 catalog states + CMP-107 pilot/embed), all non-PDP screens (96 component groups across 129 states), and all 136 full-page states; `@axe-core/playwright` reports 0 violations; body ink not bright blue |
| Pull-request gate | Preview repo | `storybook-pull-request` workflow + `npm test` + seeded negative fixture + `npm run test:automation-v2` | Read-only PR job runs the full generator, unit, Storybook, Playwright, seeded-negative proof and automation v2 parallel gate; deployment remains main-only |
| Compact embed | Preview repo | `embed.html?state=...` or `#state` + `tests/e2e/embed.spec.js` | Reuses QuantitySelector.jsx + fixtures, no Storybook heading/background/spacing, synthetic notice, seven states, query/hash routing, focus and height messaging PASS |
| Synthetic mock storefront v1 | Preview repo | `mock-site.html` + `tests/e2e/mock-site.spec.js` + `tests/mock-site.test.mjs` + `docs/MOCK_SITE.md` | Thin hash router + memory cart reusing existing Storybook renderers (no new UI components); Home-Catalog-Product-Cart-Checkout-Orders journey at desktop/mobile with Add to cart, remove→empty, gap badges, synthetic notice, axe 0 and 666 story index unchanged; fictional-sample reuse test PASS |
| Live preview | GitHub Pages | `storybook-pages` workflow build and deploy jobs | Workflow verifies live URL and story index after deploy |
| Component completion | Preview repo | One component manifest row + generated files + stories + tests + Pages live check | All rows above green before merge |

## Current catalog evidence

- Upstream pin: B2B Commerce `2f497589a7ea6b82a0885454006fff5e20909773`.
- Catalog: all 14 `SCR-015` components (11 leaf, 3 containers, 98 stories) plus all 29 non-PDP screens with 96 components, 129 states and 432 component-state stories, plus 136 full-page screen-state stories; 666 total stories across all 30 listed screens. Split Shipment includes a `placeholder` state flagged GAP pending source-specific behavior.
- Pilot: `SCR-015` / `CMP-107` quantity selector with seven stories: Loading, Available, OutOfStock, InvalidQuantity, Error, Unavailable, PriceMissing, plus compact embed.
- Unit and generator tests: 22 passing including SCR-015 catalog, register visibility alignment, 29-screen catalog, all-30-screen page catalog, page contract checker with seeded negative fixture, automation v2 baselined SHA-256/gate-negative/seeds checks, mock-site router/cart and fictional-sample reuse checks, embed route and seeded green-palette fixture.
- Playwright tests: 170 passing with axe 0 violations: SCR-015 pilot/catalog/embed suite (36), all-screen catalog suite (97) covering 96 component groups across 129 states, full-page suite (36) covering 136 page states with one state message, explicit region order, static action annotations, gap placeholders, empty-cart visibility, PDP validation/aria feedback, review disclosure, placeholder treatment, page chrome and story index (432 screen stories, 136 page stories, 666 total), and mock-site journey (1) desktop+mobile Home-Catalog-Product-Cart-Checkout-Orders.
- Component catalog generator: deterministic output from pinned CSVs; containers `CMP-102`, `CMP-108` and `CMP-111` compose their leaves; `CMP-108` reuses `QuantitySelector` without duplicate action buttons and propagates resolved quantity state to its separate Add to cart / Request quote actions. Screen generator builds deterministic fixtures and per-screen stories for all 29 non-PDP screens from the same CSVs; generic renderer shows component trees, synthetic fields, state messages and disabled action flags using SLDS tokens. Storybook e2e uses local static server `scripts/serve-storybook.mjs` to avoid module-fetch flakiness under repeated iframe navigation. A read-only pull-request workflow runs the full proof before merge while deployment stays main-only.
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
