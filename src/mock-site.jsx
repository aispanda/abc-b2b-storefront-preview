import React, { useEffect, useReducer, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { StorefrontPage } from './components/StorefrontPages.jsx';
import { cartQuantity, cartReducer, normalizeHashPath, routeHref } from './lib/mock-store-router.js';
import { buildMockSiteNavItems, resolveMockSiteRoute } from './mock-site-config.js';
import componentFixtures from '../fixtures/storefront-components.fixtures.json';
import './styles/tokens.generated.css';
import './styles/preview.css';
import './styles/components.css';
import './styles/pages.css';

const MOCK_PRODUCT = { id: 'SYN-001', title: componentFixtures.product.title, quantity: 1 };

function MockSiteApp() {
  const [path, setPath] = useState(() => normalizeHashPath(window.location.hash));
  const [cart, dispatch] = useReducer(cartReducer, []);

  useEffect(() => {
    const onHashChange = () => setPath(normalizeHashPath(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    if (!window.location.hash) window.location.hash = routeHref('/');
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const count = cartQuantity(cart);
  const route = resolveMockSiteRoute(path, count);
  const navItems = buildMockSiteNavItems(route.path, count);
  const navigate = (nextPath) => {
    window.location.hash = routeHref(nextPath);
    setPath(normalizeHashPath(nextPath));
  };
  const actionHandlers = route.key === 'cart' ? {
    'CMP-124': { onClick: () => navigate('/checkout') },
    'CMP-119': { onClick: () => dispatch({ type: 'remove', id: MOCK_PRODUCT.id }) },
  } : null;

  return (
    <div data-mock-site data-mock-route={route.key} data-cart-count={count}>
      <StorefrontPage
        mode="mock-site"
        screenId={route.screenId}
        stateId={route.stateId}
        navItems={navItems}
        actionHandlers={actionHandlers}
        onAddToCart={() => dispatch({ type: 'add', item: MOCK_PRODUCT, quantity: 1 })}
      />
    </div>
  );
}

createRoot(document.getElementById('root')).render(<MockSiteApp />);
