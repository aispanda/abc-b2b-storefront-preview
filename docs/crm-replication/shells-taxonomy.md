# W0-E Shells Taxonomy, Patterns, Story Matrix

Local only. Locks: #0176d3/#0168bd never #066AFE; view-only; CSV flat + JSON nested, YAML generated; nothing hard-coded; no per-object components.

## Taxonomy: 7 primitives -> 12 plan shells
| Primitive | Shells/patterns | Register inputs | Evidence |
|---|---|---|---|
| AppShell | launcher, global search, nav, profile, density, toast/popover | navigation.json, ui-copy, tokens, assets | ORG-008, ORG-001 |
| PageHeader | page-header, highlights-panel | objects iconColor/highlightFields/listViews/actions | ORG-001..003 |
| PathBar | status-path | paths.json, statusPath, picklist values | ORG-002, ORG-007 |
| SchemaListView | list controls, bulk/inline placeholders | listViews, columns, filters, field-types | ORG-001 |
| SchemaRecordDetail | tabs, related-list, activity, accordion, empty/skeleton | page-layouts, tabs, relatedLists, sections | ORG-002..003 |
| SchemaRecordModal | modal-form | forms.json, field metadata, validation copy | ORG-006 |
| AnalyticsCanvas | report-table, chart-card, metric-card, dashboard-grid, progress | reports/dashboards/chart-types/widgets, KPI | ORG-004..005 |

Existing machinery retained: SchemaViews list/detail/related, admin-kit DataTable/Reference, AnalyticsDashboard/WidgetRenderer column chart. shadcn genuine gaps only, token-wrapped.

## Patterns fragment
`w0-e-patterns-fragment.csv`: 21 rows PAT-HDR-001/002, PATH, TAB, REL, ACT, LCH, SRCH, TOAST, MODAL, POP, ACC, PROG, MET, DASH, CHART, RPT, EMPTY, SKEL, EDIT, BULK (-001). Integrator merges into patterns.csv preserving existing 11 storefront patterns; add usedInScreens/componentIds/assetIds/sourceIds/ownerOverride at merge. Checker rules per row from contracts REG-EVID/TOK/OBJ/FIELD/LAYOUT/PATH/ACTION/RPT/WIDGET, each seeded.

## Story matrix
`w0-e-story-matrix.csv`: 160 generated story-state-viewport-density rows = 40 shell-states x 2 viewports (1280x800,390x844) x 2 densities (comfy,compact). Titles `CRM/<Shell>`, deterministic storyIds. States cover default/filtered/empty/loading/error, launcher/search, Path complete/current/future/guidance/no-path, tabs/related/activity, form validation/lookup/picklist, analytics filtered/drill-down. Generator expands from registers; hand-written stories only sample shells. Every story: evidenceId or gap, axe, keyboard, no clipped 390, visual diff threshold.

## Ownership / sequence
Wave2 one agent per primitive, disjoint files, fragment proposals only; integrator owns registers. Sample gate Account+Orders PageHeader/Highlights first, Rajeev approves, then Path/Tabs/Related/Activity, Launcher/Search/List, Feedback/Form, Analytics/HXL. Proof new object config-only zero JSX.

## Gaps
Evidence ORG-001..008 capture pending; exact tokens DevTools/SLDS source-tagged; chart shells 9/10 pending; HXL renderer subset; edit/bulk placeholders view-only; B2B storefront org not set up.
