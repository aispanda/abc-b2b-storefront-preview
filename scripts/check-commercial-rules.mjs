// REG-COMM checker: coupon/tax/shipping/promotion rules live once in
// fixtures/registers/commercial-rules.json and drive journey + slice
// totals. Fails on hardcoded code/rate literals in components, stories
// or the catalog generator, on slice fixture totals drifting from the
// register, and on a coupon label with a baked-in percent.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { computeCartTotals, sliceCartTotals } from '../src/lib/commercial-rules.js';

const root = new URL('..', import.meta.url).pathname;
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

export function checkCommercial({ rules, slice, sources, uiCopyCsv }) {
  const f = [];
  const pct = (v) => Number.isFinite(v) && v >= 0 && v <= 100;
  if (!rules?.coupon?.code || !pct(rules.coupon.percentOff)
      || !pct(rules?.tax?.ratePercent)
      || !['subtotal', 'subtotal-minus-discount'].includes(rules?.tax?.basis)
      || !(rules?.shipping?.cartEstimateFee >= 0)
      || !(rules?.shipping?.freeAboveSubtotalAfterDiscount >= 0))
    f.push('REG-COMM-001 commercial-rules.json schema/range invalid');
  for (const [file, raw] of Object.entries(sources)) {
    const src = strip(raw);
    if (rules?.coupon?.code && src.includes(rules.coupon.code))
      f.push(`REG-COMM-002 hardcoded coupon code in ${file} (use commercial-rules register)`);
    if (/\*\s*0\.\d+|\*\s*1\.\d+/.test(src))
      f.push(`REG-COMM-003 hardcoded rate multiplier in ${file} (use computeCartTotals)`);
    if (!/commercial-rules\.js/.test(src))
      f.push(`REG-COMM-004 ${file} does not consume commercial-rules`);
  }
  const t = sliceCartTotals(slice, rules);
  const want = { subtotal: t.subtotal, promotion: -t.disc, shipping: t.shipping,
    tax: t.tax, total: t.total, coupon: t.couponCode };
  for (const [k, v] of Object.entries(want))
    if (slice.cart[k] !== v)
      f.push(`REG-COMM-005 slice cart ${k}=${slice.cart[k]} drifts from register-computed ${v}`);
  // Config actually drives totals: a different register, different math.
  const alt = computeCartTotals({ lines: [{ quantity: 1, unitPrice: 100 }],
    couponApplied: true, ruleset: { coupon: { code: 'X', percentOff: 25 },
      tax: { ratePercent: 5, basis: 'subtotal-minus-discount' },
      shipping: { cartEstimateFee: 7, freeAboveSubtotalAfterDiscount: 200 } } });
  if (alt.disc !== 25 || alt.tax !== 3.75 || alt.shipping !== 7 || alt.total !== 85.75)
    f.push('REG-COMM-006 computeCartTotals does not follow the register');
  const row = uiCopyCsv.split('\n').find((l) => l.startsWith('mock.common.couponApplied,'));
  if (!row || !row.includes('{percent}') || /\d+%/.test(row))
    f.push('REG-COMM-007 couponApplied label must template {percent}, not bake a rate');
  return f;
}

const read = (p) => readFileSync(join(root, p), 'utf8');
const files = () => ({
  rules: JSON.parse(read('fixtures/registers/commercial-rules.json')),
  slice: JSON.parse(read('fixtures/slice-products.json')),
  sources: Object.fromEntries([
    'src/components/StorefrontJourney.jsx', 'src/components/StorefrontScreens.jsx',
    'src/stories/StorefrontJourney.stories.jsx', 'scripts/generate-screen-catalog.mjs',
  ].map((p) => [p, read(p)])),
  uiCopyCsv: read('fixtures/registers/ui-copy.csv'),
});
const findings = checkCommercial(files());
if (process.argv.includes('--seeded')) {
  const base = files();
  const seeded = checkCommercial({ ...base,
    rules: { coupon: { code: base.rules.coupon.code, percentOff: 200 }, tax: {}, shipping: {} },
    slice: { ...base.slice, cart: { ...base.slice.cart, total: 1, coupon: 'NOPE' } },
    sources: { 'src/components/X.jsx': `const c='${base.rules.coupon.code}'; const t=x*0.08;` },
    uiCopyCsv: 'mock.common.couponApplied,Coupon applied: 10% off.,SCR-001,CartLine,notice\n' });
  const codes = ['REG-COMM-001', 'REG-COMM-002', 'REG-COMM-003', 'REG-COMM-004',
    'REG-COMM-005', 'REG-COMM-007'];
  const ok = codes.every((c) => seeded.some((x) => x.startsWith(c)));
  console.log(ok ? `PASS seeded REG-COMM findings=${seeded.length}` : `FAIL seeded ${seeded.join('; ')}`);
  process.exit(ok && !findings.length ? 0 : 1);
}
console.log(findings.length ? `FAIL\n${findings.join('\n')}` : 'PASS REG-COMM findings=0');
process.exit(findings.length ? 1 : 0);
