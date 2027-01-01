// Commercial rules live once in the register
// (fixtures/registers/commercial-rules.json): coupon code/percent,
// tax rate/basis, and the cart shipping estimate / free-shipping
// threshold. Journey, slice summary, stories and the checker all
// compute totals through here — no rate or code literal in components.
import rules from '../../fixtures/registers/commercial-rules.json' with { type: 'json' };

export const commercialRules = rules;

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

export function couponMatches(input, ruleset = commercialRules) {
  return String(input ?? '').trim().toUpperCase()
    === String(ruleset.coupon.code).trim().toUpperCase();
}

// lines: [{ quantity, unitPrice }] (unitPrice may be null -> 0).
// couponApplied: boolean. shippingFeeOverride: checkout delivery-method
// fee replaces the cart estimate when provided (null/undefined = estimate).
// Returns cent-rounded components so displayed rows sum to the total.
export function computeCartTotals({ lines = [], couponApplied = false,
  shippingFeeOverride = null, ruleset = commercialRules } = {}) {
  const subtotal = round2(lines.reduce(
    (n, l) => n + (Number(l.unitPrice) || 0) * (Number(l.quantity) || 0), 0));
  const disc = couponApplied ? round2(subtotal * ruleset.coupon.percentOff / 100) : 0;
  const discounted = round2(subtotal - disc);
  const taxBasis = ruleset.tax.basis === 'subtotal' ? subtotal : discounted;
  const tax = round2(taxBasis * ruleset.tax.ratePercent / 100);
  const estimate = discounted >= ruleset.shipping.freeAboveSubtotalAfterDiscount
    ? 0 : ruleset.shipping.cartEstimateFee;
  const shipping = round2(shippingFeeOverride == null ? estimate : shippingFeeOverride);
  return {
    subtotal, disc, tax, shipping,
    total: round2(discounted + shipping + tax),
    couponCode: ruleset.coupon.code,
    couponPercentOff: ruleset.coupon.percentOff,
  };
}

// Slice fixture lines carry sku only; resolve unit prices from products.
export function sliceCartTotals(slice, ruleset = commercialRules) {
  const priceOf = (sku) => slice.products.find((p) => p.id === sku)?.price ?? 0;
  return computeCartTotals({
    lines: slice.cart.lines.map((l) => ({ quantity: l.quantity, unitPrice: priceOf(l.sku) })),
    couponApplied: couponMatches(slice.cart.coupon, ruleset),
    ruleset,
  });
}
