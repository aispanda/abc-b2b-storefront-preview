# Extraction report — ORGFARM slice 1 (patch revision 2)

- **Task:** `perfect-record-detail-and-list-view` — checkpoint (a) setup + org extraction
- **Branch:** `feat/org-extract` (from preview `b834f6f`)
- **Procedure:** coordinator-approved extraction procedure; Q1 viewport decision set to **BOTH** (1280x800 desktop + 390x844 mobile; mobile reported, never blocking).
- **Patch:** `extraction-preview.patch` REVISION 2 applied cleanly to `b834f6f`; revision 1 not used.
- **Patch's own check:** `tools/org-extract/check.mjs` is absent from revision 2; the seeded checker `node scripts/check-parity.mjs --seeded` passed 7/7, and `npm run check:parity` passes on this tree.

## Checkpoint (a) — sample-data enrichment and org extraction

Sample data added in ORGFARM only, under owner write authority:
- Opportunity advanced one stage from Prospecting to **Qualification** (StageName set via the org path action; org's second stage value).
- One Activity Task created on the sample Account: `Sample Task - Org Reference Capture` — created successfully; the Account Activity timeline now renders the item.
- One Chatter feed post created on the sample Account: `Sample Chatter post - Org Reference Capture` — shared successfully; the Account Chatter feed now contains it (plus the automatic Task feed item).
- No other objects or orgs were modified.

Org extractor result after enrichment (`node tools/org-extract/extract.mjs --side org`):
- **measured 334 / 344** expected property values; **missing 10** (5 props × 2 viewports) from **1 parked part**.
- **22 of 23 parts verified-org**; **1 candidate** (`PageHeader.icon`).
- **unstable: 0 reported** (revision-2 tool has no separate unstable counter; captures with all parts found settled with two identical measurements).
- **GAP lines: 2** — `PageHeader.icon` at 1280x800 and 390x844 only.
- Gate counts unchanged: `report=9`, `block=0`, `off=14`.

### Per-part extractor counts

Expected = properties per viewport from `selectors.csv`. Desktop = 1280x800, Mobile = 390x844.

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

### What the enrichment un-parked

- `PathBar.complete` — now measured at both viewports after the Opportunity moved to Qualification (first path step renders `slds-is-complete`).
- `Activity` and `Activity.item` — now measured at both viewports after the sample Task existed; `Activity` selector was corrected on the live DOM to `.skip-timeline-wrapper` (the candidate `.slds-timeline` container does not exist in the org Activity tab).
- `Feed.item` — now measured at both viewports after the sample Chatter post.

### Parked part (X7)

- `PageHeader.icon` (ORG-001/Record, both viewports): **genuinely parked**. The org Account header icon is a slotted `force-social-record-avatar-wrapper` containing `force-record-avatar` (with an inner `.record-avatar-container`), not the candidate `.slds-icon-standard-account` node. No selector was forced; the part remains `candidate` and no value is fabricated.

### Selector and capture corrections retained in this branch

- `ORG-001/Record`: `activate` set to the **Details** tab (`role=tab[name="Details"]`) so `SchemaRecordDetail.fieldLabel` and `fieldValue` measure record-detail fields.
- `SchemaListView.headCell`: `table.slds-table thead th lightning-primitive-header-factory`.
- `Activity`: `.skip-timeline-wrapper`.
- `ORG-004/Report` and `ORG-005/Dashboard`: frame selector `iframe#waveApexPage`; report header `table.data-grid-table th.data-grid-header-cell`; dashboard card `article.dashGridItem`.

### Org evidence — Q2 Analytics API configuration

Report `Orders by Status` (SUMMARY, Orders/OrderList; columns ORDER_NUMBER, ACCOUNT_NAME, ORDER_TOTAL_AMOUNT; grouping ORDER_STATUS Asc; aggregate RowCount; filters []) and dashboard `Orders Overview` (one Report component, Bar visualization, source report `Orders by Status`, grouping ORDER_STATUS, aggregate RowCount). The raw configuration with record/folder IDs is parked only in the private Drive inbox (`q2-analytics-config.json`); the public repo keeps the sanitised facts above, per coordinator ruling.

### Checkpoint status

- Checkpoint (a) lands the enrichment-driven **org-measurements.csv** rows (334), selector statuses (22 verified-org / 1 parked), and this report.
- Token application, layout/SIZE fixes, replica re-measure and side-by-side owner-gate evidence are **not** in this checkpoint; they follow in checkpoint (b) and (c) per the coordinator's split.
