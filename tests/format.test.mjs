import assert from 'node:assert/strict';
import test from 'node:test';
import { formatMoney } from '../src/lib/format.js';

// Grok PR28 H2: promotion rendered "$-3.70" in SCR-001 CMP-120.
test('formatMoney signs negative amounts before the currency', () => {
  assert.equal(formatMoney(-3.7), '−$3.70');
  assert.equal(formatMoney(-0.01), '−$0.01');
  assert.equal(formatMoney(3.7), '$3.70');
  assert.equal(formatMoney(0), '$0.00');
  assert.equal(formatMoney(-0.001), '$0.00'); // rounds to zero: no sign
  assert.equal(formatMoney('12.5'), '$12.50');
  assert.match(formatMoney(null), /price on request/i);
});
