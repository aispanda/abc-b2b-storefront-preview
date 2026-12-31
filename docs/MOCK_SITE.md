# Interactive synthetic mock storefront

Status: smoke-and-mirrors demonstration on the synthetic fixtures only. No Salesforce connection, backend, real checkout, payment, account login, or order creation. Every fixture is fictional; all known screen gaps remain visible.

Built asset: `storybook-static/mock-site.html` (route hash paths: `#/`, `#/catalog`, `#/product`, `#/cart`, `#/checkout`, `#/orders`).

## Journey

- `#/` — existing SCR-012 Home page story (ready state; gap labels stay visible). Move onward with top navigation.
- `#/catalog` — existing SCR-013 PLP page story (populated state). Move onward with top navigation.
- `#/product` — existing SCR-015 PDP page story (available state). Add to cart updates fake browser-memory cart count and cart state.
- `#/cart` — existing SCR-001 Cart page story: populated when fake cart memory has items, empty after Remove cart line; Checkout button routes to checkout when enabled; return here via top navigation.
- `#/checkout` — existing SCR-002 Checkout page story (ready state; gap primary action remains a static annotated example, not a working control). Move onward to Orders with top navigation.
- `#/orders` — existing SCR-027 Orders page story (populated state; Reorder remains a static annotated example).

Journey wiring is deliberately thin: Home → Catalog → Product and Checkout → Orders use the top navigation links; Cart → Checkout uses the cart's Checkout button; Orders is reached via top navigation. No in-page product links were added.

Direct `#/checkout` with an empty cart is allowed and shows the existing ready-state example; the checkout primary action remains a static GAP placeholder, so no submission exists. Unknown hash routes silently fall back to Home and the address is normalized to `#/` via `history.replaceState`. The existing Storybook synthetic-data banner (`preview-disclaimer`) renders above the mock page on every route, in addition to the page footer notice. The document title updates to the current page title, and focus moves to the page heading on route changes and after removing the last cart line.

The existing Storybook synthetic notice appears on every route. No new payment, customer, order or account rules were added; the cart memory is intentionally in-memory only and resets on reload. Repeated Add to cart clicks accumulate validated units in memory; no cumulative maximum, stock limit or total calculation rule is invented.

Mock-mode interaction limits are explicit: Add to cart uses the validated quantity currently shown in CMP-107 and stores that many units in temporary browser memory; the nav badge and cart line quantity show the selected units, while totals and promotions are marked `Fixture example — not calculated`. Request quote, Add selected products and the variation select are static/illustrative (no working action), and Add to cart with invalid input does nothing. Checkout and Orders are existing synthetic examples, not evidence of a submitted order. No transaction request or persistent storage is used.

## Reuse map

| Part | Kind | Location | Notes |
| --- | --- | --- | --- |
| Existing Storybook page/component renderers | Reused within this project | `src/components/StorefrontPages.jsx`, `StorefrontScreens.jsx`, `StorefrontComponents.jsx`, `QuantitySelector.jsx` | Page and component visual logic is reused directly; no copy/duplicate UI. These renderers still contain fixed component IDs and deferred data-point coupling, so they are not yet a generic template. Thin optional callbacks added for navigation actions and Add to cart. |
| Generic hash router helpers + memory cart reducer | Reusable helper, demonstrated with another configuration | `src/lib/mock-store-router.js` | Contains no ABC/B2B/Salesforce identifiers; exercised at helper level with a fictional stationery route map/items in `tests/mock-site.test.mjs`. The app entry `src/mock-site.jsx` still hardcodes this project's config, product and CMP handlers. |
| Vite HTML entry pattern | Project-specific build wrapper | `scripts/build-mock-site.mjs`, `vite.mock-site.config.js` | Mirrors the existing compact embed build; emits `mock-site.html` beside Storybook. Title and output names are currently fixed; parameterizing/sharing with the embed build is a promotion candidate. |
| Route-to-screen map and nav order | Project-specific part | `src/mock-site-config.js`, `src/mock-site.jsx` | Maps the fictional journey to existing SCR ids/states and wires the fake cart. No new UI components. |
| Register fixture copy, gap notes, synthetic notice, brand labels | Project-specific part | generated fixtures/registers at pinned upstream | Kept unchanged and honest; gaps show GAP placeholders and notes. |
| Relay/template home | Promotion candidate | `aispanda/Reusable-Delivery` | Only the generic router/cart reducer (and, after parameterization, build wrapper) is a promotion candidate; record job, inputs and evidence in Relay if promoted. Project route mapping, renderer coupling and fixtures stay with this repo. No cross-repo move made in this brief. |

## Fictional-sample reuse test

`tests/mock-site.test.mjs` is a helper-level reuse test: it verifies the generic router/cart module has no project-specific identifiers and works with a fictional stationery route map and two fictional items, then checks the project route map resolves the journey to existing generated page states. It does not render or build a second fictional app.

## Verification

- `npm test` runs unit checks, Storybook build (including `mock-site.html` and compact embed), and Playwright e2e.
- `tests/e2e/mock-site.spec.js` exercises the full Home → Catalog → Product → Cart → Checkout → Orders journey at 1280×900 and 390×844, including Add to cart, cart count, remove → empty, static gap placeholder action, synthetic notice, no overflow and axe 0.
- Storybook story index remains unchanged at 666 stories.
- Live smoke is a small sample of the deployed `mock-site.html` route after deployment, not a full crawl.

## Human-only / deferred

- Visual comparison against an authorized Salesforce OOTB storefront and a Salesforce specialist review of gap mapping.
- Keyboards/screen-reader manual pass, cross-browser/physical-device checks and visual baselines.
- Real checkout, account, search, quote, inventory and order rules remain out of scope and NOT RUN.
