import React, { useEffect, useReducer, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { StorefrontPage } from './components/StorefrontPages.jsx';
import previewNotice from './generated/preview-notice.json';
import pagesCatalog from './generated/storefront-pages.json';
import { cartQuantity, cartReducer, normalizeHashPath, routeHref } from './lib/mock-store-router.js';
import {
  buildCartValueOverrides,
  buildMockSiteNavItems,
  resolveMockSiteRoute,
} from './mock-site-config.js';
import componentFixtures from '../fixtures/storefront-components.fixtures.json';
import './styles/tokens.generated.css';
import './styles/spec-tokens.css';
import './styles/preview.css';
import './styles/components.css';
import './styles/pages.css';

const MOCK_PRODUCT = { id: 'SKU-NIT-100', title: componentFixtures.product.title, quantity: 1 };

function MockSiteApp() {
  const [path, setPath] = useState(() => normalizeHashPath(window.location.hash));
  const [cart, dispatch] = useReducer(cartReducer, []);
  const previousPath = useRef(null);
  const count = cartQuantity(cart);
  const route = resolveMockSiteRoute(path, count);
  const navItems = buildMockSiteNavItems(route.path, count);
  const pageTitle = pagesCatalog.pages.find((page) => page.id === route.screenId)?.title || 'Synthetic Storefront';

  useEffect(() => {
    const onHashChange = () => setPath(normalizeHashPath(window.location.hash));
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
        focusHeading();
      },
    },
  } : null;
  const valueOverrides = route.key === 'cart' && count > 0
    ? buildCartValueOverrides(count, MOCK_PRODUCT.title)
    : null;

  return (
    <div data-mock-site data-mock-route={route.key} data-cart-count={count}>
      <header className="preview-disclaimer" data-ui={previewNotice.key} data-testid="preview-disclaimer">
        <p>{previewNotice.text}</p>
      </header>
      <StorefrontPage
        mode="mock-site"
        screenId={route.screenId}
        stateId={route.stateId}
        navItems={navItems}
        actionHandlers={actionHandlers}
        valueOverrides={valueOverrides}
        onAddToCart={(quantity) => {
          if (!Number.isFinite(quantity) || quantity <= 0) return;
          dispatch({ type: 'add', item: MOCK_PRODUCT, quantity });
        }}
      />
    </div>
  );
}

createRoot(document.getElementById('root')).render(<MockSiteApp />);
