# Checker map — B2B Commerce → CRM / Phase 2

Consistency gate (owner 2027-01-01): same tokens, design system,
Storybook components, labels, assets, duplicate checks everywhere;
change once in component/register, updates everywhere.

## Existing checkers reused as-is (check:all, normal+seeded)
baymard, buy-row, cart-controls, cart-layout, commercial-rules,
csv-consistency, duplicate-components, home-category, nested,
no-hardcode, order-quote, page-contracts, registers, seo, sources,
storybook-patterns, tokens, ui-copy — storefront rules; CRM/admin
code is inside their scan scope where noted below.

## Adapted for CRM/admin
- check-ui-copy (REG-COPY): scans admin code, objects-schema.json,
  admin records register; duplicate text must reuse existing key
  or go on ask list; apiName exempt (data).
- check-no-hardcode (REG-HARD): admin labels/hex must come from
  ui-copy/tokens; zero hex in admin code enforced by scan + audit.
- check-tokens: tokens.generated.css single source; admin theme
  maps shadcn vars to token vars only.
- check-duplicate-components: one generic SchemaListView +
  SchemaRecordDetail; no per-object views.
- privacy test: banned-substring scan incl vendored kit.

## CRM object checkers (check-objects, seeded proof in check:all)
- REG-OBJ-001 label/icon/lookup references resolve.
- REG-OBJ-002 referential integrity across every lookup.
- REG-OBJ-003 zero object-specific view components.
- REG-OBJ-004 view-only: list+show, rowClick show, ReferenceField
  link show, write methods throw READ_ONLY_MODE.
- REG-OBJ-005 keyboard-openable record links (Grok F1, PR34).
- REG-OBJ-006 schema searchFields/apiName/idField honored (F4, PR34).
- REG-OBJ-007 order account/contact/address link integrity (F2, PR34);
  null order account fails (Grok N12).
- REG-OBJ-008 admin contacts agree with populated storefront profile
  fixtures — email/phone/account (Grok N3). Lookup titleField and
  orphan record collections fail REG-OBJ-005/001 (N11/N12). Explicit
  schema highlightFields + searchPlaceholderKey are reference-checked
  (N13/N10).
- REG-MOB-001..004 (check-mobile-tables, seeded) + admin-mobile.spec.js
  gate mobile 390px list and related-list tables: stacked labelled cells,
  no clipped columns, no hidden horizontal scroll, accessible hidden
  header row, and no page-level overflow.

## Expansion rule
New CRM/Phase 2 object = objects-schema.json entry + records in
admin-records.json + ui-copy/assets rows only. Generic loader and
views stay untouched. Duplicate-pattern audit before any new
pattern; add patterns.csv row first. Storybook baseline updated
per new story. Each new checker ships with seeded proof.

## Design-system fit rule (owner, 2027-01-01)

Phase 2 must gel with the existing storefront design system. Existing
Phase 1 patterns, components, tokens, labels and icons come first;
shadcn is not adopted wholesale and is used only for a genuine
primitive gap the existing patterns cannot cover. Any shadcn-derived
piece is wrapped in the existing tokens/labels/icons (no shadcn
palette, type or spacing leaking in), gets a patterns.csv row, and
must pass the same duplicate/hardcode/token/ui-copy checkers before
use. If an existing pattern already does the job, adding the shadcn
equivalent is a duplicate-pattern defect.
