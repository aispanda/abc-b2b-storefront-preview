import React, { useEffect, useReducer, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { StorefrontPage } from './components/StorefrontPages.jsx';
import previewNotice from './generated/preview-notice.json';
import pagesCatalog from './generated/storefront-pages.json';
import { cartQuantity, cartReducer, normalizeHashPath, routeHref } from './lib/mock-store-router.js';
import {
  MOCK_SITE_HIDDEN_COMPONENTS_BY_ROUTE,
  MOCK_SITE_TOP_LEVEL_ORDER,
  buildCartValueOverrides,
  buildMockSiteLabelOverrides,
  buildMockSiteNavItems,
  buildMockSiteRouteNotice,
  formatDemoTotal,
  isKnownMockSitePath,
  resolveMockSiteRoute,
} from './mock-site-config.js';
import componentFixtures from '../fixtures/storefront-components.fixtures.json';
import './styles/tokens.generated.css';
import './styles/preview.css';
import './styles/components.css';
import './styles/pages.css';

const MOCK_PRODUCT = { id: 'SYN-001', title: componentFixtures.product.title, quantity: 1 };
const CART_STORAGE_KEY = 'synthetic-store-cart-v1';
const ORDERS_STORAGE_KEY = 'synthetic-store-orders-v1';

function loadStoredArray(key, validate) {
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(validate) : [];
  } catch {
    return [];
  }
}

const validCartItem = (item) => item
  && typeof item.id === 'string' && item.id.trim()
  && typeof item.title === 'string'
  && Number.isFinite(Number(item.quantity)) && Number(item.quantity) > 0;
const validOrder = (order) => order
  && typeof order.id === 'string' && order.id.trim()
  && Array.isArray(order.items)
  && Number.isFinite(Number(order.quantity)) && Number(order.quantity) > 0;

function MockSiteApp() {
  const [path, setPath] = useState(() => normalizeHashPath(window.location.hash));
  const [unknownPath, setUnknownPath] = useState(() => !isKnownMockSitePath(normalizeHashPath(window.location.hash)));
  const [status, setStatus] = useState('');
  const [cart, dispatch] = useReducer(cartReducer, [], () => loadStoredArray(CART_STORAGE_KEY, validCartItem));
  const [orders, setOrders] = useState(() => loadStoredArray(ORDERS_STORAGE_KEY, validOrder));
  const previousPath = useRef(null);
  const count = cartQuantity(cart);
  const route = resolveMockSiteRoute(path, count, orders.length);
  const navItems = buildMockSiteNavItems(route.path, count);
  const pageTitle = pagesCatalog.pages.find((page) => page.id === route.screenId)?.title || 'Synthetic Storefront';
  const unitPrice = componentFixtures.product.price;

  useEffect(() => {
    window.sessionStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    window.sessionStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    const onHashChange = () => {
      const next = normalizeHashPath(window.location.hash);
      setPath(next);
      setUnknownPath(!isKnownMockSitePath(next));
    };
    window.addEventListener('hashchange', onHashChange);
    if (!window.location.hash) window.location.hash = routeHref('/');
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    document.title = `${pageTitle} | Synthetic Storefront mock site`;
  }, [pageTitle]);

  useEffect(() => {
    if (path !== route.path) {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${routeHref(route.path)}`);
      setPath(route.path);
    }
  }, [path, route.path]);

  useEffect(() => {
    if (previousPath.current !== null && previousPath.current !== route.path) {
      document.getElementById('mock-site-page-title')?.focus();
      setStatus('');
    }
    previousPath.current = route.path;
  }, [route.path]);

  const navigate = (nextPath) => {
    const href = routeHref(nextPath);
    if (window.location.hash === href) setPath(normalizeHashPath(href));
    else window.location.hash = href;
  };
  const focusHeading = () => {
    requestAnimationFrame(() => document.getElementById('mock-site-page-title')?.focus());
  };
  const actionHandlers = route.key === 'cart' ? {
    'CMP-124': { onClick: () => navigate('/checkout') },
    'CMP-119': {
      onClick: () => {
        dispatch({ type: 'remove', id: MOCK_PRODUCT.id });
        setStatus('Removed the cart line. Temporary cart is empty.');
        focusHeading();
      },
    },
  } : null;
  const componentHandlers = route.key === 'catalog' ? {
    'CMP-137': { label: `View ${MOCK_PRODUCT.title}`, onClick: () => navigate('/product') },
  } : null;
  const valueOverrides = route.key === 'cart' && count > 0
    ? buildCartValueOverrides(count, MOCK_PRODUCT.title, unitPrice)
    : route.key === 'catalog'
      ? { 'DP-147': MOCK_PRODUCT.title, 'DP-148': unitPrice }
      : null;
  const labelOverrides = buildMockSiteLabelOverrides(route.key);
  const routeNoticeBase = buildMockSiteRouteNotice(route.key, count, orders.length);
  const mockRouteNotice = unknownPath ? `Page not found — returned to Home. ${routeNoticeBase}` : routeNoticeBase;
  const checkoutSummary = route.key === 'checkout' ? {
    items: cart.map((item) => ({ ...item, lineTotal: formatDemoTotal(item.quantity, unitPrice) })),
    quantity: count,
    total: formatDemoTotal(count, unitPrice),
  } : null;
  const completeDemoCheckout = () => {
    if (count <= 0) return;
    const order = {
      id: `DEMO-${String(orders.length + 1).padStart(4, '0')}`,
      items: cart,
      quantity: count,
      total: formatDemoTotal(count, unitPrice),
    };
    setOrders((current) => [...current, order]);
    dispatch({ type: 'clear' });
    navigate('/orders');
  };

  return (
    <div data-mock-site data-mock-route={route.key} data-cart-count={count} data-order-count={orders.length}>
      <header className="preview-disclaimer" data-ui={previewNotice.key} data-testid="preview-disclaimer">
        <p>{previewNotice.text}</p>
      </header>
      <StorefrontPage
        mode="mock-site"
        screenId={route.screenId}
        stateId={route.stateId}
        navItems={navItems}
        actionHandlers={actionHandlers}
        componentHandlers={componentHandlers}
        hiddenComponentIds={MOCK_SITE_HIDDEN_COMPONENTS_BY_ROUTE[route.key] || null}
        mockTopLevelOrder={MOCK_SITE_TOP_LEVEL_ORDER[route.key] || null}
        mockRouteNotice={mockRouteNotice}
        mockStatus={status}
        mockCheckoutSummary={checkoutSummary}
        mockOrders={route.key === 'orders' ? orders : null}
        onMockCompleteCheckout={completeDemoCheckout}
        valueOverrides={valueOverrides}
        labelOverrides={labelOverrides}
        onAddToCart={(quantity) => {
          if (!Number.isFinite(quantity) || quantity <= 0) return;
          dispatch({ type: 'add', item: MOCK_PRODUCT, quantity });
          setStatus(`Added ${quantity} units to temporary cart. Cart now holds ${count + quantity} units.`);
        }}
      />
    </div>
  );
}

createRoot(document.getElementById('root')).render(<MockSiteApp />);
