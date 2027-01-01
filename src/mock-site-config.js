import { routeHref } from './lib/mock-store-router.js';
// All 16 Phase 1 screens. Data: src/data/mock-bff/*.json (GitHub JSON,
// Salesforce-shaped; swap adapter for real Salesforce later).
export const MOCK_SITE_ROUTES = {
  '/': { key:'home', label:'Home', screenId:'SCR-012', stateId:'ready' },
  '/category': { key:'category', label:'Category', screenId:'SCR-013', stateId:'populated' },
  '/search': { key:'search', label:'Search', screenId:'SCR-014', stateId:'results' },
  '/product': { key:'product', label:'Product', screenId:'SCR-015', stateId:'available' },
  '/cart': { key:'cart', label:'Cart', screenId:'SCR-001', stateId:null },
  '/checkout': { key:'checkout', label:'Checkout', screenId:'SCR-002', stateId:'ready' },
  '/confirmation': { key:'confirmation', label:'Confirmation', screenId:'SCR-003', stateId:'confirmed' },
  '/login': { key:'login', label:'Sign in', screenId:'SCR-004', stateId:'signed-out' },
  '/register': { key:'register', label:'Register', screenId:'SCR-005', stateId:'form' },
  '/forgot-password': { key:'forgot', label:'Forgot password', screenId:'SCR-006', stateId:'form' },
  '/change-password': { key:'change-password', label:'Change password', screenId:'SCR-007', stateId:'form' },
  '/profile': { key:'profile', label:'Profile', screenId:'SCR-009', stateId:'view' },
  '/addresses': { key:'addresses', label:'Addresses', screenId:'SCR-010', stateId:'populated' },
  '/address-form': { key:'address-form', label:'Address form', screenId:'SCR-011', stateId:'form' },
  '/orders': { key:'orders', label:'Orders', screenId:'SCR-027', stateId:'populated' },
  '/order': { key:'order', label:'Order details', screenId:'SCR-028', stateId:'ready' },
};
export const MOCK_SITE_PATHS = Object.keys(MOCK_SITE_ROUTES);
export function resolveMockSiteRoute(path, cartCount = 0) {
  let p = String(path || '/').split('?')[0];
  let param = null;
  if (p.startsWith('/product/')) { param = decodeURIComponent(p.slice(9)); p = '/product'; }
  if (p.startsWith('/order/')) { param = decodeURIComponent(p.slice(7)); p = '/order'; }
  if (p === '/catalog') p = '/category';
  const route = MOCK_SITE_ROUTES[p] || MOCK_SITE_ROUTES['/'];
  const stateId = route.key === 'cart' ? (cartCount > 0 ? 'populated' : 'empty') : route.stateId;
  return { path: MOCK_SITE_ROUTES[p] ? p : '/', param, ...route, stateId };
}
export function buildMockSiteNavItems(activePath, cartCount = 0) {
  const active = resolveMockSiteRoute(activePath).path;
  return ['/','/category','/orders','/profile','/cart'].map((path) => {
    const r = MOCK_SITE_ROUTES[path];
    return { path, label: path === '/cart' && cartCount > 0 ? `Cart (${cartCount})` : r.label,
             href: routeHref(path), active: path === active };
  });
}
export function buildCartValueOverrides(cartCount, productTitle) {
  return { 'DP-123': productTitle, 'DP-124': String(cartCount) };
}
