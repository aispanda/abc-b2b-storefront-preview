import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (relative) => JSON.parse(fs.readFileSync(path.join(root, relative), 'utf8'));

test('frozen component catalog covers all 14 SCR-015 components leaf-first and all seven states', () => {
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
