# Registers of record and deferred registers

Registers of record (checked, do not duplicate):
- `assets.csv` — ONE register for icons + images (`type` column; icons are
  assets, no separate icons.csv). Checked by `scripts/check-registers.mjs`.
- `patterns.csv` — one row per reusable consistency pattern (quantity
  stepper, remove-line, buy row, product card, filters, form, checkout,
  navigation/search, icon, SEO) linking screens/components/assets/sources
  to its checker rule. Checked by `scripts/check-csv-consistency.mjs`.
- `seo-metadata.csv` — all 30 screens; sitemap/robots generated from it,
  never hand-edited. Checked by `scripts/check-seo.mjs`.
- `sources.csv` — Salesforce + Baymard standards with topic/keywords/
  supports/implementationRule/unknowns so AI can locate the rule before
  changing a component. Checked by `scripts/check-sources.mjs`.
  Known gap: no SEO/WCAG/FLUX-licence source rows yet; two URLs also exist
  in the canonical spec-repo `docsources.csv` (quantity-rule object,
  cart page) — reconcile there, do not fork a third copy.
- `ui-copy.csv` — every mock label (key,text,notes, same schema as
  upstream); generated to `src/generated/ui-copy.json`, never hand-edit
  the JSON, no hardcoded labels in the mock. Checked by
  `scripts/check-ui-copy.mjs` (REG-COPY).
- `tokens.csv` — ONE design-token register (name,value,role,source,notes);
  merged with upstream SLDS/dxp layers into the single generated
  `src/styles/tokens.generated.css`. No second token CSS file; same value
  with a different role (muted vs disabled, card border vs disabled line)
  is a semantic variant kept as an alias, not a duplicate. Checked by
  `scripts/check-tokens.mjs` (REG-TOK).
- Fixtures manifest is JSON only (`fixtures-manifest.json` in phase1-data);
  no fixtures-manifest.csv duplicate, and it is not a showcase asset.

Deferred, not yet registers of record:
- personas-permissions — personas exist upstream; permissions deferred,
  blocked by Salesforce sandbox access (same tracker, dependency linked).
- routes.csv — 16 Phase 1 routes, authMode, personas, SEO link.
- navigation.csv, categories.csv, checker-rules.csv — Gemini P1 proposals;
  add only when scoped, reusing patterns.csv links, no duplicates.

Revisit after owner approves clickable MVP; do not treat drafts as source of truth.
