# Deferred registers tracker

Priority now: `assets.csv` only (checked by `scripts/check-registers.mjs`).

Deferred, not yet registers of record:
- seo.csv — 16 Phase 1 screens, robots/canonical/title/OG/JSON-LD
- personas.csv — PER-GUEST, PER-BUYER
- fixtures-manifest.csv — 69 mock-BFF rows fixturePath|fixtureId|screenId|stateId|persona
- routes.csv — 16 Phase 1 routes, authMode, personas, SEO link
- icons: NOT a separate register — rows in assets.csv with type=icon
  (asset types: icon/product/category/hero/logo/placeholder)

Revisit after owner approves clickable MVP; do not treat drafts as source of truth.
