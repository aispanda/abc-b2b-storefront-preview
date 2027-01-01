import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { formatQuantityRule, resolveQuantityState, validateQuantity } from '../src/lib/quantity.js';
import { resolveCartAdd, applyCartQuantity, removeCartLine, restoreCartLine } from '../src/lib/quantity-commit.js';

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

test('cumulative cart add clamps at rule maximum, never exceeds it (H4)', () => {
  const max50 = { min: 1, max: 50, step: 1 };
  // Grok repro: 40 in cart + add 30 must land on 50, not 70.
  assert.deepEqual(resolveCartAdd(40, 30, max50),
    { quantity: 50, added: 10, clamped: true, cap: 50 });
  assert.deepEqual(resolveCartAdd(0, 30, max50),
    { quantity: 30, added: 30, clamped: false, cap: 50 });
  assert.deepEqual(resolveCartAdd(20, 30, max50),
    { quantity: 50, added: 30, clamped: false, cap: 50 });
  // Already at maximum: nothing added, line never reduced.
  assert.deepEqual(resolveCartAdd(50, 2, max50),
    { quantity: 50, added: 0, clamped: true, cap: 50 });
  // On-step cap: min 2 step 2 max 51 caps at 50, not 51.
  const stepped = { min: 2, max: 51, step: 2 };
  assert.deepEqual(resolveCartAdd(48, 10, stepped),
    { quantity: 50, added: 2, clamped: true, cap: 50 });
  assert.deepEqual(resolveCartAdd(0, 2, stepped),
    { quantity: 2, added: 2, clamped: false, cap: 50 });
});

test('an in-stock priced SKU exercises min>1/step>1 rules (H4 fixture)', () => {
  const slice = JSON.parse(readFileSync(
    new URL('../fixtures/slice-products.json', import.meta.url), 'utf8'));
  const csv = readFileSync(
    new URL('../fixtures/slice-products.csv', import.meta.url), 'utf8');
  const exercisable = slice.products.filter((p) => p.stock > 0 && p.price != null
    && p.quantityRule.min > 1 && p.quantityRule.step > 1);
  assert.equal(exercisable.length >= 1, true,
    'expected an in-stock priced product with min>1 and step>1');
  // CSV register and JSON fixture must agree on that product rule.
  for (const p of exercisable) {
    const row = csv.split('\n').find((l) => l.startsWith(`${p.id},`));
    assert.ok(row, `missing CSV row for ${p.id}`);
    assert.ok(row.includes(`,${p.quantityRule.min},${p.quantityRule.max},${p.quantityRule.step},`),
      `CSV/JSON quantity rule drift for ${p.id}: ${row}`);
  }
});

test('late quantity flush cannot resurrect a deleted cart line (stale closure)', () => {
  const cart = [{ sku: 'SKU-NIT-100', quantity: 2 }, { sku: 'SKU-MSK-50', quantity: 2 }];
  const afterDelete = removeCartLine(cart, 'SKU-NIT-100');
  assert.deepEqual(afterDelete, [{ sku: 'SKU-MSK-50', quantity: 2 }]);
  // Pending QtyStepper flush firing after deletion maps over the
  // current cart: the deleted SKU stays gone, other lines untouched.
  assert.deepEqual(applyCartQuantity(afterDelete, 'SKU-NIT-100', 21),
    [{ sku: 'SKU-MSK-50', quantity: 2 }]);
  assert.deepEqual(applyCartQuantity([], 'SKU-NIT-100', 21), []);
  // Applying to a present line updates only that line.
  assert.deepEqual(applyCartQuantity(cart, 'SKU-NIT-100', 21),
    [{ sku: 'SKU-NIT-100', quantity: 21 }, { sku: 'SKU-MSK-50', quantity: 2 }]);
});

test('undo restore reinserts at index, clamps, and never duplicates a re-added line', () => {
  const line = { sku: 'SKU-NIT-100', quantity: 21 };
  const rest = [{ sku: 'SKU-MSK-50', quantity: 2 }];
  assert.deepEqual(restoreCartLine(rest, line, 0), [line, ...rest]);
  assert.deepEqual(restoreCartLine(rest, line, 99), [...rest, line]);
  assert.deepEqual(restoreCartLine([line, ...rest], line, 0), [line, ...rest]);
  assert.deepEqual(restoreCartLine(rest, null, 0), rest);
});
