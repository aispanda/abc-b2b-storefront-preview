# Storefront pending measurement worknotes (preview side only)

Internal working notes for public Spanda tasks SPANDA-021..025. Public Spanda
tasks keep generic wording and contain no vendor names; this file stays on the
preview side.

**Measurement checklist:** [storefront-dxp-hook-checklist.csv](storefront-dxp-hook-checklist.csv)
(`fixtures/registers/storefront-dxp-hook-checklist.csv`) — 37 DXP styling hooks
recorded as the checklist of what to extract and measure from a live storefront's
branding stylesheets (`dxp-styling-hooks.min.css`, `dxp-slds-extension.min.css`)
when a live storefront arrives.

**Reference only:** the checklist contains hook names and reference tier labels
only. No published fallback value from the inventory has been imported into any
register; register values come only from live measurement. Published files tell
us what to measure, never the values; unknowns stay blank/unmeasured until the
live storefront is extracted.

| Task | Token | Candidate value | Page | Reason | Unlock condition |
|---|---|---|---|---|---|
| SPANDA-021 | `--spanda-badge-in-bg` | `#ebf7ee` | Product page and product cards | No badge element exists on CRM pages; storefront surface | A live storefront to measure against (use the 37-hook checklist) |
| SPANDA-022 | `--spanda-badge-out-bg` | `#fde8e8` | Product page and Cart page | No badge element exists on CRM pages; storefront surface | A live storefront to measure against (use the 37-hook checklist) |
| SPANDA-023 | `--spanda-warning-bg` | `#fef3e2` | Cart and Checkout pages | No warning or alert element exists on the measured CRM pages | A live storefront to measure against (use the 37-hook checklist) |
| SPANDA-024 | `--spanda-warning-ink` | `#7a4a00` | Cart and Checkout pages | No warning or alert element exists on the measured CRM pages | A live storefront to measure against (use the 37-hook checklist) |
| SPANDA-025 | `--spanda-accent-hover` | `#0168bd` | Product page (Add to Cart) and Checkout page (Place Order) | No filled brand button exists on the measured pages | A live storefront to measure against (use the 37-hook checklist) |

The 37 hooks in the checklist are the extraction/measurement checklist for all
five tasks; they are not values and must not be copied into `tokens.csv`, the
Spanda token source, or any other register from published sources.
