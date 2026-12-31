import { createRouteResolver, normalizeHashPath, routeHref } from './lib/mock-store-router.js';

export const MOCK_SITE_ROUTES = {
  '/': { key: 'home', label: 'Home', screenId: 'SCR-012', stateId: 'ready' },
  '/catalog': { key: 'catalog', label: 'Catalog', screenId: 'SCR-013', stateId: 'populated' },
  '/product': { key: 'product', label: 'Product', screenId: 'SCR-015', stateId: 'available' },
  '/cart': { key: 'cart', label: 'Cart', screenId: 'SCR-001', stateId: null },
  '/checkout': { key: 'checkout', label: 'Checkout', screenId: 'SCR-002', stateId: 'ready' },
  '/orders': { key: 'orders', label: 'Orders', screenId: 'SCR-027', stateId: null },
};

export const MOCK_SITE_PATHS = Object.keys(MOCK_SITE_ROUTES);

export const MOCK_SITE_HIDDEN_COMPONENTS_BY_ROUTE = {
  catalog: ['CMP-138'],
  cart: ['CMP-121'],
};

export const MOCK_SITE_TOP_LEVEL_ORDER = {
  cart: ['CMP-115', 'CMP-124', 'CMP-120', 'CMP-121', 'CMP-125', 'CMP-126'],
};

const resolver = createRouteResolver(MOCK_SITE_ROUTES, '/');

export function isKnownMockSitePath(path) {
  return MOCK_SITE_PATHS.includes(normalizeHashPath(path));
}

export function resolveMockSiteRoute(path, cartCount = 0, orderCount = 0) {
  const route = resolver.resolve(path);
  let stateId = route.stateId;
  if (route.key === 'cart') stateId = cartCount > 0 ? 'populated' : 'empty';
  if (route.key === 'orders') stateId = orderCount > 0 ? 'populated' : 'empty';
  return { ...route, stateId };
}

export function buildMockSiteNavItems(activePath, cartCount = 0) {
  const active = resolver.resolve(activePath).path;
  return MOCK_SITE_PATHS.map((path) => {
    const route = MOCK_SITE_ROUTES[path];
    const showCount = route.key === 'cart' && cartCount > 0;
    return {
      path,
      label: showCount ? `${route.label} · ${cartCount} units` : route.label,
      href: routeHref(path),
      active: path === active,
    };
  });
}

export function buildMockSiteRouteNotice(routeKey, cartCount = 0, orderCount = 0) {
  if (routeKey === 'home') {
    return 'Home is a gap placeholder in this demo — no featured categories or search are connected. Use Catalog in the top navigation to start.';
  }
  if (routeKey === 'catalog') {
    return 'Only one synthetic catalog item is shown; filters are not available in this demo. Open Synthetic exam gloves to view the matching Product page.';
  }
  if (routeKey === 'product') {
    return 'Only Add to cart changes temporary browser memory. Variation, quote, bundle and set controls are illustrative; repeated Add to cart adds units with no cumulative limit in this demo.';
  }
  if (routeKey === 'cart') {
    return 'This temporary cart persists in this browser tab across reloads and clears in a new tab. Synthetic demo totals = fixture price × quantity; no tax, shipping or promotions are calculated. Return to Product to change quantity.';
  }
  if (routeKey === 'checkout') {
    return cartCount > 0
      ? `Synthetic checkout demo — cart currently holds ${cartCount} units. Review the demo summary below; Complete demo checkout creates a clearly marked demo order only. No payment, tax, shipping or real transaction.`
      : 'Checkout demo — your cart is empty, so there is nothing to finish. Use Catalog in the top navigation.';
  }
  if (routeKey === 'orders') {
    return orderCount > 0
      ? 'Synthetic demo order created in this browser tab — no payment, fulfillment, shipping or real transaction.'
      : 'No orders are created or stored in this demo yet.';
  }
  return '';
}

export function buildMockSiteLabelOverrides(routeKey) {
  if (routeKey === 'catalog') {
    return { 'DP-147': 'Product', 'DP-148': 'Price' };
  }
  if (routeKey === 'cart') {
    return {
      'DP-123': 'Product',
      'DP-124': 'Quantity',
      'DP-125': 'Demo line total',
      'DP-126': 'Demo subtotal',
    };
  }
  return null;
}

export function parseFixturePrice(unitPrice) {
  const numeric = Number(String(unitPrice ?? '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(numeric) && numeric > 0 ? numeric : null;
}

export function formatDemoTotal(quantity, unitPrice) {
  const numeric = parseFixturePrice(unitPrice);
  const count = Number(quantity);
  if (!numeric || !Number.isFinite(count) || count <= 0) return 'Demo — not calculated';
  return `$${(numeric * count).toFixed(2)}`;
}

export function buildCartValueOverrides(cartCount, productTitle, unitPrice = '') {
  const total = formatDemoTotal(cartCount, unitPrice);
  return {
    'DP-123': productTitle,
    'DP-124': String(cartCount),
    'DP-125': total,
    'DP-126': total,
    'DP-128': 'Not applied — no promotion rules in demo',
  };
}
