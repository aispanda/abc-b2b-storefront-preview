# Registers of record and deferred registers

Registers of record (checked, do not duplicate):
- `assets.csv` — ONE register for icons + images (`type` column; icons are
  assets, no separate icons.csv). 34 rows = 7 product + 27 icon; zero
  category/hero/logo/placeholder rows yet (specs exist in PAT-IMG-001).
  Icon rows are name-only (role, set, glyph, where used; no artwork fields,
  paths, hashes or generation prompts). Checked by
  `scripts/check-registers.mjs` (REG-AST + VQA-ICO incl. VQA-ICO-008 ICONS
  parity, VQA-ICO-009 no vendored artwork + VQA-IMG).
- `patterns.csv` — one row per reusable consistency pattern (quantity
  stepper, remove-line, buy row, product card, filters, form, checkout,
  navigation/search, icon, SEO, product-image) — 11 patterns incl.
  PAT-IMG-001 (WebP quality 82, 1344x1008, max 153600 bytes, prompt
  templates per asset type) linking screens/components/assets/sources
  to its checker rule. Checked by `scripts/check-csv-consistency.mjs`;
  PAT-IMG-001 spec/prompt templates also needle-checked by
  `scripts/check-registers.mjs`.
- `seo-metadata.csv` — 31 rows, all 30 screens (3 indexable); sitemap/robots generated from it,
  never hand-edited. Checked by `scripts/check-seo.mjs`.
- `sources.csv` — Salesforce, Baymard, Google Search Central, W3C and
  Black Forest Labs standards — 21 rows incl. SRC-SEO-001, SRC-SEO-002,
  SRC-WCAG-001, SRC-IMG-001 (FLUX.2 Klein 4B Apache-2.0, provenance
  limits in `unknowns`) with topic/keywords/supports/
  implementationRule/unknowns so AI can locate the rule before changing
  a component. Checked by `scripts/check-sources.mjs`. Two URLs
  (SRC-QTY-003, SRC-CART-001) may also exist in the canonical spec-repo
  `docsources.csv` — reconcile there, do not fork a third copy.
- `ui-copy.csv` — every mock + Storybook label — 219 keys
  (key,text,screenIds,componentIds,notes); generated to
  `src/generated/ui-copy.json`, never hand-edit the JSON, no hardcoded
  labels. Duplicate text governed by `ui-copy-duplicates-ask.md` /
  REG-COPY-013, never auto-merged. Checked by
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

## Wave 0 recorded legacy gaps (2027-01-01)

- Pre-Wave-0 storefront patterns PAT-QTY-001, PAT-REM-001, PAT-BUY-001, PAT-CARD-001,
  PAT-FLT-001, PAT-FORM-001, PAT-CHK-001, PAT-NAV-001, PAT-ICO-001, PAT-SEO-001 and
  PAT-IMG-001 predate the evidence register. They stay recorded as legacy gaps in
  `scripts/check-evidence.mjs` (`LEGACY_PATTERN_IDS`) instead of being silently waived or
  given invented evidence IDs. New Lightning shell patterns carry evidenceId/storyId from
  the Wave 0-E matrix; these 11 await a later evidence backfill.
- Wave 0-B candidate tokens not yet consumed by a shell are explicitly marked
  `unused pending Wave 2 shell` in `fixtures/registers/tokens.csv`; `scripts/check-tokens.mjs`
  reports them as `deferred_wave2` rather than silently dropping them.
