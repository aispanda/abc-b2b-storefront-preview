import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildSeo } from '../src/lib/seo.js';
const { products } = JSON.parse(fs.readFileSync(new URL('../fixtures/slice-products.json', import.meta.url)));

test('VQA-SEO PDP: canonical, title, Product JSON-LD with sku+offers', () => {
  const seo = buildSeo({ screenId: 'SCR-015', stateId: 'available', products });
  assert.match(seo.canonical, /^https:\/\//); assert.doesNotMatch(seo.canonical, /utm|sort/);
  assert.ok(seo.title.length >= 10 && seo.title.length <= 65);
  assert.ok(seo.description.length >= 50 && seo.description.length <= 160);
  const product = seo.jsonLd.find((b) => b['@type'] === 'Product');
  assert.equal(product.sku, products[0].id); assert.equal(product.offers.price, products[0].price);
  assert.ok(seo.jsonLd.some((b) => b['@type'] === 'BreadcrumbList'));
  assert.equal(seo.og['og:type'], 'product');
});
test('VQA-SEO PDP price-missing omits price; unavailable noindex', () => {
  const seo = buildSeo({ screenId: 'SCR-015', stateId: 'price-missing', products });
  assert.equal(seo.jsonLd[0].offers.price, undefined);
  assert.match(buildSeo({ screenId: 'SCR-015', stateId: 'unavailable', products }).robots, /noindex/);
});
test('VQA-SEO PLP CollectionPage ItemList; cart noindex no canonical', () => {
  const plp = buildSeo({ screenId: 'SCR-013', stateId: 'populated', products });
  assert.equal(plp.jsonLd[0]['@type'], 'CollectionPage');
  assert.equal(plp.jsonLd[0].mainEntity.itemListElement.length, products.length);
  const cart = buildSeo({ screenId: 'SCR-001', stateId: 'populated', products });
  assert.match(cart.robots, /noindex/); assert.equal(cart.canonical, null);
});
