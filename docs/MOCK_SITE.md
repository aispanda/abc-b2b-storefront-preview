# Interactive synthetic mock storefront

Status: smoke-and-mirrors demonstration on the synthetic fixtures only. No Salesforce connection, backend, real checkout, payment, account login, or order creation. Every fixture is fictional; all known screen gaps remain visible.

Built asset: `storybook-static/mock-site.html` (route hash paths: `#/`, `#/catalog`, `#/product`, `#/cart`, `#/checkout`, `#/orders`).

## Journey

- `#/` — existing SCR-012 Home page story (ready state; gap labels stay visible). Buyer-facing notice explains this is a gap placeholder; move onward with top navigation.
- `#/catalog` — existing SCR-013 PLP page story (populated state) with one synthetic item showing product name/price and a `View Synthetic exam gloves` route button; empty Filters panel hidden in mock mode.
- `#/product` — existing SCR-015 PDP page story (available state). Add to cart uses the validated quantity, shows an immediate live status beside the purchase controls, and updates the temporary cart count/units.
- `#/cart` — existing SCR-001 Cart page story: populated when temporary cart has items, empty after Remove cart line; Checkout button appears before summary/promotions in mock mode. Coupons/promotions are hidden; product, quantity, demo line total and demo subtotal are shown.
- `#/checkout` — existing SCR-002 Checkout page story (ready state) plus a small synthetic checkout summary (product, units, `price × quantity` demo total) and a clearly labeled `Complete demo checkout` button. The existing gap primary action remains a static annotated example. Completing demo checkout creates a synthetic demo order reference (`DEMO-0001` style), clears the temporary cart, and routes to Orders; no payment/tax/shipping/fulfillment is calculated or sent.
- `#/orders` — existing SCR-027 Orders page story: empty state (`You have no previous orders`) until a demo checkout creates a synthetic demo order, then populated state plus a synthetic demo order summary.

Journey wiring is deliberately thin: Home → Catalog → Product, Cart → Checkout and Checkout → Orders; Catalog also has a direct route button to Product. Top navigation reaches every route.

Direct `#/checkout` with an empty cart shows the synthetic checkout summary empty message and no `Complete demo checkout` button; the gap primary action remains static. Unknown hash routes fall back to Home, normalize to `#/` via `history.replaceState`, and show a `Page not found — returned to Home.` notice. The existing Storybook synthetic-data banner (`preview-disclaimer`) renders above the mock page on every route (mock mode omits the duplicate footer notice). The document title updates to the current page title, and focus moves to the page heading on route changes and after removing the last cart line.

The temporary cart and synthetic demo orders persist in `sessionStorage` across reloads within the same browser tab (and clear in a new tab). No new payment, customer, tax, shipping, promotion or real order rules are added. Repeated Add to cart clicks accumulate validated units; no cumulative maximum/stock rule is invented. Demo totals are basic arithmetic from the fixture price `$24.00 × quantity`, explicitly labeled demo estimates; tax, shipping, coupons and promotions are not calculated and promotions/coupons are hidden in mock mode.

Mock-mode interaction limits are explicit: Add to cart uses the validated quantity currently shown in CMP-107 and stores that many units in temporary browser memory; the nav badge reads `Cart · N units` and the cart line quantity shows selected units. Request quote, Add selected products, bundle/set items and variation selection are static/illustrative (no working action); variation is shown as fixed `Size in this demo: Medium`. Add to cart with invalid input does nothing.

## Owner questions (not decided here)

These remain coordinator/owner decisions; the mock does not invent rules for them:

- Is the shown quantity rule (`2 to 10, steps of 2`) a per-add limit or a total-per-product cart limit? What should repeated additions do?
- What unit/pack size does the `$24.00` fixture price represent (pair, box, case), and should demo totals include tax/shipping/promotions?
- Should the demo cart survive reload/tab close (`sessionStorage` vs `localStorage`/backend), or deliberately reset with a clearer warning?
- Should buyers edit cart quantities or choose size/variation/coupons/quotes in this demo?
- Should checkout end in a clearly labeled demo order or stop at a demo limitation notice?
- Is the live mock site primarily for buyers, internal reviewers, or both; should technical GAP/mapping notes be hidden from buyers?
- What should `Buyer account` represent (signed-in demo buyer vs sign-in entry) and should the top synthetic notice use simpler everyday copy?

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
- `tests/e2e/mock-site.spec.js` exercises the full Home → Catalog → Product → Cart → Checkout → Orders journey at 1280×900 and 390×844, including selectable catalog item, validated quantity/add status, cart line/totals, reload persistence, demo checkout → demo order, remove → empty, static gap placeholder action, unknown-hash/empty-checkout notices, top synthetic banner, no overflow and axe 0.
- Storybook story index remains unchanged at 666 stories.
- Live smoke is a small sample of the deployed `mock-site.html` route after deployment, not a full crawl.

## Human-only / deferred

- Visual comparison against an authorized Salesforce OOTB storefront and a Salesforce specialist review of gap mapping.
- Keyboards/screen-reader manual pass, cross-browser/physical-device checks and visual baselines.
- Real checkout, account, search, quote, inventory and order rules remain out of scope and NOT RUN.
