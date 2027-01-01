import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { collectOrderIdentities, findOrderDetail, nextOrderIdentity } from '../src/lib/order-identity.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
const summaries = readJson('src/data/mock-bff/order-summaries.json')
  .fixtures.flatMap((f) => f.orderSummaries || []);
const details = readJson('src/data/mock-bff/order-detail.json').fixtures;
const checkout = readJson('src/data/mock-bff/checkout.json').fixtures;
const fixtureGroups = [summaries, details, checkout];

test('new order identity duplicates no fixture id or number in any group', () => {
  const { ids, numbers } = collectOrderIdentities(fixtureGroups);
  const next = nextOrderIdentity(fixtureGroups, 2026);
  assert.equal(ids.has(next.orderSummaryId), false, next.orderSummaryId);
  assert.equal(numbers.has(next.orderNumber), false, next.orderNumber);
  // Checkout-only confirmed numbers (absent from summaries/detail)
  // still bound the sequence.
  const checkoutOnly = checkout.map((f) => f.orderNumber).filter(Boolean)
    .filter((n) => !summaries.some((o) => o.orderNumber === n));
  assert.ok(checkoutOnly.length > 0, 'fixture set must exercise checkout-only numbers');
});

test('second placed order never duplicates the first newly placed order', () => {
  const first = nextOrderIdentity([...fixtureGroups, summaries], 2026);
  const currentOrders = [{ ...first }, ...summaries];
  const second = nextOrderIdentity([...fixtureGroups, currentOrders], 2026);
  assert.notEqual(second.orderSummaryId, first.orderSummaryId);
  assert.notEqual(second.orderNumber, first.orderNumber);
  const third = nextOrderIdentity([...fixtureGroups, [{ ...second }, ...currentOrders]], 2026);
  assert.equal(new Set([first, second, third].map((o) => o.orderSummaryId)).size, 3);
  assert.equal(new Set([first, second, third].map((o) => o.orderNumber)).size, 3);
});

test('candidate collision in either namespace is skipped', () => {
  // Max suffix is 10, but ORD-11 id exists without its number and
  // ORD-2026-12 number exists without its id: both must be skipped.
  const groups = [[
    { orderSummaryId: 'ORD-10', orderNumber: 'ORD-2026-10' },
    { orderSummaryId: 'ORD-11', orderNumber: null },
    { orderSummaryId: null, orderNumber: 'ORD-2026-12' },
  ]];
  assert.deepEqual(nextOrderIdentity(groups, 2026),
    { orderSummaryId: 'ORD-13', orderNumber: 'ORD-2026-13' });
});

test('order detail lookup is exact: unknown is null, never the first fixture', () => {
  assert.equal(findOrderDetail('ORD-99999', details, summaries), null);
  assert.equal(findOrderDetail('', details, summaries), null);
  assert.equal(findOrderDetail(undefined, details, summaries), null);
  const known = details[1];
  assert.equal(findOrderDetail(known.orderSummaryId, details, summaries), known);
  const placed = { orderSummaryId: 'ORD-10500', orderNumber: 'ORD-2026-10500', items: [] };
  assert.equal(findOrderDetail('ORD-10500', details, [placed, ...summaries]), placed);
});
