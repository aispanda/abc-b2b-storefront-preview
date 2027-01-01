import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EMPTY_SLICE_FILTER, filterSliceProducts, priceBucket } from '../src/lib/slice-filter.js';

const slice = JSON.parse(readFileSync(new URL('../fixtures/slice-products.json', import.meta.url), 'utf8'));
const ids = (sel) => filterSliceProducts(slice.products, sel, slice.facets).map((p) => p.id);

test('empty selection shows every slice product', () => {
  assert.equal(ids(EMPTY_SLICE_FILTER).length, slice.products.length);
});

test('category facet filters cards by top-level segment', () => {
  assert.deepEqual(ids({ category: ['Injection'], brand: [], price: '' }), ['SKU-SYR-10']);
  assert.deepEqual(ids({ category: ['Wound Care'], brand: [], price: '' }), ['SKU-PAD-100']);
});

test('brand and price facets combine; price-on-request excluded by price', () => {
  assert.deepEqual(ids({ category: ['PPE'], brand: ['SafeAir'], price: '' }), ['SKU-MSK-50', 'SKU-MSK-N95']);
  assert.deepEqual(ids({ category: [], brand: [], price: slice.facets.price[1] }), ['SKU-NIT-100', 'SKU-MSK-50']);
  assert.equal(priceBucket(null, slice.facets.price), null);
});
