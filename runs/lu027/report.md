# Run report — LU-027 cleanup

```
run: 20270101T1918Z_lu027-cleanup-brief
result: done
base: 19798b8a440ec6559b7a91f5c08ebf3a2071368c
merged: not merged
decisions applied: LU-027 owner-validated cleanup scope
changed: fixtures/registers/ui-copy.csv
src/generated/ui-copy.json
src/components/StorefrontScreens.jsx
src/components/StorefrontJourney.jsx
src/styles/components.css
src/stories/Phase1Interactions.stories.jsx
tests/e2e/storefront-pages.spec.js
tests/e2e/mock-site.spec.js
tests/e2e/baymard.spec.js
runs/lu027/report.md
counts: ui-copy rows 373 -> 375 (+2: productCountOne, noProductsFound); generator tests 51/51; Playwright e2e 218 passed; no new files beyond report
checks: npm test exit 0 (check:all 25 commands, generate:check, page-contracts, test:generator 51/51, build-storybook, Playwright 218 passed); targeted new tests exit 0 (6/6 then full suite); seeded negatives unchanged and expected exit 1; gates fired check:all=no-catch; generate:check=no-catch; test:generator=no-catch; test:e2e=no-catch
skipped or proposed: none (F2, F3, F4 parked by brief and untouched)
stopped on: none
mirror: runs/lu027/
```

## What changed (all in scope)

- F1: SCR-013 Storybook page no longer renders nothing when filters match no products. `ScreenStatePanel` CMP-137 now computes `visible = filterSliceProducts(...)`, renders a `role="status" aria-live="polite"` count before the grid, and when zero shows a `No products found` message from `ui-copy.csv` plus a `Clear filters` button that calls `setSel(EMPTY_SLICE_FILTER)`. The `slice-products` container remains in the DOM. Added e2e coverage for Injection + SafeAir at both 1280 and 390, including axe clean on the empty state, live count, singular copy and clear restore.
- F5: Filter chip removal and clear-all keep keyboard focus. In the shared slice Filters, removing a chip focuses the next remaining chip or the first filter input when none remain; Clear all filters focuses the first filter input. The mock Listing chips/clear paths received the same next-chip/first-input focus handling. Added e2e focus test for chip removal sequence and clear-all.
- F6: Added Playwright regression test to `tests/e2e/mock-site.spec.js`: submit checkout then navigate to cart within 600 ms, wait 1000 ms, assert still on cart, `data-cart-count` unchanged, orders table row count unchanged; also covers browser Back within the window (no order) and double-click Place Order (exactly one new order). All pass.
- F7: Synchronous re-submission guard in `Checkout`: if `placeTimer.current !== null` return; set timer ref on schedule, reset to null inside the callback, clear/null in unmount cleanup. No duplicate or restarted delay.
- F8: `Phase1Interactions` interaction story now asserts exactly 6 initial cards and uses `Clear all filters` for restore (asserting 6 and checkbox unchecked). `storefront-pages.spec.js` buyer slice test now asserts 6 cards before the Injection selection.
- F9: Updated Filters comment to describe controlled-or-internal slice selection; imported and used `EMPTY_SLICE_FILTER` in slice clearAll; added singular `mock.common.productCountOne` (`{count} product`) and used it for count 1 in the slice count, filter count accessible names, listing count, home category count and visible slice count; updated existing e2e expectations from "1 products" to "1 product".
- Parked items F2/F3/F4 were not touched: duplicate-checker hardening and facet-parity design remain unchanged.

## Checks run

- `npm run check:all` -> exit 0 under `npm test` (25 check commands, seeded self-tests included; REG-PAGE, REG-COPY, REG-HARD, tokens, layout, objects, screenshots, etc. all PASS).
- `npm run generate:check` -> exit 0 (`src/generated/ui-copy.json` regenerated rows=375).
- `npm test` -> exit 0: test:generator 51/51 pass; build-storybook OK; Playwright e2e 218 passed.
- Targeted new tests (run before full suite): 6/6 passed.
- Seeded negatives: unchanged; expected failing behavior preserved (CI runs the two negative commands; no edits touched their fixtures/contracts).
- Gates fired: `check:all=no-catch; generate:check=no-catch; test:generator=no-catch; test:e2e=no-catch`.
- Priority note: G0 was completed and merged (PR #40) before this PR work; G1 brief work was completed/opened (PR #41) and this LU-027 cleanup PR was completed in parallel after G0/G1 checks; no G0/G1 priority work was displaced.
