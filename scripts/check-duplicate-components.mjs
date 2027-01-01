// REG-DUP checker (owner 2026-12-31: everything built from Storybook;
// mock must reuse Storybook components, no duplicate implementations).
//
// AUDIT 2026-12-31 — 13 duplicates, ALL FIXED, zero exemptions:
//  Primitives: StockBadge, QtyStepper shared (QuantitySelector now
//   composes QtyStepper too — no third stepper).
//  Compositions (11): Card/Filters/Listing/Field/App/ProductPage/
//   Checkout/AuthPage/ProfilePage/AddressesPage/AddressForm moved to
//   src/components/StorefrontJourney.jsx (Storybook library, stories in
//   src/stories/StorefrontJourney.stories.jsx); SliceProductCard and
//   SliceFilters deleted — slice previews render ProductCard/Filters
//   variant="slice". src/mock-site.jsx is a thin entry defining NO
//   components. Generic ScreenNode/StorefrontPage remain CSV-contract
//   state previews, not second interactive implementations.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');

export const EXEMPTIONS = {};
const SHARED = ['StockBadge', 'QtyStepper', 'ProductImage', 'Icon'];
// Indented/nested defs count too (Grok PR28 M1: anchoring at column 0
// let an indented duplicate pass). Element-type aliases
// (const Wrap = slice ? 'form' : 'aside') do not match: a component
// def needs a function/arrow/memo/forwardRef body.
const defs = (src) => [...src.matchAll(/(?:^|[;{}])\s*(?:export (?:default )?)?(?:async )?function ([A-Z][A-Za-z0-9]*)\s*\(/gm),
  ...src.matchAll(/(?:^|[;{}])\s*(?:export )?(?:const|let|var) ([A-Z][A-Za-z0-9]*)\s*=\s*(?:\(|function|(?:React\.)?(?:memo|forwardRef)\()/gm)].map((m) => m[1]);

export function checkDuplicateComponents({ mock, components, journeyStories = '', exemptions = EXEMPTIONS }) {
  const f = [];
  const mockDefs = defs(mock);
  const compDefs = Object.fromEntries(Object.entries(components).map(([file, src]) => [file, defs(src)]));
  const allComp = Object.values(compDefs).flat();
  const journey = components['src/components/StorefrontJourney.jsx'] || '';
  // 001 same name defined in mock and components (or twice in components)
  for (const name of mockDefs)
    if (allComp.includes(name)) f.push(`REG-DUP-001 ${name} defined in mock-site.jsx and src/components/ (import the shared component)`);
  for (const name of new Set(allComp))
    if (allComp.filter((x) => x === name).length > 1) f.push(`REG-DUP-001 ${name} defined more than once in src/components/`);
  // 002 mock defines ANY component / exemption exists (zero exemptions)
  for (const name of mockDefs)
    f.push(`REG-DUP-002 mock-site.jsx defines component ${name}; move it to src/components/ (Storybook) and import it`);
  for (const name of Object.keys(exemptions))
    f.push(`REG-DUP-002 duplicate-component exemption ${name} not allowed (all 13 fixed, zero exemptions)`);
  // 003 journey components exported + storied; slice dupes gone.
  // The expected set is DERIVED from StorefrontJourney.jsx exports,
  // not a hardcoded list (Grok PR28 M1: the old 11-name list silently
  // exempted the 12th export, QuotePanel). Every Capitalized def in
  // the journey file must be exported, and every exported component
  // must have a story rendering it — a new component cannot slip in
  // unexported or unstoried.
  const exportBlock = journey.match(/export \{([^}]*)\}/s)?.[1] || '';
  const exported = exportBlock.split(',').map((s) => s.trim()).filter(Boolean)
    .map((s) => { const [local, alias] = s.split(/\s+as\s+/); return { local: local.trim(), name: (alias || local).trim() }; })
    .filter(({ name }) => /^[A-Z]/.test(name));
  if (!exported.length)
    f.push('REG-DUP-003 StorefrontJourney.jsx exports no components (export block missing/empty)');
  for (const name of new Set(defs(journey)))
    if (!exported.some((e) => e.local === name))
      f.push(`REG-DUP-003 journey component ${name} defined in StorefrontJourney.jsx but not exported (export + story it, or delete it)`);
  for (const { name } of exported)
    if (journeyStories && !journeyStories.includes(`<${name}`))
      f.push(`REG-DUP-003 journey component ${name} has no Storybook story rendering it`);
  const allSrc = mock + Object.values(components).join('\n');
  for (const gone of ['SliceProductCard', 'SliceFilters'])
    if (new RegExp(`(?:function|const) ${gone}\\b`).test(allSrc))
      f.push(`REG-DUP-003 duplicate ${gone} reappeared (use ProductCard/Filters variant="slice")`);
  if ((journey.match(/variant === 'slice'/g) || []).length < 2)
    f.push('REG-DUP-003 ProductCard/Filters slice variant missing');
  // 006 no private variant bodies / duplicated helpers (Gemini P1):
  // Slice*/*SliceVariant helper components, local money()/toFixed(2)
  // outside src/lib/format.js, ms-tot summary markup outside OrderSummary.
  for (const [file, src] of Object.entries(components)) {
    for (const name of defs(src))
      if (/^Slice[A-Z]/.test(name) || /SliceVariant$/.test(name))
        f.push(`REG-DUP-006 private variant-body helper ${name} in ${file}; collapse into one prop-driven JSX tree`);
    if (/(?:const|function) money\b/.test(src) || /\.toFixed\(2\)/.test(src))
      f.push(`REG-DUP-006 local money formatter in ${file}; import formatMoney from src/lib/format.js`);
    if (!file.endsWith('OrderSummary.jsx') && /className=\{?["'`]ms-tot/.test(src))
      f.push(`REG-DUP-006 order-summary ms-tot markup duplicated in ${file}; use <OrderSummary>`);
  }
  if (!/from '.\/OrderSummary\.jsx'/.test(journey) || (journey.match(/<OrderSummary/g) || []).length < 3)
    f.push('REG-DUP-006 StorefrontJourney must reuse <OrderSummary> in cart/checkout/order-detail');
  // 004 shared primitive re-implemented (markup signatures) — mock AND
  // every component file, not mock only (Grok PR28 M1). Owner files
  // exempt for their own markup; passing a stepper className/size to
  // <QtyStepper> is composition, so the stepper signature only fires
  // in a file that does not render <QtyStepper>.
  const badgeMarkup = /slice-product-badge|ms-badge[^>]*>\s*(<Icon[^>]*>\s*)?\{copy\('mock\.common\.(inStock|outOfStock|priceOnRequest)'/;
  const stepperMarkup = /className=\{?["'`][^"'`]*\b(?:ms-stepper|slice-stepper|quantity-stepper)\b/;
  for (const [file, src] of [['src/mock-site.jsx', mock], ...Object.entries(components)]) {
    if (!file.endsWith('/StockBadge.jsx')
        && badgeMarkup.test(src.replace(/<StockBadge[^>]*>/g, '')))
      f.push(`REG-DUP-004 ${file} re-implements stock badge markup (use <StockBadge>)`);
    if (!file.endsWith('/QtyStepper.jsx') && stepperMarkup.test(src) && !/<QtyStepper[\s>]/.test(src))
      f.push(`REG-DUP-004 ${file} re-implements qty stepper markup (use <QtyStepper>)`);
    if (!file.endsWith('/Icon.jsx') && !file.endsWith('/analytics/WidgetRenderer.jsx') && /<svg[\s/>]/.test(src)) // chart SVG is data viz, not an icon; icons still <Icon> only
      f.push(`REG-DUP-004 ${file} inline <svg> (use <Icon>)`);
    // Renamed-duplicate bypass (Grok post-merge): a CatalogTile copy
    // of ProductCard/Filters evades name checks, so card/filter
    // markup signatures and the card composition (image + badge +
    // stepper in one file) only live in StorefrontJourney.jsx.
    if (!file.endsWith('/StorefrontJourney.jsx')) {
      if (/\bms-card\b/.test(src) || /["'`]slice-product(?=["'`\s}])/.test(src)
          || (/<ProductImage[\s>]/.test(src) && /<StockBadge[\s>]/.test(src) && /<QtyStepper[\s>]/.test(src)))
        f.push(`REG-DUP-004 ${file} re-implements product card markup (use <ProductCard> from StorefrontJourney.jsx, whatever the local name)`);
      if (/\bms-filters\b/.test(src) || /\bslice-filters\b/.test(src))
        f.push(`REG-DUP-004 ${file} re-implements filters markup (use <Filters> from StorefrontJourney.jsx, whatever the local name)`);
    }
  }
  const quantitySelector = components['src/components/QuantitySelector.jsx'] || '';
  if (quantitySelector && (!/<QtyStepper/.test(quantitySelector) || /<button[^>]*quantity-step/.test(quantitySelector)))
    f.push('REG-DUP-004 QuantitySelector must compose shared <QtyStepper> (no third stepper)');
  // 005 shared primitives exist once and are imported by mock; mock renders journey app
  for (const name of SHARED) {
    if (allComp.filter((x) => x === name).length !== 1)
      f.push(`REG-DUP-005 shared primitive ${name} must be defined exactly once in src/components/`);
    if (!new RegExp(`import \\{[^}]*\\b${name}\\b[^}]*\\} from './${name}\\.jsx'`).test(journey)
        && name !== 'Icon')
      f.push(`REG-DUP-005 StorefrontJourney.jsx must import shared ${name}`);
    if (name === 'Icon' && !/from '.\/Icon\.jsx'/.test(journey))
      f.push('REG-DUP-005 StorefrontJourney.jsx must import shared Icon');
  }
  if (!/StorefrontJourneyApp/.test(mock))
    f.push('REG-DUP-005 mock-site.jsx must render <StorefrontJourneyApp /> from src/components/');
  return f;
}
function load() {
  // Recursive: a duplicate hidden in src/components/<subdir>/ must not
  // escape the scan (Grok PR28 M1).
  const files = readdirSync(join(root, 'src/components'), { recursive: true })
    .map((x) => String(x).replaceAll('\\', '/'))
    .filter((x) => x.endsWith('.jsx') || x.endsWith('.js'));
  return {
    mock: read('src/mock-site.jsx'),
    components: Object.fromEntries(files.map((x) => [`src/components/${x}`, read(`src/components/${x}`)])),
    journeyStories: read('src/stories/StorefrontJourney.stories.jsx'),
  };
}
const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isMain) {
  const findings = checkDuplicateComponents(load());
  if (process.argv.includes('--seeded')) {
    const seeded = checkDuplicateComponents({
      mock: `function StockBadge(){} function NewCard(){} const x=<span className="ms-badge">{copy('mock.common.inStock')}</span>; const s=<svg/>;`,
      components: {
        'src/components/StockBadge.jsx': 'export function StockBadge(){} export function StockBadge(){}',
        'src/components/StorefrontScreens.jsx': 'function SliceProductCard(){}',
        'src/components/QuantitySelector.jsx': 'export function QuantitySelector(){ return <span className="quantity-stepper"/>; }',
        // Grok M1 bypasses: indented duplicate def, nested-dir file,
        // primitive markup re-implemented inside a component, and a
        // journey export beyond any hardcoded list without a story.
        'src/components/QtyStepper.jsx': 'export function QtyStepper(){}',
        'src/components/nested/Deep.jsx': 'export function Wrapper(){\n  function QtyStepper(){}\n  return <span className="ms-stepper"><svg/></span>;\n}',
        'src/components/StorefrontJourney.jsx': 'function Card(){} function QuotePanel(){} function Unstoried(){} export { Card as ProductCard, QuotePanel };',
        // Renamed duplicates: new names, copied card/filter markup.
        'src/components/CatalogTile.jsx': 'export function CatalogTile(){ return <article className="ms-card"><ProductImage/><StockBadge/><QtyStepper/></article>; }',
        'src/components/CatalogFilters.jsx': 'export function CatalogFilters(){ return <aside className="slice-filters"/>; }',
      },
      journeyStories: '<ProductCard />',
      exemptions: { Ghost: 'seeded exemption must fail' },
    });
    const codes = ['REG-DUP-001', 'REG-DUP-002', 'REG-DUP-003', 'REG-DUP-004', 'REG-DUP-005', 'REG-DUP-006'];
    const ok = codes.every((c) => seeded.some((x) => x.startsWith(c)))
      && seeded.some((x) => x.startsWith('REG-DUP-001 QtyStepper defined more than once'))
      && seeded.some((x) => x.includes('nested/Deep.jsx re-implements qty stepper'))
      && seeded.some((x) => x.includes('nested/Deep.jsx inline <svg>'))
      && seeded.some((x) => x.includes('QuotePanel has no Storybook story'))
      && seeded.some((x) => x.includes('Unstoried defined in StorefrontJourney.jsx but not exported'))
      && seeded.some((x) => x.includes('CatalogTile.jsx re-implements product card'))
      && seeded.some((x) => x.includes('CatalogFilters.jsx re-implements filters'));
    console.log(ok ? `PASS seeded REG-DUP findings=${seeded.length}` : `FAIL seeded ${seeded.join('; ')}`);
    process.exit(ok && !findings.length ? 0 : 1);
  }
  console.log(findings.length ? `FAIL\n${findings.join('\n')}` : 'PASS REG-DUP findings=0 (13 audited, 13 fixed, 0 exemptions, mock defines 0 components)');
  process.exit(findings.length ? 1 : 0);
}
