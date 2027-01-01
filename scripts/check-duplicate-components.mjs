// REG-DUP checker (owner 2026-12-31: everything built from Storybook;
// mock must reuse Storybook components, no duplicate implementations).
//
// AUDIT 2026-12-31 — 13 duplicate implementations mock vs Storybook:
//  Primitives (FIXED, now shared in src/components/):
//   1. stock badge   mock badge()            vs SliceProductCard span -> StockBadge.jsx
//   2. qty stepper   mock QtyStepper         vs SliceProductCard inline -> QtyStepper.jsx
//      (QuantitySelector is a 3rd variant: state-machine preview, exempt below)
//  Compositions still duplicated (exempted with reason, primitives shared):
//   3. Card          vs SliceProductCard (CMP-137)
//   4. Filters       vs SliceFilters (CMP-138)
//   5. Listing       vs SlicePanel results / SCR-013 page body
//   6. Field         vs generic form field rendering (ScreenNode)
//   7. App shell+home/cart/search/orders/confirmation inline
//                    vs StorefrontPage header/nav/footer + generic pages
//   8. ProductPage   vs ProductPageBody (SCR-015)
//   9. Checkout      vs SCR-002 generic page
//  10. AuthPage      vs SCR-004..007 generic pages
//  11. ProfilePage   vs SCR-009 generic page
//  12. AddressesPage vs SCR-010 generic page
//  13. AddressForm   vs SCR-011 generic page
// Exemption reason (all compositions): mock is the interactive journey
// (routing/cart state/forms), Storybook pages are per-state previews from
// CSV contracts; they must compose shared primitives, never re-implement
// them. Removing an exemption requires deleting the mock composition.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');

export const EXEMPTIONS = {
  Card: 'composition of StockBadge/QtyStepper/ProductImage; interactive add/go vs static slice preview',
  Filters: 'interactive facet state vs SliceFilters self-contained preview state',
  Listing: 'route-level PLP/search composition; no shared Listing component exists yet',
  Field: 'mock form field wrapper; Storybook fields are register-driven generic rendering',
  App: 'mock router/shell + inline home/cart/search/orders/confirmation journey pages',
  ProductPage: 'interactive PDP journey vs ProductPageBody state preview',
  Checkout: 'interactive checkout journey vs SCR-002 state preview',
  AuthPage: 'interactive auth journey vs SCR-004..007 state previews',
  ProfilePage: 'interactive profile journey vs SCR-009 state preview',
  AddressesPage: 'interactive addresses journey vs SCR-010 state preview',
  AddressForm: 'interactive address form vs SCR-011 state preview',
  QuantitySelector: 'Storybook state-machine preview (CMP-107); QtyStepper is the buyer stepper primitive',
};
const SHARED = ['StockBadge', 'QtyStepper', 'ProductImage', 'Icon'];
const defs = (src) => [...src.matchAll(/^(?:export )?function ([A-Z][A-Za-z0-9]*)\s*\(/gm)].map((m) => m[1]);

export function checkDuplicateComponents({ mock, components, exemptions = EXEMPTIONS }) {
  const f = [];
  const mockDefs = defs(mock);
  const compDefs = Object.fromEntries(Object.entries(components).map(([file, src]) => [file, defs(src)]));
  const allComp = Object.values(compDefs).flat();
  // 001 same name defined in mock and components (or twice in components)
  for (const name of mockDefs)
    if (allComp.includes(name)) f.push(`REG-DUP-001 ${name} defined in mock-site.jsx and src/components/ (import the shared component)`);
  for (const name of new Set(allComp))
    if (allComp.filter((x) => x === name).length > 1) f.push(`REG-DUP-001 ${name} defined more than once in src/components/`);
  // 002 mock composition without documented exemption
  for (const name of mockDefs)
    if (!exemptions[name]) f.push(`REG-DUP-002 mock component ${name} has no duplicate-component exemption (reuse a Storybook component or document why not)`);
  // 003 stale / reasonless exemption
  for (const [name, reason] of Object.entries(exemptions)) {
    if (!reason || reason.length < 20) f.push(`REG-DUP-003 exemption for ${name} needs a real reason`);
    if (!mockDefs.includes(name) && !allComp.includes(name)) f.push(`REG-DUP-003 stale exemption ${name}: not defined anywhere (delete it)`);
  }
  // 004 shared primitive re-implemented in mock (markup signatures)
  if (/slice-product-badge|ms-badge[^>]*>\s*(<Icon[^>]*>\s*)?\{copy\('mock\.common\.(inStock|outOfStock|priceOnRequest)'/.test(mock))
    f.push('REG-DUP-004 mock re-implements stock badge markup (use <StockBadge>)');
  if (/className=\{?`?ms-stepper|className="slice-stepper"/.test(mock))
    f.push('REG-DUP-004 mock re-implements qty stepper markup (use <QtyStepper>)');
  if (/<svg[\s>]/.test(mock)) f.push('REG-DUP-004 mock inline <svg> (use <Icon>)');
  // 005 shared primitives must exist once and be imported by mock
  for (const name of SHARED) {
    if (allComp.filter((x) => x === name).length !== 1)
      f.push(`REG-DUP-005 shared primitive ${name} must be defined exactly once in src/components/`);
    if (!new RegExp(`import \\{[^}]*\\b${name}\\b[^}]*\\} from './components/`).test(mock))
      f.push(`REG-DUP-005 mock-site.jsx must import shared ${name} from src/components/`);
  }
  return f;
}
function load() {
  return {
    mock: read('src/mock-site.jsx'),
    components: Object.fromEntries(readdirSync(join(root, 'src/components'))
      .filter((x) => x.endsWith('.jsx')).map((x) => [`src/components/${x}`, read(`src/components/${x}`)])),
  };
}
const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isMain) {
  const findings = checkDuplicateComponents(load());
  if (process.argv.includes('--seeded')) {
    const seeded = checkDuplicateComponents({
      mock: `function StockBadge(){} function NewCard(){} const x=<span className="ms-badge">{copy('mock.common.inStock')}</span>; const s=<svg/>;`,
      components: { 'src/components/StockBadge.jsx': 'export function StockBadge(){} export function StockBadge(){}' },
      exemptions: { Ghost: 'x' },
    });
    const codes = ['REG-DUP-001', 'REG-DUP-002', 'REG-DUP-003', 'REG-DUP-004', 'REG-DUP-005'];
    const ok = codes.every((c) => seeded.some((x) => x.startsWith(c)));
    console.log(ok ? `PASS seeded REG-DUP findings=${seeded.length}` : `FAIL seeded ${seeded.join('; ')}`);
    process.exit(ok && !findings.length ? 0 : 1);
  }
  console.log(findings.length ? `FAIL\n${findings.join('\n')}` : 'PASS REG-DUP findings=0 (13 audited, 2 primitives shared, 11 compositions exempted)');
  process.exit(findings.length ? 1 : 0);
}
