// VQA-CART-010..017 cart placement/size/color audit (Baymard cart +
// Salesforce cart pattern; owner locks: blue #0176d3, trash-only
// remove, one separation). Hierarchy: title > line total > unit
// price/UoM > SKU; total pinned right at every width; coupon
// collapsed by default; Checkout primary 44px.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const root = new URL('..', import.meta.url).pathname;
export function checkCartLayout({ mockJsx, mockCss }) {
  const findings = [];
  if (!/ms-line-title/.test(mockJsx) || !/ms-line-meta/.test(mockJsx)
    || !/ms-line-unit/.test(mockJsx) || !/ms-line-total/.test(mockJsx))
    findings.push('VQA-CART-010 cart line lacks title/meta/unit/total classes');
  if (!/\.ms-line-title\{[^}]*font-size:16px[^}]*line-height:22px[^}]*font-weight:600[^}]*color:(#0176d3|var\(--color-accent\))/.test(mockCss))
    findings.push('VQA-CART-011 cart title is not 16/22 semibold owner blue #0176d3');
  if (!/\.ms-line-unit\{[^}]*font-size:13px[^}]*color:(#2e2e2e|var\(--spec-text\))[^}]*tabular-nums[^}]*white-space:nowrap/.test(mockCss)
    || !/\.ms-sku\{[^}]*font-size:12px[^}]*color:(#5c5c5c|var\(--spec-text-muted\))/.test(mockCss))
    findings.push('VQA-CART-012 unit price/UoM not 13px ink tabular above muted 12px SKU');
  if (!/\.ms-line-total\{[^}]*font-size:16px[^}]*font-weight:700[^}]*color:(#032d60|var\(--color-ink\))[^}]*text-align:right[^}]*white-space:nowrap[^}]*tabular-nums/.test(mockCss))
    findings.push('VQA-CART-013 line total is not 16px 700 navy right-aligned tabular');
  if (!/@media\(max-width:560px\)\{[^}]*\.ms-line\{grid-template-columns:64px minmax\(0,1fr\) auto/.test(mockCss.replace(/\n/g, '')))
    findings.push('VQA-CART-014 mobile cart line drops total below (no 64px/1fr/auto grid)');
  if (!/couponOpen/.test(mockJsx) || !/mock\.common\.couponToggle/.test(mockJsx) || !/aria-expanded="false"/.test(mockJsx))
    findings.push('VQA-CART-015 coupon is not collapsed by default behind a toggle');
  if (!/\.ms-checkout-btn\{[^}]*width:100%[^}]*min-height:44px/.test(mockCss) || !/btn ms-checkout-btn/.test(mockJsx))
    findings.push('VQA-CART-016 Checkout primary is not full-width 44px');
  if (!/mock\.common\.subtotalCount/.test(mockJsx))
    findings.push('VQA-CART-017 summary subtotal lacks item count');
  if (/#066afe/i.test(mockCss) || /box-shadow/.test((mockCss.match(/\.ms-(line|coupon|checkout)[^{]*\{[^}]*\}/g) || []).join('')))
    findings.push('VQA-CART-018 cart blue drift #066AFE or shadow (one separation, owner lock)');
  const side = mockJsx.indexOf('ms-line-side');
  if (side < 0 || mockJsx.indexOf('ms-remove', side) > mockJsx.indexOf('ms-line-total', side)
      || !/<Icon name="trash" size=\{20\}/.test(mockJsx)
      || !/\.ms-line-side\{[^}]*flex-direction:column[^}]*align-items:flex-end/.test(mockCss))
    findings.push('VQA-CART-019 trash not top-right (bigger 20px icon) with line total below it');
  return findings;
}
const read = (p) => readFileSync(join(root, p), 'utf8');
const findings = checkCartLayout({
  mockJsx: read('src/components/StorefrontJourney.jsx') + read('src/mock-site.jsx') + read('src/components/QtyStepper.jsx') + read('src/components/StockBadge.jsx'), mockCss: read('src/styles/mock-site.css'),
});
if (process.argv.includes('--seeded')) {
  const seeded = checkCartLayout({
    mockJsx: '<div className="ms-line"><div><a><strong>Gloves</strong></a>'
      + '<div className="ms-sku">SKU · $18.49 / box</div></div><strong>$36.98</strong></div>'
      + '<input aria-label="Coupon code" /><button className="btn">Checkout</button>Subtotal',
    mockCss: '.ms-sku{font-size:12px;color:(#5c5c5c|var\(--spec-text-muted\))}.ms-line{grid-template-columns:72px 1fr}'
      + 'a{color:#066AFE}.ms-line-total{box-shadow:0 2px 8px #000}',
  });
  const codes = Array.from({ length: 10 }, (_, i) => `VQA-CART-${String(i + 10).padStart(3, '0')}`);
  const ok = codes.every((c) => seeded.some((f) => f.startsWith(c)));
  console.log(ok ? `PASS seeded VQA-CART findings=${seeded.length}` : `FAIL seeded ${seeded.join('; ')}`);
  process.exit(ok && !findings.length ? 0 : 1);
}
console.log(findings.length ? `FAIL\n${findings.join('\n')}` : 'PASS VQA-CART-010..019 findings=0');
process.exit(findings.length ? 1 : 0);
