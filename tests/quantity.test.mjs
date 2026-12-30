import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveQuantityState, validateQuantity } from '../src/lib/quantity.js';

const rule = { minimum: 1, maximum: 9, increment: 2 };

test('accepts allowed quantities in range and on the increment', () => {
  for (const value of [1, 3, 5, 7, 9]) {
    assert.equal(validateQuantity(value, rule), true, `expected ${value} to be valid`);
  }
});

test('rejects below minimum, above maximum, off increment and non-integers', () => {
  for (const value of [-1, 0, 2, 4, 10, 11, 1.5, 'abc', '', null]) {
    assert.equal(validateQuantity(value, rule), false, `expected ${String(value)} to be invalid`);
  }
});

test('resolves editable states from the quantity and keeps disabled states fixed', () => {
  assert.equal(resolveQuantityState('available', 1, rule), 'available');
  assert.equal(resolveQuantityState('available', 2, rule), 'invalid-quantity');
  assert.equal(resolveQuantityState('invalid-quantity', 3, rule), 'available');
  assert.equal(resolveQuantityState('loading', 3, rule), 'loading');
  assert.equal(resolveQuantityState('out-of-stock', 3, rule), 'out-of-stock');
  assert.equal(resolveQuantityState('error', 3, rule), 'error');
  assert.equal(resolveQuantityState('unavailable', 3, rule), 'unavailable');
});
