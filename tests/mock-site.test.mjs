import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { cartQuantity, cartReducer, createRouteResolver, normalizeHashPath, routeHref } from '../src/lib/mock-store-router.js';
import {
  MOCK_SITE_PATHS,
  MOCK_SITE_ROUTES,
  buildCartValueOverrides,
  buildMockSiteNavItems,
  formatDemoTotal,
  resolveMockSiteRoute,
} from '../src/mock-site-config.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (relative) => JSON.parse(fs.readFileSync(path.join(root, relative), 'utf8'));

test('fictional-sample reuse: generic router and cart reducer carry no project-specific identifiers', () => {
  const source = fs.readFileSync(path.join(root, 'src/lib/mock-store-router.js'), 'utf8');
  for (const forbidden of ['ABC', 'B2B', 'SCR-', 'CMP-', 'Salesforce']) {
    assert.equal(source.toLowerCase().includes(forbidden.toLowerCase()), false, `${forbidden} leaked into reusable module`);
  }
  assert.equal(normalizeHashPath(''), '/');
  assert.equal(normalizeHashPath('#/catalog/'), '/catalog');
  assert.equal(normalizeHashPath('#catalog?x=1'), '/catalog');
  assert.equal(routeHref('cart'), '#/cart');

  const fictionalResolver = createRouteResolver({
    '/': { key: 'home', title: 'Fictional home' },
    '/shop': { key: 'shop', title: 'Fictional stationery catalog' },
    '/item': { key: 'item', title: 'Fictional stationery item' },
    '/basket': { key: 'basket', title: 'Fictional basket' },
  }, '/');
  assert.deepEqual(fictionalResolver.resolve('#/item'), { path: '/item', key: 'item', title: 'Fictional stationery item' });
  assert.deepEqual(fictionalResolver.resolve('#/unknown'), { path: '/', key: 'home', title: 'Fictional home' });
  assert.throws(() => createRouteResolver({ '/shop': { key: 'shop' } }, '/missing'));
  assert.equal(routeHref('/catalog/'), '#/catalog');

  const pen = { id: 'stationery-pen', title: 'Fictional gel pen' };
  const notebook = { id: 'stationery-notebook', title: 'Fictional notebook' };
  let cart = cartReducer([], { type: 'add', item: pen, quantity: 2 });
  cart = cartReducer(cart, { type: 'add', item: notebook, quantity: 3 });
  cart = cartReducer(cart, { type: 'add', item: pen, quantity: 1 });
  assert.equal(cart.length, 2);
  assert.equal(cart.find((item) => item.id === pen.id).quantity, 3);
  assert.equal(cart.find((item) => item.id === notebook.id).quantity, 3);
  assert.equal(cartQuantity(cart), 6);
  cart = cartReducer(cart, { type: 'remove', id: pen.id });
  assert.deepEqual(cart.map((item) => item.id), [notebook.id]);
  assert.equal(cartQuantity(cart), 3);
  const beforeMalformed = cart;
  assert.equal(cartReducer(cart, { type: 'add', item: { title: 'No id' }, quantity: 1 }), beforeMalformed);
  assert.equal(cartReducer(cart, { type: 'add', item: { id: '   ' }, quantity: 1 }), beforeMalformed);
  assert.equal(cartReducer(cart, { type: 'add', item: pen, quantity: Number.NaN }), beforeMalformed);
  assert.equal(cartReducer(cart, { type: 'add', item: pen, quantity: 0 }), beforeMalformed);
  assert.equal(cartReducer(cart, { type: 'add', item: pen, quantity: -2 }), beforeMalformed);
  assert.equal(cartReducer(cart, { type: 'add', item: pen, quantity: Number.POSITIVE_INFINITY }), beforeMalformed);
  assert.equal(cartReducer(cart, { type: 'remove', id: '' }), beforeMalformed);
  assert.deepEqual(cartReducer(cart, { type: 'clear' }), []);
  assert.equal(cartQuantity(cart), 3);
});

test('mock site route config maps the synthetic journey to existing screen fixtures', () => {
  const pages = readJson('src/generated/storefront-pages.json').pages;
  assert.deepEqual(MOCK_SITE_PATHS, ['/', '/catalog', '/product', '/cart', '/checkout', '/orders']);
  const expected = {
    '/': ['home', 'SCR-012', 'ready'],
    '/catalog': ['catalog', 'SCR-013', 'populated'],
    '/product': ['product', 'SCR-015', 'available'],
    '/cart': ['cart', 'SCR-001', 'empty'],
    '/checkout': ['checkout', 'SCR-002', 'ready'],
    '/orders': ['orders', 'SCR-027', 'empty'],
  };
  for (const [pathname, [key, screenId, stateId]] of Object.entries(expected)) {
    const route = resolveMockSiteRoute(pathname, 0);
    assert.equal(route.key, key);
    assert.equal(route.screenId, screenId);
    assert.equal(route.stateId, stateId);
    const page = pages.find((item) => item.id === screenId);
    assert.ok(page, `${screenId} exists in page catalog`);
    assert.ok(page.states.some((state) => state.stateId === stateId), `${screenId}/${stateId} exists`);
  }
  const populated = resolveMockSiteRoute('/cart', 1);
  assert.equal(populated.stateId, 'populated');
  const nav = buildMockSiteNavItems('/product', 2);
  assert.equal(nav.find((item) => item.path === '/cart').label, 'Cart · 2 units');
  assert.equal(nav.find((item) => item.path === '/product').active, true);
  assert.equal(nav.find((item) => item.path === '/').href, '#/');
  assert.equal(formatDemoTotal(10, '$24.00'), '$240.00');
  assert.equal(formatDemoTotal(0, '$24.00'), 'Demo — not calculated');
  assert.equal(formatDemoTotal(4, 'not-a-price'), 'Demo — not calculated');
  const overrides = buildCartValueOverrides(10, 'Fictional gloves', '$24.00');
  assert.equal(overrides['DP-123'], 'Fictional gloves');
  assert.equal(overrides['DP-124'], '10');
  assert.equal(overrides['DP-125'], '$240.00');
  assert.equal(overrides['DP-126'], '$240.00');
  assert.equal(resolveMockSiteRoute('/orders', 0, 0).stateId, 'empty');
  assert.equal(resolveMockSiteRoute('/orders', 0, 1).stateId, 'populated');
});
