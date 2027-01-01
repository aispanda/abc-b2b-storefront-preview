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
test('VQA-SEO PDP price-missing omits Offer (merchant-ineligible); unavailable noindex OutOfStock', () => {
  const seo = buildSeo({ screenId: 'SCR-015', stateId: 'price-missing', products });
  assert.equal(seo.jsonLd[0].offers, undefined);
  assert.ok(seo.jsonLd[0].aggregateRating);
  const un = buildSeo({ screenId: 'SCR-015', stateId: 'unavailable', products });
  assert.match(un.robots, /noindex/);
  assert.match(un.jsonLd[0].offers.availability, /OutOfStock/);
});
test('VQA-SEO PLP CollectionPage ItemList; cart noindex no canonical', () => {
  const plp = buildSeo({ screenId: 'SCR-013', stateId: 'populated', products });
  assert.equal(plp.jsonLd[0]['@type'], 'CollectionPage');
  assert.equal(plp.jsonLd[0].mainEntity.itemListElement.length, products.length);
  const cart = buildSeo({ screenId: 'SCR-001', stateId: 'populated', products });
  assert.match(cart.robots, /noindex/); assert.equal(cart.canonical, null);
});
test('VQA-SEO site-wide: home Organization/WebSite, search + private noindex', () => {
  const home = buildSeo({ screenId: 'SCR-012', stateId: 'ready', products });
  assert.equal(home.robots, 'index, follow'); assert.match(home.canonical, /\/$/);
  assert.ok(home.jsonLd.some((b) => b['@type'] === 'Organization'));
  assert.ok(home.jsonLd.some((b) => b['@type'] === 'WebSite' && b.potentialAction));
  const search = buildSeo({ screenId: 'SCR-014', stateId: 'results', products });
  assert.match(search.robots, /noindex/); assert.doesNotMatch(search.canonical, /\?/);
  for (const id of ['SCR-002','SCR-004','SCR-009','SCR-027','SCR-023','SCR-031']) {
    const seo = buildSeo({ screenId: id, stateId: '*', products });
    assert.equal(seo.robots, 'noindex, nofollow', id);
    assert.equal(seo.canonical, null, id); assert.deepEqual(seo.jsonLd, [], id);
    assert.ok(seo.title.length <= 60 && !/SCR-/.test(seo.title), id);
  }
});
import { parseCsv, buildLlmsTxt, checkLlmsTxt } from '../scripts/lib/seo-register.mjs';
test('VQA-SEO llms.txt: llmstxt structure, public catalog only, checker catches private link', () => {
  const rows = parseCsv(fs.readFileSync(new URL('../fixtures/registers/seo-metadata.csv', import.meta.url), 'utf8'));
  const llms = buildLlmsTxt({ rows, products });
  assert.match(llms, /^# Synthetic Storefront\n\n> /);
  assert.match(llms, /## Catalog[\s\S]*## Products[\s\S]*## Optional/);
  assert.equal(fs.readFileSync(new URL('../public/llms.txt', import.meta.url), 'utf8'), llms);
  assert.deepEqual(checkLlmsTxt({ rows, products, llms }), []);
  const bad = llms + '- [Cart](https://storefront.example.com/cart): private\n';
  assert.ok(checkLlmsTxt({ rows, products, llms: bad }).some((x) => x.startsWith('VQA-SEO-012')));
});
