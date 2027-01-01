# Checker map — B2B Commerce → CRM / Phase 2

Consistency gate (owner 2027-01-01): same tokens, design system,
Storybook components, labels, assets, duplicate checks everywhere;
change once in component/register, updates everywhere.

## Existing checkers reused as-is (check:all, 19 scripts, normal+seeded)
baymard, buy-row, cart-controls, cart-layout, commercial-rules,
csv-consistency, duplicate-components, home-category, nested,
no-hardcode, order-quote, page-contracts, registers, seo, sources,
storybook-patterns, tokens, ui-copy — storefront rules; CRM/admin
code is inside their scan scope where noted below.

## Adapted for CRM/admin
- check-ui-copy (REG-COPY): scans src/admin.jsx, objects-schema.json,
  admin-records derivations; duplicate text must reuse existing key
  (e.g. mock.common.city) or go on ask list; apiName exempt (data).
- check-no-hardcode (REG-HARD): admin labels/hex must come from
  ui-copy/tokens; zero hex in admin code enforced by scan + audit.
- check-tokens: tokens.generated.css single source; admin-theme.css
  maps shadcn vars to token vars only.
- check-duplicate-components: one generic SchemaListView +
  SchemaRecordDetail; no per-object views.
- privacy.test.mjs: banned-substring scan incl vendored kit
  (false positive fixed in code, scanner untouched).

## New for CRM
- check-objects (REG-OBJ-001 refs resolve label/icon/lookup,
  002 referential integrity, 003 zero object-specific views,
  004 view-only list+show/rowClick/ReferenceField link/write
  methods throw). Seeded: 9 findings. Wired into check:all.

## Needed next (Phase 2 build)
- REG-OBJ-005 keyboard-openable record links (Grok F1).
- REG-OBJ-006 schema fields honored: searchFields/apiName/idField
  actually used by engine/provider (Grok F4).
- REG-OBJ-007 order→account/contact/address link integrity (F2),
  only where source data honestly links.
- Duplicate-pattern audit for new Phase2 objects (quotes etc):
  reuse patterns.csv entries, add pattern row before new pattern.
- Storybook baseline update per new story (automation-v2 hash pin).
Each new checker ships with --seeded proof in check:all.
