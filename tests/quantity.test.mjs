import assert from 'node:assert/strict';
import test from 'node:test';
import { formatQuantityRule, resolveQuantityState, validateQuantity } from '../src/lib/quantity.js';

const rule = { minimum: 2, maximum: 10, increment: 2 };
const copy = {
  'storefront.pdp.quantity.rule': 'Order {min} to {max}, in steps of {step}',
  'storefront.pdp.quantity.ruleNoMax': 'Order {min} or more, in steps of {step}',
};

test('accepts allowed quantities in range and on the increment', () => {
  for (const value of [2, 4, 6, 8, 10]) {
    assert.equal(validateQuantity(value, rule), true, `expected ${value} to be valid`);
  }
});

test('rejects below minimum, above maximum, off increment and non-integers', () => {
  for (const value of [-2, 0, 1, 3, 5, 11, 12, 2.5, 'abc', '', null]) {
    assert.equal(validateQuantity(value, rule), false, `expected ${String(value)} to be invalid`);
  }
});

test('resolves editable states from the quantity and keeps fixed states fixed', () => {
  assert.equal(resolveQuantityState('available', 2, rule), 'available');
  assert.equal(resolveQuantityState('available', 5, rule), 'invalid-quantity');
  assert.equal(resolveQuantityState('invalid-quantity', 4, rule), 'available');
  assert.equal(resolveQuantityState('loading', 4, rule), 'loading');
  assert.equal(resolveQuantityState('out-of-stock', 4, rule), 'out-of-stock');
  assert.equal(resolveQuantityState('error', 4, rule), 'error');
  assert.equal(resolveQuantityState('unavailable', 4, rule), 'unavailable');
  assert.equal(resolveQuantityState('price-missing', 4, rule), 'price-missing');
});

test('formats quantity rule copy with placeholders, no maximum and step 1 rules', () => {
  assert.equal(formatQuantityRule(copy, { minimum: 2, maximum: 10, increment: 2 }), 'Order 2 to 10, in steps of 2');
  assert.equal(formatQuantityRule(copy, { minimum: 2, maximum: null, increment: 2 }), 'Order 2 or more, in steps of 2');
  assert.equal(formatQuantityRule(copy, { minimum: 2, maximum: 10, increment: 1 }), 'Order 2 to 10');
  assert.equal(formatQuantityRule(copy, { minimum: 2, maximum: null, increment: 1 }), 'Order 2 or more');
});
