import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { commercialRules, computeCartTotals, couponMatches, sliceCartTotals }
  from '../src/lib/commercial-rules.js';
import { resolveTypedQuantity } from '../src/lib/quantity-commit.js';

const slice = JSON.parse(readFileSync(new URL('../fixtures/slice-products.json', import.meta.url)));

test('register drives journey/slice totals (coupon, tax, free shipping)', () => {
  const t = sliceCartTotals(slice);
  assert.deepEqual(
    { subtotal: t.subtotal, promotion: -t.disc, shipping: t.shipping, tax: t.tax, total: t.total },
    { subtotal: slice.cart.subtotal, promotion: slice.cart.promotion,
      shipping: slice.cart.shipping, tax: slice.cart.tax, total: slice.cart.total });
  assert.equal(t.couponCode, slice.cart.coupon);
  assert.equal(couponMatches(` ${commercialRules.coupon.code.toLowerCase()} `), true);
  assert.equal(couponMatches('nope'), false);
  const noCoupon = computeCartTotals({ lines: [{ quantity: 2, unitPrice: 18.49 }] });
  assert.equal(noCoupon.disc, 0);
  assert.equal(noCoupon.tax, 2.96); // register tax rate on subtotal
  assert.equal(noCoupon.shipping, 0); // free-shipping threshold met
});

test('changing the register changes totals; checkout fee overrides estimate', () => {
  const ruleset = { coupon: { code: 'X25', percentOff: 25 },
    tax: { ratePercent: 5, basis: 'subtotal-minus-discount' },
    shipping: { cartEstimateFee: 7, freeAboveSubtotalAfterDiscount: 200 } };
  const t = computeCartTotals({ lines: [{ quantity: 1, unitPrice: 100 }],
    couponApplied: true, ruleset });
  assert.deepEqual([t.disc, t.tax, t.shipping, t.total], [25, 3.75, 7, 85.75]);
  const free = computeCartTotals({ lines: [{ quantity: 3, unitPrice: 100 }],
    couponApplied: true, ruleset });
  assert.equal(free.shipping, 0); // discounted 225 >= threshold 200
  const express = computeCartTotals({ lines: [{ quantity: 1, unitPrice: 100 }],
    couponApplied: true, shippingFeeOverride: 24.95, ruleset });
  assert.equal(express.shipping, 24.95);
});

test('typed cart quantity: invalid reverts, off-step/min/max snap, zero removes', () => {
  const rule = { min: 2, max: 50, step: 2 };
  const at = (raw) => resolveTypedQuantity(raw, rule, { allowZero: true, current: 6 });
  assert.deepEqual(at('21'), { action: 'commit', value: 20 }); // off-step snaps down, visible
  assert.deepEqual(at('4'), { action: 'commit', value: 4 });
  assert.deepEqual(at('1'), { action: 'commit', value: 2 }); // below min -> min
  assert.deepEqual(at('999'), { action: 'commit', value: 50 }); // above max -> max
  assert.deepEqual(at('0'), { action: 'commit', value: 0 }); // cart remove (Undo)
  for (const raw of ['', 'abc', '2.5', '-4', null])
    assert.deepEqual(at(raw), { action: 'revert', value: 6 }, String(raw));
  // Non-cart: zero is invalid, reverts instead of removing.
  assert.deepEqual(resolveTypedQuantity('0', rule, { current: 6 }),
    { action: 'revert', value: 6 });
});
