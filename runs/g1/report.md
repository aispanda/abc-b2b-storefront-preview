# Run report — G1

```
run: 20270101T1922Z_g1-brief
result: done
base: 19798b8a440ec6559b7a91f5c08ebf3a2071368c
merged: not merged
decisions applied: none (G1 per REPLICATION-RUNBOOK.md)
changed: .storybook/main.js
package.json
scripts/generate-crm-shells.mjs
src/generated/crm-pages.json
src/stories/crm/orders-list.stories.jsx
src/stories/crm/order-detail.stories.jsx
src/stories/crm/account-detail.stories.jsx
tests/crm-shells.test.mjs
runs/g1/report.md
counts: pages.csv rows 3 -> catalog entries 3; story baseline 691 -> 694 (+3); generator tests 51 -> 53; check:all commands 25 -> 25
checks: check:all exit 0 (25 checks); generate:check exit 0; test:generator exit 0 (53/53); build-storybook exit 0 (index 694 entries); CRM story ID verification PASS (3/3 exact); admin Playwright e2e exit 0 (8 passed); seeded negatives exit 1 each as required; test:automation-v2 exit 1 as expected on stated baseline delta
skipped or proposed: baseline refresh (coordinator-only follow-up; baseline untouched per brief)
stopped on: none
mirror: runs/g1/
```

## G1 report notes

- Generator: `scripts/generate-crm-shells.mjs` reads `fixtures/registers/pages.csv`, `docs/crm-replication/story-matrix.csv`, `fixtures/registers/objects-schema.json`, `fixtures/registers/admin-records.json` and resolves `patternIds` against `fixtures/registers/patterns.csv`. It emits `src/generated/crm-pages.json` (one entry per pages.csv row) and one story file per pageId under `src/stories/crm/<pageId>.stories.jsx`. Wired last in both `npm run generate` and `npm run generate:check`.
- Sample verification first: pages.csv currently has exactly the three acceptance rows (orders-list, order-detail, account-detail), so those three are the complete generated set; no other rows exist. Generated catalog and Storybook `storybook-static/index.json` agree exactly:
  - crm-orders-list--default -> CRM/orders-list, export Default, route #/orders, page-shell SchemaListView, recordSelector none (recordId null), pattern PAT-HDR-001
  - crm-order-detail--details -> CRM/order-detail, export Details, route #/orders/ORD-10471/show, page-shell SchemaRecordDetail, recordSelector first (recordId ORD-10471), patterns PAT-HDR-001;PAT-HDR-002
  - crm-account-detail--details -> CRM/account-detail, export Details, route #/accounts/ACC-northgate-medical-center/show, page-shell SchemaRecordDetail, recordSelector first (recordId ACC-northgate-medical-center), patterns PAT-HDR-001;PAT-HDR-002
- Story ID contract verified against Storybook's built index: catalog storyIds exactly equal the three index entry IDs; no mismatch, no hand-adjustment.
- Baseline delta (exact): 691 -> 694 (+3). Added: crm-account-detail--details, crm-order-detail--details, crm-orders-list--default. Removed: none. Changed: none. `tools/automation-v2/baseline.json` was NOT touched. `npm run test:automation-v2` on the built index reports the expected REVIEW errors: index.membership, index.count, index.extra.crm-account-detail--details, index.extra.crm-order-detail--details, index.extra.crm-orders-list--default. Coordinator baseline refresh is the follow-up; PR proceeds on this stated delta per brief.
- Additional enabling fix: `.storybook/main.js` sets `cfg.esbuild = { ...(cfg.esbuild || {}), jsx: 'automatic' }`. Before this, the Storybook build emitted React.createElement references without a React binding in the admin components, and both the pre-existing BackOffice stories and the new CRM stories threw `ReferenceError: React is not defined`; after the fix, smoke checks render all three CRM stories and the existing BackOffice stories. Admin Playwright e2e (8 tests) passed on the rebuilt Storybook.
- No hardcoded labels/patterns/data: page title/state/route/record/patternIds come from registers; generated story files contain only data attributes and the resolved route; no inline styles or raw colors; check:all remains green (25 checks including seeded proofs).
- Gates fired: check:all=no-catch; generate:check=no-catch; test:generator=no-catch; build-storybook=no-catch; test:automation-v2=caught (expected story-count delta surfaced as REVIEW).
- Runbook edits implied for coordinator: none required; baseline refresh remains coordinator-only per T9/G1.
