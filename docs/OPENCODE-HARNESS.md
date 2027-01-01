# Executor harness and decisions packet

Read this first, in the existing executor thread only. Do not start a new
thread: context lives in the existing one. This packet is the scaling
contract for applying the proven slice framework to the remaining screens.
Nothing here authorizes a merge. Merge happens only after the full pipeline
passes, the bounded final check returns, and the owner confirms release.

## What is proven, what is not

- Slice: Category `SCR-013`, Product `SCR-015`, Cart `SCR-001`, inside a
  clickable 16-screen Phase 1 journey and a 30-screen catalog.
- Counts, units defined: 530 component-state previews + 136 page-state
  previews = 666 contract previews. Journey/interaction stories sit on top;
  the story index total moves as stories are added and the inventory
  baseline must move with it in the same commit. Previews are not user
  stories and not acceptance criteria.
- Framework verdict: continue with the framework; strengthen the harness
  before expanding all remaining screens. Journey correctness (below) is
  part of that strengthening, not optional polish.

## Registers: configure once, reuse everywhere

Everything visible is configured once in a register and reused. Changing a
value once changes it everywhere. No screen, component or story hard-codes a
label, colour, asset, pattern rule, commercial rule or SEO value.

| Register | Path | Holds |
| --- | --- | --- |
| UI copy | `fixtures/registers/ui-copy.csv` | every label/error/alert/disclaimer, `key,text,screenIds,componentIds,notes` |
| Tokens | `fixtures/registers/tokens.csv` | single token source; generated CSS, never hand-edited |
| Assets | `fixtures/registers/assets.csv` | one register, `type` field (icon/product/category/hero/logo/placeholder), image spec columns |
| Patterns | `fixtures/registers/patterns.csv` | one consistent representation per pattern, rule + checker + override |
| SEO | `fixtures/registers/seo-metadata.csv` | whole-site SEO per screen, generated robots/sitemap/llms |
| Sources | `fixtures/registers/sources.csv` | every discussed link, AI-locatable columns, mandatory unknowns |
| Commercial rules | `fixtures/registers/commercial-rules.json` | discount/tax/coupon rules as data, never JSX arithmetic |
| Deferred | `fixtures/registers/DEFERRED.md` | what is intentionally not built yet, kept current by checker |

Rules:

- Labels map to the actual component that uses them; screen is reached via
  the component mapping. Shared/global labels are reused, never copied per
  screen. Duplicate text, including case-insensitive duplicates, fails.
- Semantic variants are not duplicates. Same value, different role (for
  example emphasis levels) stays separate. When in doubt whether two rows
  are the same thing, stop and ask the owner; show findings before merging.
- Icons are assets in the one register, stored once, linked everywhere.
  There is no separate icons register and no fixtures-manifest register;
  fixtures stay JSON.
- Generated files are never hand-edited. Regenerate, then prove no drift
  with `npm run generate:check`.

## Storybook-first, no exceptions

- Every part of the site is a Storybook component. The site entry is a thin
  shell that defines zero components and renders the journey components.
- One component per UI concept, one JSX tree per component. No mock variant,
  no slice variant, no private helper copy of a shared component. Variants
  are props and states of the same component.
- Shared primitives already exist and must be reused: stock badge, quantity
  stepper, order summary, money formatter, product image, icon sprite.
  Search before creating; a second implementation of an existing concept
  is a defect, and the duplicate checker is seeded to catch it.
- Every new component ships with stories for its states, including empty,
  error, loading and unavailable where the screen contract defines them.

## Owner locks (do not relitigate)

- Primary blue `#0176d3` from the token source only.
- Category list: desktop two columns, lean cards, no wasted right-side
  whitespace.
- Product photos flush native 4:3, filling card width. No grey stage panel,
  no nested card-in-card, no padding/border inside the card. Never crop
  labels or packaging.
- Image spec, checker-enforced: WebP quality 82, source 1344x1008, max
  150KB, intrinsic display 800x600, generation prompt stored per asset in
  the register. Icons are SVG. Same product image reused across list,
  detail, cart, home and search; detail page may add a second view.
- Remove/trash only on cart, as a trash icon top-right of the line, with an
  accessible label and no visible remove word. Never on list or detail.
- Quantity: one elegant segmented stepper everywhere, manually editable,
  unit of measure clear, minus disabled at minimum, plus disabled at any
  maximum. Debounce is 250ms. Flush any pending quantity before navigation
  so checkout never shows a stale quantity; never remove the debounce.
  Typed values are validated against min/max/step, not only clamped.
- Category cards: name left, product count right, same line.
- Guest checkout is prominent. Billing-same-as-shipping is checked by
  default; unchecking reveals billing fields. Validation on blur, focus
  first error, preserve entered input. Purchase order number optional.
- Backend is a mock: Salesforce-shaped JSON served from the repo, same shape
  as the real objects so nothing is discarded when real JSON arrives. No
  backend and no security claims in this experiment. Product images live
  outside the commerce platform in production; repo storage for now.
- Personas already exist. Permissions work is deferred, blocked on sandbox
  access; do not invent permission behaviour.
- Whole-site SEO, not page-only: only home, category and product are
  indexable; search is noindex/follow; everything else noindex/nofollow.
  Price-missing product omits the offer; unavailable product is noindex.
  Production origin, server rendering and live-catalog sitemap are open
  owner items, not to be silently decided.

## Journey correctness, not only screen correctness

Screen-level checks passed while real journeys broke. Every scaling brief
must add journey tests for the flows it touches, at minimum:

- Change cart quantity, immediately check out: checkout shows the new
  quantity. Rapid multi-line edits all survive.
- Invalid increment (for example 3.5 with step 1) is rejected with a
  register-driven message, never silently accepted.
- Place an order, open it from confirmation and from orders: the same order
  identity and details everywhere. Two consecutive orders get distinct IDs.
  An unknown order ID shows an honest not-found state, never another
  order's details.
- Request quote does not navigate to checkout; it reaches an honest quote
  state.
- Commercial rules (discount, tax, coupon) come from the register; changing
  the register changes every total.
- Adding a story updates the inventory baseline in the same commit; a stale
  baseline is a failing gate, not a number to edit blindly. Reconcile the
  count by unit before changing it.

## Checkers and gates

Run all of them; a green subset proves nothing.

```sh
npm run check:all          # every register/pattern/duplicate/no-hardcode checker, each with seeded failures
npm run generate:check     # generated outputs match registers and upstream
npm run check:page-contracts
npm run test:generator     # unit, fixture, privacy, token tests
npm run test:automation-v2 # baseline inventory + seeded mutation diagnostics
npm run build-storybook
npm test                   # full pipeline including Playwright and axe
```

- Every checker ships seeded failures: a checker that cannot fail is not a
  checker. New rules get a seeded case in the same commit.
- Release checking includes acceptance criteria tests, not schema alone.
  Link existing stories, design and acceptance criteria before flagging an
  owner decision; do not create duplicate or conflicting stories.
- At least two data points per state/check where data drives the check.
  Sample data is realistic and robust, with attributes, visible in the
  reviewed output, not only in a fixture file.
- Playwright covers interactions and journeys; axe is not a conformance
  claim. Visual changes need screenshots and human review: automated
  reviewers miss visual errors.

## Skills the executor must apply

- Visual QA and design: owner overrides beat generic defaults from any
  source. Compare advice against what is built, keep the better, justify
  deviations. One consistent representation each for quantity, remove, buy,
  card, filters, form, checkout, navigation/search, icon and SEO patterns;
  variants only by state. No button text overflow, no nested panels.
- Realistic data: realistic names, SKUs, prices, stock, ratings and review
  counts, consistent fields on every card. States include available, out of
  stock and price-on-request. Images match the exact product, load, and
  carry correct alt text; eager loading only for the largest-contentful
  image.
- Sources: log every discussed link in the sources register with what it
  supports and what it does not prove. Do not present a convention as a
  platform prescription without a source.

## Scaling instructions

1. Start from the current branch head named in the brief. Verify the head
   and a clean tree before editing; report the exact commit you built on.
2. Apply the same registers, patterns, components and checkers to the
   remaining screens in parallel where independent. Replication is enforced
   by the harness, not by repeating manual work screen by screen.
3. Reuse first: existing component, pattern, label, token and asset before
   creating anything. New register rows only for genuinely new concepts.
   Phase 2 must gel with the existing design system: existing patterns
   first; shadcn only for genuine primitive gaps, wrapped in existing
   tokens/labels/icons and checker-gated (owner rule, 2027-01-01;
   see docs/checker-map-crm-phase2.md).
4. Human gate per slice: one sample reviewed and locked, then populate,
   bot-test, quick human look, frontier validation, human validates again.
5. Automated reviewers run in parallel on the pull request; the coordinator
   triages and dedupes. Agreement between reviewers marks a finding real;
   stale findings against old heads are identified as stale, not fixed
   twice.
6. Report with proof: commit, branch, pull request, gate commands with
   output, screenshots for visual change, and plainly what is not yet
   confirmed. Never report done from a summary; verify in the repo.
7. No merge, no deploy, no new thread, no new tool without the owner naming
   the gap it fills and what it replaces.

## Open items the executor must not silently decide

- Five empty acceptance-criteria IDs, purchase-order-only versus card
  endpoint, orders endpoint, reorder phase, auth mechanism, pricing/stock
  exposure in llms, and two screen IDs pending owner direction.
- Sandbox verification: unit of measure, stock, order summary, guest
  pricebook and buyer-group behaviour.
- Source-register deduplication against the canonical upstream register,
  accessibility standard version rationale, and image checkpoint provenance.
- Route/state registry and synthetic data adapter proposals from the final
  check: aligned with the configurable direction, but proposals until the
  owner adopts them.
