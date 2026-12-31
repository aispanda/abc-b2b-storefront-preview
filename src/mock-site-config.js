import { createRouteResolver, routeHref } from './lib/mock-store-router.js';

export const MOCK_SITE_ROUTES = {
  '/': { key: 'home', label: 'Home', screenId: 'SCR-012', stateId: 'ready' },
  '/catalog': { key: 'catalog', label: 'Catalog', screenId: 'SCR-013', stateId: 'populated' },
  '/product': { key: 'product', label: 'Product', screenId: 'SCR-015', stateId: 'available' },
  '/cart': { key: 'cart', label: 'Cart', screenId: 'SCR-001', stateId: null },
  '/checkout': { key: 'checkout', label: 'Checkout', screenId: 'SCR-002', stateId: 'ready' },
  '/orders': { key: 'orders', label: 'Orders', screenId: 'SCR-027', stateId: 'populated' },
};

export const MOCK_SITE_PATHS = Object.keys(MOCK_SITE_ROUTES);

const resolver = createRouteResolver(MOCK_SITE_ROUTES, '/');

export function resolveMockSiteRoute(path, cartCount = 0) {
  const route = resolver.resolve(path);
  const stateId = route.key === 'cart' ? (cartCount > 0 ? 'populated' : 'empty') : route.stateId;
  return { ...route, stateId };
}

export function buildMockSiteNavItems(activePath, cartCount = 0) {
  const active = resolver.resolve(activePath).path;
  return MOCK_SITE_PATHS.map((path) => {
    const route = MOCK_SITE_ROUTES[path];
    const showCount = route.key === 'cart' && cartCount > 0;
    return {
      path,
      label: showCount ? `${route.label} (${cartCount})` : route.label,
      href: routeHref(path),
      active: path === active,
    };
  });
}

export function buildCartValueOverrides(cartCount, productTitle) {
  return {
    'DP-123': productTitle,
    'DP-124': String(cartCount),
    'DP-125': 'Fixture example — not calculated',
    'DP-126': 'Fixture example — not calculated',
    'DP-128': 'Fixture example — not calculated',
  };
}
