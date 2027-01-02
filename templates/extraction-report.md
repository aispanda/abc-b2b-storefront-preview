# Extraction report — ORGFARM slice 1 (patch revision 2)

- **Task:** `perfect-record-detail-and-list-view` — checkpoint (b) tokens, layout/parity fixes and machinery diagnostics
- **Branch:** `feat/org-extract` (from preview `b834f6f`)
- **Procedure:** coordinator-approved extraction procedure; Q1 viewport decision set to **BOTH** (1280x800 desktop + 390x844 mobile; mobile reported, never blocking).
- **Patch:** `extraction-preview.patch` REVISION 2 applied cleanly to `b834f6f`; revision 1 not used.
- **Patch's own check:** `tools/org-extract/check.mjs` is absent from revision 2; the seeded checker `node scripts/check-parity.mjs --seeded` passed 7/7.

## Checkpoint (a) — sample data and org re-measure

Sample data added in ORGFARM only, under owner write authority:
- Opportunity advanced one stage from Prospecting to **Qualification** (StageName set via the org path action; the org's second stage value).
- One Activity Task `Sample Task - Org Reference Capture` created on the sample Account; timeline renders it.
- One Chatter feed post `Sample Chatter post - Org Reference Capture` shared on the sample Account.
- No other objects or orgs modified.

Org extractor (`node tools/org-extract/extract.mjs --side org`):
- **measured 334 / 344** expected property values; **missing 10** (5 props × 2 viewports) from **1 parked part** (`PageHeader.icon`).
- **22 of 23 parts verified-org**; **1 candidate**; **2 GAP lines** (PageHeader.icon desktop+mobile); **unstable: 0 reported** (revision 2 has no separate unstable counter; all found parts settled with two identical readings).
- Gate counts: `report=9`, `block=0`, `off=14`.
- Un-parked by the data: `PathBar.complete`, `Activity`, `Activity.item`, `Feed.item`.
- Selector correction: `Activity` orgSelector `.slds-timeline` → `.skip-timeline-wrapper` (the candidate container is absent in the live org Activity tab).
- One transient desktop Orders-list load failure during the full batch was corrected by re-running `--page ORG-003`; final measurements are complete for all list parts.

### Per-part extractor counts

| Part | Org capture | Props/viewport | Desktop rows | Mobile rows | Status | Gate |
|---|---|---:|---:|---:|---|---|
| `AppShell.header` | ORG-001/Record | 9 | 9 | 9 | verified-org | off |
| `PageHeader` | ORG-001/Record | 10 | 10 | 10 | verified-org | report |
| `PageHeader.title` | ORG-001/Record | 5 | 5 | 5 | verified-org | report |
| `PageHeader.icon` | ORG-001/Record | 5 | 0 | 0 | candidate | report |
| `PageHeader.label` | ORG-001/Record | 5 | 5 | 5 | verified-org | report |
| `PathBar` | ORG-002/Record | 9 | 9 | 9 | verified-org | off |
| `PathBar.current` | ORG-002/Record | 10 | 10 | 10 | verified-org | off |
| `PathBar.currentChevron` | ORG-002/Record | 3 | 3 | 3 | verified-org | off |
| `PathBar.complete` | ORG-002/Record | 3 | 3 | 3 | verified-org | off |
| `PathBar.incomplete` | ORG-002/Record | 3 | 3 | 3 | verified-org | off |
| `SchemaListView` | ORG-003/List | 7 | 7 | 7 | verified-org | report |
| `SchemaListView.headCell` | ORG-003/List | 13 | 13 | 13 | verified-org | report |
| `SchemaListView.row` | ORG-003/List | 4 | 4 | 4 | verified-org | report |
| `SchemaListView.rowHover` | ORG-003/List | 7 | 7 | 7 | verified-org | report |
| `SchemaRecordDetail.card` | ORG-001/Record | 10 | 10 | 10 | verified-org | report |
| `SchemaRecordDetail.fieldLabel` | ORG-001/Record | 5 | 5 | 5 | verified-org | off |
| `SchemaRecordDetail.fieldValue` | ORG-001/Record | 10 | 10 | 10 | verified-org | off |
| `SchemaRecordDetail.tabActive` | ORG-001/Record | 11 | 11 | 11 | verified-org | off |
| `Activity` | ORG-001/Activity | 5 | 5 | 5 | verified-org | off |
| `Activity.item` | ORG-001/Activity | 9 | 9 | 9 | verified-org | off |
| `Feed.item` | ORG-001/Feed | 10 | 10 | 10 | verified-org | off |
| `AnalyticsCanvas.reportHeadCell` | ORG-004/Report | 11 | 11 | 11 | verified-org | off |
| `AnalyticsCanvas.dashboardCard` | ORG-005/Dashboard | 8 | 8 | 8 | verified-org | off |

## Checkpoint (b) — tokens, replica parity and diff automation

### Token reconciliation applied

Applied from the org measurements via `npm run org:tokens -- --apply`:
- `--density-comfy-row-height`: `40px` → **`36.58px`**
- `--state-hover-bg`: `var(--color-surface-2)` (`#eef4ff`) → **`#f3f3f3`**
- `--surface-container-1`, `--header-bg`, `--header-detail-bg`: confirmed and marked `verified-org`.

Added org-measured tokens used by the replica bindings (all `verified-org`):
`--org-record-title-ink` `#03234d`, `--org-record-title-line-height` `35px`, `--org-field-label-line-height` `15px`, `--org-record-card-radius` `20px`, `--org-table-font-size` `13px`, `--org-table-line-height` `19.5px`, `--org-table-head-height` `32px`, `--org-row-hover-ink` `#000000`, `--org-page-header-height` `152px`, `--org-page-header-primary-height` `48px`, `--org-page-header-secondary-height` `72px`.

Final `npm run org:tokens`:
- `MATCH`: `--header-bg`, `--header-detail-bg`, `--density-comfy-row-height`, `--state-hover-bg`, `--surface-container-1`.
- `REVIEW`: `--shadow-1` only. **Left unchanged per ruling.** Org measures `none`;
  our value is the SLDS-doc alias `--shadow-card` = `0 0 2px 0 #18181814, 0 2px 4px 1px #18181828`
  (tokens.csv source `verified-slds-doc`, notes `Alias generated SLDS shadow-1`).
- Confirmed changed: 0; conflicts: 0; candidate tokens: `86 -> 86`.

### Replica bindings and measured parity

CSS is scoped to generated CRM shell pages (`[data-crm-page]`) in `src/styles/admin-theme.css`; the storefront and generic admin stories keep their existing layout.
- CRM page shell: sidebar hidden and main full-width so the content area matches the org's 1248px usable width; `.schema-datatable` side borders corrected to 2px so the table is 1244px.
- `PageHeader`: grid with 48px primary row + 72px secondary fields row, 152px block, `--header-detail-bg`, 4px radius, 16px padding; title 28px/35px regular in `--org-record-title-ink`; labels 12px/15px; all via tokens.
- `SchemaRecordDetail.card`: 0 padding, transparent top border, 20px radius, no bottom margin.
- List view: table white, 1px `--color-disabled-line` bottom border, 13px/19.5px type; head 32px, `--color-bg` background, `--color-ink-muted` 600-weight text; body rows `--density-comfy-row-height` (36.58px) with no bottom border; 8px cell padding; hover background `--state-hover-bg` and `--org-row-hover-ink`.

`npx playwright test tests/e2e/org-parity.spec.js tests/e2e/org-extract.spec.js` — **5 passed**:
- **Desktop 1280x800:** `crm-account-detail--details` and `crm-orders-list--default` report **zero mismatches**.
- **Mobile 390x844 (reported, never blocking):** 9 differences remain — Account PageHeader border-radius 0 vs 4px; Orders list row height 289 vs 201.5px, row bottom-border color, and 6 row-hover background/color/padding values.

### Automation change (auditable gate adjustment)

The list can never match as a whole table because the live org has 1 order row and the org table element excludes its sticky header from its own box, while the replica has 8 fixture rows. Rather than hide rows or fake a match (forbidden), the comparison was refined:
- `tools/org-extract/extract.mjs`: table landmarks are captured as a clip spanning the header row + first body row across the table width. The same code runs on org and replica. Non-table landmarks are unchanged.
- `scripts/visual-diff.mjs`: on any `SIZE` failure it now prints `org(expected) WxH replica(actual) WxH`.
- Reason: removes the row-count artifact while still comparing the real header and first-row geometry/styles; the gate is narrower, not loosened.

### Final `npm run org:diff` (after automation change)

- Replica extractor: `132 values, problems=0`.
- **SchemaListView desktop:** `OK 1.76% best none` (normalised header+first-row pair, both 1244x70); `visual-ratchet.csv` now records `SchemaListView,1280x800,1.76,2027-01-01`.
- **PageHeader desktop:** `SIZE org(expected) 1248x152 replica(actual) 1248x153` — **1px screenshot rounding** from the fractional replica y-position, not a style defect; left un-hacked per ruling.
- **Mobile:** PageHeader SIZE `358x181` vs `358x153`; SchemaListView SIZE `372x323` vs `354x201` (mobile report-only).
- `Activity` and `PathBar` are `UNBUILT` (gates off/no replica diff image).
- `pairs=4 failed=1` (desktop PageHeader only).

## Q2 ORG evidence — Analytics API configuration (sanitized)

Report `Orders by Status`: SUMMARY, type Orders/OrderList, columns `ORDER_NUMBER`, `ACCOUNT_NAME`, `ORDER_TOTAL_AMOUNT`, grouping down `ORDER_STATUS` (Asc), aggregate `RowCount`, no filters.
Dashboard `Orders Overview`: one Bar component, source report `Orders by Status`, aggregation `RowCount`, grouping `ORDER_STATUS`, no filters, 12-column layout with a 4x8 widget. Raw configuration (record/folder IDs) stays only in the private Drive inbox (`q2-analytics-config.json`), per coordinator ruling.

## Parking inventory

- **Branch work:** `feat/org-extract` — checkpoint (a) `13d29ddd4d24f051c198d0a31aed9e9eb206a63c` plus checkpoint (b) commit (reported in the Drive result).
- **Reports:** `templates/extraction-report.md`, `runs/org-extract/report.md` in the branch.
- **Raw Q2 config:** private Drive inbox `q2-analytics-config.json`; sanitized facts above in the public report.
- **Internal runbook v15:** private tracker `aispanda/abc-med-tracker` at `design/REPLICATION-RUNBOOK-v15.md`, commit `2f58ded6e130cff9f2d37da64948cc7cf14baacc` (never in preview).
- **Other internal design files:** private tracker `design/` commits `774ee7f` (review bundle), `0932eb6` (sources), `d35df81` (Duet reply), `b2c685c` (handover/prompt).
- **Private session material (never committed):** outside every repo in a 0700 private folder — `state.json`, `records.json`, `cookie-collector.py`; path disclosed in the Drive result only.
- **Screenshot library (relative):** org `salesforce-reference/ORG-001/page/desktop/2027-01-01__org__Record__1280x800.png` and `salesforce-reference/ORG-003/page/desktop/2027-01-01__org__List__1280x800.png`; replica after-fix `playwright/account-detail/page/desktop/2027-01-01__pr41__crm-account-detail--details__1280x800.png` and `playwright/orders-list/page/desktop/2027-01-01__pr41__crm-orders-list--default__1280x800.png`; pre-fix findings preserved under `diff/before/`.
- **Local working tree:** temporary worktree outside every repo; all branch work above is committed and pushed.

## Verification (final tree)

- `npm run check:all` — exit 0 (26 checks); `PASS REG-PAR parts=23 verified-org=22 block=0 report=9 measurements=334`; `PASS check-tokens tokens=143 findings=0 deferred_wave2=73`; `PASS REG-SHOT shots=0 evidence=9 screens=32 orphans=0 library_unchecked=0`.
- `npm run test:generator` — exit 0, 57 tests, 57 pass.
- `npx playwright test tests/e2e/org-parity.spec.js tests/e2e/org-extract.spec.js` — 5 passed; desktop zero mismatches.
- Generator checks (pinned upstream source extracted locally at `2f497589a7ea6b82a0885454006fff5e20909773`) — exit 0 for generate, components, screen-catalog, SEO, ui-copy and CRM-shell checks.
- `npm run build-storybook` — exit 0.
- `npm run org:tokens` — exit 0; 5 MATCH, 1 REVIEW (`--shadow-1`), 0 CHANGED/CONFLICT.
- `node tools/org-extract/extract.mjs --side org` — exit 1 only for parked `PageHeader.icon`; 334 values, 2 GAP lines.
- `npm run org:diff` — replica exit 0 (132 values, 0 problems); visual-diff exit 1 with `pairs=4 failed=1` (desktop PageHeader 1px rounding); SchemaListView desktop 1.76% OK.


## Checkpoint (c) — owner-gate side-by-side evidence (desktop 1280x800)

Pair 1 — **Account record detail page**:
- Org: `salesforce-reference/ORG-001/page/desktop/2027-01-01__org__Record__1280x800.png` — 1280x800, 107,285 bytes, sha256 `93b6e7aa0dfe099ccf448adb54584faa89988fbfd05267ce70fec01bb46addfb` (Details tab active; sample Task visible in Activity).
- Replica after fix: `playwright/account-detail/page/desktop/2027-01-01__pr41__crm-account-detail--details__1280x800.png` — 1280x800, 74,028 bytes, sha256 `c9ff29cc1bbd54f9b399e394f55a731750a29498d12d49bc17737b94632da216`.
- Pre-fix finding preserved: `diff/before/pre-fix__account-detail__crm-account-detail--details__1280x800.png`.

Pair 2 — **Orders list view**:
- Org: `salesforce-reference/ORG-003/page/desktop/2027-01-01__org__List__1280x800.png` — 1280x800, 47,604 bytes, sha256 `8f61b55722d02edb42dda80944b99e0f3db19dced296e7d87863d44d2f591df1`.
- Replica after fix: `playwright/orders-list/page/desktop/2027-01-01__pr41__crm-orders-list--default__1280x800.png` — 1280x800, 96,895 bytes, sha256 `c69a13ac1f1009ea0533b5012007991ab71ececae6389749e7c7b07624250d1d`.
- Pre-fix finding preserved: `diff/before/pre-fix__orders-list__crm-orders-list--default__1280x800.png`.

All pair captures are viewport-sized 1280x800; the screen folders contain only capture files (no index/clutter). The parking inventory above covers every work product; absolute library and private-folder paths are in the Drive result only.

## RECOMMENDATION

Proceed to the owner gate using the desktop Account record and Orders list pair, then stop polishing the vertical layout. Evidence: desktop org-parity reports zero mismatches, token reconciliation has no CHANGED/CONFLICT rows, and the normalised list diff is 1.76%. This unblocks owner visual sign-off on both priority surfaces. Cost: one short owner review; mobile retains non-blocking differences.

**WASTE:** Further CSS or tooling effort to turn the PageHeader 152-vs-153 px screenshot rounding green, or to force whole-table parity instead of the normalised header+first-row comparison, would not fix a real style defect.
