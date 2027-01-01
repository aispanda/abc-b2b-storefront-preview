# Extraction report — ORGFARM slice 1 (patch revision 2)

- **Task:** `apply-extraction-patch-rev2-and-org-run`
- **Branch:** `feat/org-extract` (from preview `b834f6f`)
- **Procedure:** coordinator-approved extraction procedure; Q1 viewport decision set to **BOTH** (1280x800 desktop + 390x844 mobile; mobile reported, never blocking).
- **Patch:** `extraction-preview.patch` REVISION 2 (78,287 bytes) applied cleanly to `b834f6f`; revision 1 was not used.
- **Patch's own check:** `tools/org-extract/check.mjs` is **not present in revision 2** (only `extract.mjs` and `lib.mjs` are in the patch). The patch's actual seeded checker, `node scripts/check-parity.mjs --seeded`, was run instead and reported `PASS seeded REG-PAR caught=7/7 clean=0`.

## Summary of results

- **Org extractor (`--side org`):** exit `1` because of missing parts; **measured 280 / 344** expected property values across both viewports; **missing 64** values from **5 parked parts** (10 `GAP` lines = 5 parts × 2 viewports); **unstable: 0 reported** (the revision-2 tool has no separate unstable counter; captures containing missing parts exhausted the 30s settle timeout, all other captures settled with two identical measurements).
- **Verified parts:** 18 of 23 `status=verified-org`; 5 remain `candidate` (parked, below). Gate counts unchanged: `report=9`, `block=0`, `off=14`.
- **Replica extractor (`--side replica`):** exit `0`; `ORG-001/Record` 5/5 parts (35 values) and `ORG-003/List` 4/4 parts (31 values) at each viewport; total **132 values**, **problems=0**.
- **Pixel check (`npm run org:diff`):** exit `1`; `pairs=4 failed=2`; **SIZE** on `PageHeader` and `SchemaListView` at 1280x800 (blocking) and at 390x844 (printed, non-blocking); `PathBar` is `UNBUILT` at both viewports because its gate is `off` and no replica diff image is made. No pixel percentage was produced for the SIZE pairs.
- **Token reconciliation (`npm run org:tokens`, report only, not applied):** `CONFIRMED=3`, `CHANGED=2`, `REVIEW=1`, `LOCKED=0`, `CONFLICT=0`; candidate tokens `91 -> 86`. `CHANGED`: `--density-comfy-row-height` 40px→36.58px, `--state-hover-bg` #eef4ff→#f3f3f3. `REVIEW`: `--shadow-1` org `none`. No token rows were modified in this branch.

## Per-part extractor counts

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
| `PathBar.complete` | ORG-002/Record | 3 | 0 | 0 | candidate | off |
| `PathBar.incomplete` | ORG-002/Record | 3 | 3 | 3 | verified-org | off |
| `SchemaListView` | ORG-003/List | 7 | 7 | 7 | verified-org | report |
| `SchemaListView.headCell` | ORG-003/List | 13 | 13 | 13 | verified-org | report |
| `SchemaListView.row` | ORG-003/List | 4 | 4 | 4 | verified-org | report |
| `SchemaListView.rowHover` | ORG-003/List | 7 | 7 | 7 | verified-org | report |
| `SchemaRecordDetail.card` | ORG-001/Record | 10 | 10 | 10 | verified-org | report |
| `SchemaRecordDetail.fieldLabel` | ORG-001/Record | 5 | 5 | 5 | verified-org | off |
| `SchemaRecordDetail.fieldValue` | ORG-001/Record | 10 | 10 | 10 | verified-org | off |
| `SchemaRecordDetail.tabActive` | ORG-001/Record | 11 | 11 | 11 | verified-org | off |
| `Activity` | ORG-001/Activity | 5 | 0 | 0 | candidate | off |
| `Activity.item` | ORG-001/Activity | 9 | 0 | 0 | candidate | off |
| `Feed.item` | ORG-001/Feed | 10 | 0 | 0 | candidate | off |
| `AnalyticsCanvas.reportHeadCell` | ORG-004/Report | 11 | 11 | 11 | verified-org | off |
| `AnalyticsCanvas.dashboardCard` | ORG-005/Dashboard | 8 | 8 | 8 | verified-org | off |

Measured totals: 280 rows in `fixtures/registers/org-measurements.csv` (140 per viewport). Missing totals: 64 prop-values (32 per viewport).

## Selector and capture corrections made from the live org DOM

- `ORG-001/Record`: `activate` set to the **Details** tab (`role=tab[name="Details"]`) so `SchemaRecordDetail.fieldLabel` and `SchemaRecordDetail.fieldValue` measure the record-detail fields (the default Related landing tab has no `.slds-form-element__label`/`.slds-form-element__static` nodes).
- `SchemaListView.headCell`: org selector corrected to `table.slds-table thead th lightning-primitive-header-factory` (the visible header renderer lives inside the `th`; the `th` itself is zero-height under SLDS 2).
- `ORG-004/Report`: frame selector corrected to `iframe#waveApexPage`; `AnalyticsCanvas.reportHeadCell` corrected to `table.data-grid-table th.data-grid-header-cell`.
- `ORG-005/Dashboard`: frame selector corrected to `iframe#waveApexPage`; `AnalyticsCanvas.dashboardCard` corrected to `article.dashGridItem` (the `.widget` wrapper contains it).
- All remaining verified selectors matched the live org as supplied in revision 2.

## Parked parts (X7)

These 5 parts are parked as `status=candidate`; no values are fabricated and their gates remain as supplied (`PageHeader.icon` report; the other four are `off`):

1. `PageHeader.icon` — the Account header renders a slotted `force-social-record-avatar-wrapper` / `force-record-avatar` component, not the candidate `.slds-icon-standard-account` element; no equivalent computed-style icon node was available to map to `--obj-account`.
2. `PathBar.complete` — the sample Opportunity is at the first stage (`Prospecting`); the active path renders no `slds-is-complete` step (all later steps are `slds-is-incomplete`).
3. `Activity` — the Account Activity tab renders no `.slds-timeline` element (no activities on the sample Account).
4. `Activity.item` — no `.slds-timeline__item_expandable` items render (same empty activity state).
5. `Feed.item` — the Account Chatter feed has no `.slds-feed__item` posts.

## Replica and visual diff details

- Replica measured stories: `crm-account-detail--details` (5 gate-enabled parts) and `crm-orders-list--default` (4 gate-enabled parts), at both viewports.
- Diff landmark images: `org` and `replica` under `diff/{org,replica}/{1280x800,390x844}/`; no `result` image was written because both paired landmarks hit `SIZE` before pixel comparison.
- `visual-ratchet.csv` remains header-only (no completed pixel pair).
- The replication fixes for the two SIZE landmarks are not part of this extraction-only branch; they are reported as open differences for coordinator review.

## ORG evidence — Q2 Analytics API configuration (captured via authenticated Analytics API `describe`)

The report and dashboard were created in ORGFARM per owner decision Q2 (16:55 EST). Their driving definitions were captured from the live Analytics API describe responses; IDs/owner/folder coordinates are omitted from this public-repo report.

```json
{
  "report": {
    "name": "Orders by Status",
    "reportFormat": "SUMMARY",
    "reportType": {
      "label": "Orders",
      "type": "OrderList"
    },
    "detailColumns": [
      "ORDER_NUMBER",
      "ACCOUNT_NAME",
      "ORDER_TOTAL_AMOUNT"
    ],
    "groupingsDown": [
      {
        "dateGranularity": "None",
        "name": "ORDER_STATUS",
        "sortAggregate": null,
        "sortOrder": "Asc"
      }
    ],
    "groupingsAcross": [],
    "aggregates": [
      "RowCount"
    ],
    "reportFilters": [],
    "standardFilters": null,
    "standardDateFilter": {
      "column": "ORDER_EFFECTIVE_DATE",
      "durationValue": "CUSTOM",
      "endDate": null,
      "startDate": null
    },
    "sortBy": [],
    "chart": null,
    "dashboardSetting": null
  },
  "dashboard": {
    "name": "Orders Overview",
    "dashboardType": "SpecifiedUser",
    "chartTheme": "light",
    "colorPalette": "unity",
    "filters": [],
    "layout": {
      "numColumns": 12,
      "rowHeight": 36,
      "components": [
        {
          "colspan": 4,
          "column": 0,
          "row": 0,
          "rowspan": 8
        }
      ]
    },
    "components": [
      {
        "aggregates": [
          {
            "name": "RowCount"
          }
        ],
        "componentFilters": [],
        "filterColumns": [],
        "groupings": [
          {
            "inheritedReportSort": null,
            "name": "ORDER_STATUS",
            "sortAggregate": null,
            "sortOrder": "Asc"
          }
        ],
        "ignoreDashboardFilters": false,
        "maxRows": null,
        "reportFormat": "SUMMARY",
        "useReportChart": false,
        "visualizationType": "Bar",
        "visualizationProperties": {
          "axisRange": {
            "max": null,
            "min": null,
            "rangeType": "auto"
          },
          "decimalPrecision": -1,
          "displayUnits": "auto",
          "groupByType": "none",
          "legendPosition": "Bottom",
          "referenceLineColors": [],
          "referenceLineValues": [],
          "showChatterPhotos": false
        },
        "type": "Report",
        "header": "Orders by Status",
        "sourceReport": "Orders by Status"
      }
    ]
  }
}
```

## Files landed in the branch

- `fixtures/registers/org-captures.csv` (8 rows; frame fixes for ORG-004/005, Details activation for ORG-001/Record)
- `fixtures/registers/selectors.csv` (23 rows; 4 selector corrections as above; 18 verified-org, 5 candidate)
- `fixtures/registers/org-measurements.csv` (280 measured property rows)
- `fixtures/registers/visual-ratchet.csv` (header only; no completed pixel pair)
- patch code, tests and template checks from `extraction-preview.patch` revision 2
- this report at `templates/extraction-report.md` (and mirrored at `runs/org-extract/report.md`)

## Verification commands (branch)

- `npm ci` — exit 0
- `node scripts/check-parity.mjs && node scripts/check-parity.mjs --seeded` — `PASS REG-PAR parts=23 verified-org=18 block=0 report=9 measurements=280`; `PASS seeded REG-PAR caught=7/7 clean=0`
- `npm run check:all` — exit 0 (26 checks; includes `check:parity`, `check:evidence`, `check:screenshots`)
- `npm run generate:check` — exit 0
- `npm test` — exit 0 (219 passed)
- `npm run test:automation-v2` — exit 0 (`stories=694 contractStories=666 additionalStories=28 errors=0`, seeds 40 caught, artifact failures 0)
- `npm run build-storybook` — exit 0
- `npm run org:extract -- --side org` — exit 1 (10 GAP lines; see table above)
- `npm run org:diff` (`--side replica` + visual-diff) — replica exit 0; visual-diff exit 1 (4 pairs, 2 desktop SIZE failures)
