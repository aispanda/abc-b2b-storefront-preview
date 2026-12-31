import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (relative) => JSON.parse(fs.readFileSync(path.join(root, relative), 'utf8'));

test('frozen component catalog covers all 14 SCR-015 components in component-ID order and all seven states', () => {
  const catalog = readJson('src/generated/storefront-components.json');
  const fixtures = readJson('fixtures/storefront-components.fixtures.json');
  assert.equal(catalog.components.length, 14);
  assert.deepEqual(
    catalog.components.map((component) => component.id).sort(),
    ['CMP-101', 'CMP-102', 'CMP-103', 'CMP-104', 'CMP-105', 'CMP-106', 'CMP-107', 'CMP-108', 'CMP-109', 'CMP-110', 'CMP-111', 'CMP-112', 'CMP-113', 'CMP-114'],
  );
  const leaves = catalog.components.filter((component) => component.leaf);
  const containers = catalog.components.filter((component) => !component.leaf);
  assert.equal(leaves.length, 11);
  assert.deepEqual(containers.map((component) => component.id), ['CMP-102', 'CMP-108', 'CMP-111']);
  assert.deepEqual(catalog.stateOrder, ['loading', 'available', 'out-of-stock', 'invalid-quantity', 'error', 'unavailable', 'price-missing']);
  assert.equal(catalog.states.length, 7);
  assert.equal(catalog.synthetic, true);
  assert.equal(fixtures.synthetic, true);
  assert.equal(Object.keys(fixtures.components).length, 14);
  for (const component of catalog.components) {
    assert.equal(fixtures.components[component.id].storyStates.length, 7);
  }
  assert.equal(fixtures.product.priceMissing, 'Price unavailable for this product');
  assert.equal(fixtures.states.find((state) => state.stateId === 'out-of-stock').disabledComponentIds.includes('CMP-109'), true);
  assert.equal(fixtures.states.find((state) => state.stateId === 'invalid-quantity').disabledComponentIds.includes('CMP-109'), true);
  assert.equal(fixtures.states.find((state) => state.stateId === 'invalid-quantity').disabledComponentIds.includes('CMP-110'), false);
});

test('SCR-015 data-point visibility aligns unavailable, out-of-stock price and missing-price ownership', () => {
  const catalog = readJson('src/generated/storefront-components.json');
  const points = Object.fromEntries(catalog.dataPoints.map((point) => [point.id, point]));
  for (const id of ['DP-101', 'DP-102', 'DP-104']) {
    assert.deepEqual(points[id].shownInStateIds, ['available', 'out-of-stock', 'price-missing'], `${id} shows detail when available, out of stock or price missing`);
    assert.equal(points[id].shownInStateIds.includes('unavailable'), false);
    assert.equal(points[id].shownInStateIds.includes('invalid-quantity'), false);
  }
  assert.deepEqual(points['DP-103'].shownInStateIds, ['available', 'out-of-stock', 'price-missing']);
  assert.deepEqual(points['DP-108'].shownInStateIds, ['available', 'out-of-stock', 'price-missing']);
  assert.deepEqual(points['DP-109'].shownInStateIds, ['available', 'out-of-stock']);
  assert.deepEqual(points['DP-113'].shownInStateIds, ['available', 'out-of-stock', 'invalid-quantity']);
  assert.deepEqual(points['DP-106'].shownInStateIds, ['available', 'out-of-stock']);
  assert.equal(points['DP-106'].shownInStateIds.includes('invalid-quantity'), false);
  assert.equal(points['DP-106'].shownInStateIds.includes('price-missing'), false);
  assert.deepEqual(points['DP-107'].shownInStateIds, ['price-missing']);
  assert.deepEqual(points['DP-107'].componentIds, ['CMP-114']);
  assert.equal(catalog.components.find((component) => component.id === 'CMP-104').dataPointIds.includes('DP-107'), false);
  assert.equal(catalog.components.find((component) => component.id === 'CMP-104').notes, 'Shows price when available or out of stock');
  assert.equal(catalog.components.find((component) => component.id === 'CMP-114').notes, 'Shows state messages and missing price message');
});
