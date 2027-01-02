# ABC B2B storefront preview

Status: Storybook preview catalog covering all 30 listed screens (98 SCR-015 component stories plus 432 screen component-state stories across the other 29 screens, plus 136 full-page screen-state stories = 666 live stories), with the `CMP-107` compact embed route (React + Storybook + Playwright).

Live Storybook preview: https://aispanda.github.io/abc-b2b-storefront-preview/

Compact embed route: https://aispanda.github.io/abc-b2b-storefront-preview/embed.html?state=available (state query or hash; all seven fixture states supported).

This repository holds the Storybook preview of the storefront screens specified in [aispanda/B2B-Commerce](https://github.com/aispanda/B2B-Commerce). It covers all 14 `SCR-015` (Product detail) components: 11 leaf components and the `CMP-102`, `CMP-108` and `CMP-111` containers that compose them. Every component has all seven `SCR-015` state stories, using synthetic fixtures only. See [docs/PROOF.md](docs/PROOF.md) for the single proof matrix used by B2B and preview checks.

## Source of truth

The B2B Commerce repository owns the screen specifications, design tokens and page copy. This repository reads them from B2B Commerce at the commit pinned in [upstream.json](upstream.json) and never copies the source CSVs.

The deterministic generators `scripts/generate.mjs` and `scripts/generate-components.mjs` read these upstream files at the pinned commit:

- `DeliveryGuide/data/source/components.csv`
- `DeliveryGuide/data/source/data-points.csv`
- `DeliveryGuide/data/source/screen-states.csv`
- `DeliveryGuide/data/source/ui-copy.csv`
- `DeliveryGuide/design/tokens.json`

They write:

- `src/generated/quantity-selector.json` — CMP-107, its parent chain, related components, DP-110 to DP-113, all seven SCR-015 states and referenced UI copy (including `storefront.pdp.quantity.label`, `addToCart.label`, `requestQuote.label`, `quantity.rule`, `quantity.ruleNoMax` and missing-price copy).
- `src/generated/storefront-components.json` — frozen component catalog for all 14 SCR-015 components (leaf/container level, parent/child links, LWR component and setting, disposition, data-point IDs), all seven screen states (trigger, disabled component IDs, message key/text, next action, AC IDs), referenced data points and storefront UI copy.
- `fixtures/storefront-components.fixtures.json` — deterministic synthetic product details, bundle/set items, state messages with notice tones and per-component story state lists for every SCR-015 component.
- `src/generated/preview-notice.json` — the synthetic-data preview notice sourced from the `storefront.preview.synthetic.notice` ui-copy key and shown above every Storybook story.
- `fixtures/quantity-selector.fixtures.json` — seven deterministic synthetic state fixtures: Loading, Available, OutOfStock, InvalidQuantity, Error, Unavailable, PriceMissing.
- `src/generated/tokens.json` and `src/styles/tokens.generated.css` — three token layers: Salesforce standard hook inventory (only T2 literal fallbacks and T3 dxp dependencies emitted; 24 unknown U hooks stay unset/null), ABC Med brand (pending), and verified Salesforce Lightning Design System 2.264.3 preview values with a token-to-SLDS source map. The preview uses the SLDS blue/neutral palette, pale information surfaces and semantic buttons, inputs and status; unknown dxp standard values stay null and unset.
- `fixtures/negative/quantity-selector.invalid.fixture.json` — seeded negative fixture with an off-increment available quantity; `scripts/validate-fixture.mjs` rejects it.

All preview data is synthetic. This repository has no Salesforce connection and does not touch a live org. It is a fictional demo and learning resource.

## Preview and tests

```sh
npm install
npm run generate          # regenerate deterministic outputs from the pinned upstream
npm run generate:check    # fail if generated outputs drift
npm run check:page-contracts  # static full-page contract gate
npm run storybook         # Storybook at http://localhost:6006
npm run build:embed       # build compact embed.html into storybook-static
npm run test:generator    # generator output, fixture validator, embed route, quantity rules, privacy scan and token tests
npm run test:e2e          # build Storybook + compact embed and run Playwright + axe checks
npm test                  # generator check, unit tests and Playwright proof
node scripts/validate-fixture.mjs fixtures/negative/quantity-selector.invalid.fixture.json  # seeded failure; exits 1
```

Storybook stories live in `src/stories/QuantitySelector.stories.jsx` under `SCR-015/CMP-107 Quantity Selector`: `Loading`, `Available`, `OutOfStock`, `InvalidQuantity`, `Error`, `Unavailable`, `PriceMissing`. Each story has a play test; `tests/e2e/quantity-selector.spec.js` adds Playwright interaction and `@axe-core/playwright` accessibility checks for every story.

Component text comes from generated ui-copy keys and rule text; preview chrome (eyebrow, page h1, subtitle and synthetic fixture metadata) lives in the story decorator. The Available state shows no banner, while invalid, missing, error, loading and out-of-stock states show their notices. Request quote stays enabled for an invalid quantity.

The component catalog uses the same generated contract. `src/components/StorefrontComponents.jsx` implements all 14 SCR-015 components from the frozen CSV catalog and fixtures; containers `CMP-102`, `CMP-108` and `CMP-111` compose their leaves (`CMP-108` reuses `QuantitySelector` without duplicating its action buttons). `src/stories/StorefrontComponents.stories.jsx` adds 91 state stories (13 non-pilot components x 7 states) under `SCR-015/Storefront Component Catalog`, with the existing 7 CMP-107 stories keeping their own suite. Every story carries a play test, and `tests/e2e/storefront-components.spec.js` renders all 91 states with state-specific assertions (disabled action flags from `screen-states.csv`, copy, notices, media and bundle/set treatment) plus `@axe-core/playwright` checks. Playwright uses the local Node static server `scripts/serve-storybook.mjs` for reliable parallel module loading.

The same deterministic CSV pipeline now covers all 29 non-PDP screens through `scripts/generate-screen-catalog.mjs` (SCR-001, SCR-002–SCR-014, SCR-016–SCR-028, SCR-030, SCR-031). It writes `src/generated/storefront-screens.json`, `fixtures/storefront-screens.fixtures.json` and one generated story file per screen under `src/stories/screens/`, producing 432 component-state stories across 96 screen components and 129 screen states. It also writes `src/generated/storefront-pages.json` and one generated full-page story file per screen under `src/stories/pages/`: 136 full-page screen-state stories (129 non-PDP states plus 7 PDP states), each composing the visible components for that screen in a storefront header/nav/footer layout with the synthetic notice, one state message, explicit region order (notice first, filters before results, no-results layout replacing the empty results layout), static annotated action examples for generic screens, honest GAP placeholder badges for all 73 gap-disposition components, and a compact review details disclosure for technical metadata. The Split Shipment placeholder state has a distinct placeholder badge and treatment; DP-129 conditional quoted-cart copy is hidden in populated pending source applicability and noted as deferred. PDP quantity feedback stays in one message region, syncs Add to cart/Request quote, uses aria-describedby while invalid and resets on scenario change. `StorefrontScreens.jsx` renders component trees with synthetic field values, state messages, static action annotations and SLDS tokens; `StorefrontPages.jsx` renders the full-page shell and reuses the existing component renderers. `tests/e2e/storefront-screens.spec.js` opens every non-PDP component story and `tests/e2e/storefront-pages.spec.js` opens every full-page story, checking data-point visibility, static action annotations, gap placeholders, empty-cart visibility, PDP validation feedback, review disclosure, page chrome and axe 0; the catalog and page-contract unit tests check the 29-screen package shape, the all-30-screen page catalog, the seeded negative page-contract fixture, the Split Shipment pending placeholder state and synthetic values.

The parallel automation v2 kit lives in `tools/automation-v2/` (README, `baseline.json` (686-story index inventory; 666 page-contract previews plus 20 journey/interaction stories, page contract frozen at PR #22), `gate.mjs`, `seeds.mjs`, `live.mjs`). `npm run test:automation-v2` runs the baseline gate, requires 40 isolated seeded mutations to produce exact diagnostics (including 20 the v1 contract checker misses), and runs 272 local artifact observations against the built Storybook; v1 remains mandatory. Public smoke is bounded to six observations after cooldown in the kit README; HTTP 429 blocks without retry/bypass.

The interactive synthetic mock storefront is built as `mock-site.html` (hash routes `#/`, `#/catalog`, `#/product`, `#/cart`, `#/checkout`, `#/orders`). It reuses the existing Storybook page/component renderers with only a thin hash router and in-memory fake cart; no new UI components and no backend or real checkout. See [docs/MOCK_SITE.md](docs/MOCK_SITE.md) for the journey and reuse map (reusable part, project-specific part, Relay/template home candidate and fictional-sample reuse test). `tests/e2e/mock-site.spec.js` verifies the journey at desktop and mobile with axe 0 while the Storybook story count stays 666.

The compact embed (`embed.html`, built by `vite.embed.config.js`) reuses the same `QuantitySelector.jsx` component, generated ui-copy, fixtures and semantic tokens. It removes the Storybook story heading, page background and outer spacing, renders only the component plus the synthetic-data notice, accepts `?state=` or `#state` for all seven fixture states, and posts its content height to the parent frame for responsive sizing. Its Playwright tests cover all states, state switching by query/hash, validation behaviour, keyboard focus and axe.

The fixture quantity rule is synthetic candidate data: min 2, max 10, step 2 (allowed 2, 4, 6, 8, 10; invalid example 5). The generated JSON records its upstream data point IDs and renders the buyer rule text from `storefront.pdp.quantity.rule`; the generator selects `storefront.pdp.quantity.ruleNoMax` when there is no maximum and removes the step phrase when the step is 1.

## Icons

No icon artwork is vendored in this repository. Icons come from the open-source
`lucide-react` package dependency (Lucide, ISC; Feather-derived subset MIT);
Tabler (MIT) is reserve only and any use must be flagged in the asset register.
The name-only icon register lives in `fixtures/registers/assets.csv` (`type=icon`).
See [docs/ICON-GUIDE.md](docs/ICON-GUIDE.md) and
[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## Disclaimer

ABC Med is fictional. The people and data are invented for demonstration and learning. This repository contains no approved client requirements. Treat a claim about behavior in a Salesforce environment as unverified unless a result file records the test and its evidence.

The material is provided as is, without warranty. You use it at your own risk and are responsible for reviewing, testing and securing anything you adopt. See the [security policy](SECURITY.md) for scan coverage and how to report a problem.

## Licence

The code and synthetic fixture data use the [MIT licence](LICENSE).
