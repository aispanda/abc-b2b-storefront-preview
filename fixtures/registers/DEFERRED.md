# Deferred registers tracker

Priority now: `assets.csv` (checked by `scripts/check-registers.mjs`) and
`seo-metadata.csv` — all 30 screens, robots/canonical/title/OG/JSON-LD +
generated `public/sitemap.xml`/`public/robots.txt` (checked by
`scripts/check-seo.mjs`), and `sources.csv` — official Salesforce standards
(quantity/UoM/trash/cart) with topic/keywords/supports/implementationRule/
unknowns columns so AI can locate the rule before changing a component
(checked by `scripts/check-sources.mjs`, `npm run check:sources`).

Deferred, not yet registers of record:
- personas.csv — PER-GUEST, PER-BUYER
- fixtures-manifest.csv — 69 mock-BFF rows fixturePath|fixtureId|screenId|stateId|persona
- routes.csv — 16 Phase 1 routes, authMode, personas, SEO link
- icons: NOT a separate register — rows in assets.csv with type=icon
  (asset types: icon/product/category/hero/logo/placeholder)

Revisit after owner approves clickable MVP; do not treat drafts as source of truth.
