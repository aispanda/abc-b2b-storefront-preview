import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { cartQuantity, cartReducer, createRouteResolver, normalizeHashPath, routeHref } from '../src/lib/mock-store-router.js';
import {
  MOCK_SITE_PATHS,
  MOCK_SITE_ROUTES,
  buildMockSiteNavItems,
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
    '/sample': { key: 'sample', title: 'Fictional sample' },
  });
  assert.deepEqual(fictionalResolver.resolve('#/sample'), { path: '/sample', key: 'sample', title: 'Fictional sample' });
  assert.deepEqual(fictionalResolver.resolve('#/unknown'), { path: '/', key: 'home', title: 'Fictional home' });

  const item = { id: 'sample-1', title: 'Fictional sample item' };
  let cart = cartReducer([], { type: 'add', item, quantity: 2 });
  assert.equal(cartQuantity(cart), 2);
  cart = cartReducer(cart, { type: 'add', item, quantity: 1 });
  assert.equal(cart.length, 1);
  assert.equal(cart[0].quantity, 3);
  assert.equal(cartQuantity(cart), 3);
  cart = cartReducer(cart, { type: 'remove', id: 'sample-1' });
  assert.deepEqual(cart, []);
  assert.equal(cartQuantity(cart), 0);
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
    '/orders': ['orders', 'SCR-027', 'populated'],
  };
  for (const [pathname, [key, screenId, stateId]] of Object.entries(expected)) {
    const route = resolveMockSiteRoute(pathname, 0);
    assert.equal(route.key, key);
    assert.equal(route.screenId, screenId);
    assert.equal(route.stateId, stateId);
    const page = pages.find((item) => item.id === screenId);
    assert.ok(page, `${screenId} exists in page catalog`);
    assert.ok(page.states.some((state) => state.stateId === stateId), `${screenId}/${stateId} exists`);
    assert.equal(MOCK_SITE_ROUTES[pathname].screenId, screenId);
  }
  const populated = resolveMockSiteRoute('/cart', 1);
  assert.equal(populated.stateId, 'populated');
  const nav = buildMockSiteNavItems('/product', 2);
  assert.equal(nav.find((item) => item.path === '/cart').label, 'Cart (2)');
  assert.equal(nav.find((item) => item.path === '/product').active, true);
  assert.equal(nav.find((item) => item.path === '/').href, '#/');
});
