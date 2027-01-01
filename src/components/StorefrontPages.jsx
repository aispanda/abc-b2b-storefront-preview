import React, { useEffect, useState } from 'react';
import previewNotice from '../generated/preview-notice.json';
import pagesCatalog from '../generated/storefront-pages.json';
import { StorefrontComponent } from './StorefrontComponents.jsx';
import { ScreenPageBody } from './StorefrontScreens.jsx';
import { buildSeo, applySeoHead } from '../lib/seo.js';
import slice from '../../fixtures/slice-products.json';

// Renders SEO head contract (canonical/robots/title/description/OG/JSON-LD)
// for every screen from fixtures/registers/seo-metadata.csv via buildSeo;
// production host serves same tags via SSR/ISR.
function SeoHead({ screenId, stateId }) {
  useEffect(() => applySeoHead(buildSeo({ screenId, stateId, products: slice.products })),
    [screenId, stateId]);
  return null;
}

const ALERT_STATES = ['invalid-quantity', 'validation-error', 'error', 'unavailable', 'denied'];
const NAV_ITEMS = ['Home', 'Categories', 'Search', 'Cart', 'Orders', 'Quotes', 'Account'];
const PRODUCT_NOTICE_ID = 'product-state-message';

function ProductPageBody({ state, mockMode = false, onAddToCart = null, valueOverrides = null }) {
  const [resolvedStateId, setResolvedStateId] = useState(state.stateId);

  useEffect(() => {
    setResolvedStateId(state.stateId);
  }, [state.stateId]);

  return (
    <>
      <section className="storefront-state-row" aria-label="Product state" data-state-feedback={resolvedStateId}>
        {!mockMode ? <p className="storefront-state-label">Current state: {resolvedStateId}</p> : null}
        <div className="storefront-product-state" data-testid="page-state-message">
          <StorefrontComponent
            componentId="CMP-114"
            stateId={resolvedStateId}
            noticeId={PRODUCT_NOTICE_ID}
          />
        </div>
      </section>
      <p className="storefront-action-note" data-testid="pdp-action-note">
        {mockMode
          ? 'Synthetic mock only — Add to cart updates temporary browser-only cart memory; no order, quote, or Salesforce transaction is created.'
          : 'Preview actions only — Add to cart, Request quote and Add selected products do not create a cart, quote, or order.'}
      </p>
      <div className="product-page-grid">
        <div className="product-page-gallery">
          <StorefrontComponent componentId="CMP-101" stateId={state.stateId} hideNotice mockMode={mockMode} />
        </div>
        <div className="product-page-details">
          <StorefrontComponent componentId="CMP-102" stateId={state.stateId} hideNotice mockMode={mockMode} />
          <StorefrontComponent
            key={`purchase-${state.stateId}`}
            componentId="CMP-108"
            stateId={state.stateId}
            hideNotice
            mockMode={mockMode}
            onResolvedStateChange={setResolvedStateId}
            noticeId={PRODUCT_NOTICE_ID}
            onAddToCart={onAddToCart}
          />
        </div>
      </div>
      <div className="product-page-bundle">
        <StorefrontComponent componentId="CMP-111" stateId={state.stateId} hideNotice mockMode={mockMode} />
      </div>
    </>
  );
}

export function StorefrontPage({
  screenId,
  stateId,
  mode = 'preview',
  navItems = null,
  actionHandlers = null,
  onAddToCart = null,
  valueOverrides = null,
  persona = 'PER-BUYER',
}) {
  const page = pagesCatalog.pages.find((item) => item.id === screenId);
  if (!page) throw new Error(`Unknown page fixture ${screenId}`);
  const state = page.states.find((item) => item.stateId === stateId);
  if (!state) throw new Error(`Unknown page state fixture ${screenId}/${stateId}`);
  const messageRole = ALERT_STATES.includes(stateId) ? 'alert' : 'status';
  const isProduct = page.layout === 'product';
  const isPlaceholder = stateId === 'placeholder';
  const mockMode = mode === 'mock-site';
  const buyerSlicePage = stateId === 'populated' && ['SCR-001', 'SCR-013'].includes(page.id);
  const displayTitle = buyerSlicePage ? (page.id === 'SCR-013' ? 'Category' : 'Cart') : page.title;
  const stateTopLevel = page.topLevelByState?.[stateId] || page.topLevelComponentIds;
  const visibleComponentIds = page.visibleComponentIdsByState?.[stateId];

  return (
    <main
      className="preview-shell preview-shell--page"
      data-page-screen={page.id}
      data-page-state={stateId}
      data-page-layout={page.layout}
      data-page-placeholder={isPlaceholder ? 'true' : undefined}
      data-persona={persona}
    >
      <SeoHead screenId={page.id} stateId={stateId} />
      <div className="preview-page preview-page--full">
        {!mockMode && !buyerSlicePage ? (
          <header className="preview-header page-preview-header">
            <p className="preview-eyebrow">Synthetic full-page preview</p>
            <h1 className="preview-title">{page.title}</h1>
            <p className="preview-subtitle">Synthetic screen preview. Navigation and unconnected actions are illustrative.</p>
          </header>
        ) : null}
        <div className="storefront-page">
          <header className="storefront-header">
            <span className="storefront-brand">Synthetic Storefront</span>
            {persona === 'PER-GUEST' ? <span className="storefront-account">Guest checkout</span> : <span className="storefront-account">Buyer account</span>}
          </header>
          <nav className="storefront-nav" aria-label="Synthetic storefront navigation">
            <ul>
              {(mockMode && navItems ? navItems : NAV_ITEMS).map((item) => (
                <li key={item.path || item}>
                  {item.href ? (
                    <a
                      className="storefront-nav-label"
                      href={item.href}
                      aria-current={item.active ? 'page' : undefined}
                    >
                      {item.label}
                    </a>
                  ) : (
                    <span className="storefront-nav-label">{item.label || item}</span>
                  )}
                </li>
              ))}
            </ul>
          </nav>
          <div className="storefront-content" id="storefront-main">
            <div className="storefront-page-heading">
              {mockMode || buyerSlicePage ? (
                <h1 id={mockMode ? 'mock-site-page-title' : undefined} tabIndex={mockMode ? -1 : undefined} className="storefront-page-title">{displayTitle}</h1>
              ) : (
                <h2 className="storefront-page-title">{page.title}</h2>
              )}
              {!buyerSlicePage ? <p className="storefront-page-purpose">{page.purpose}</p> : null}
            </div>
            {isProduct ? (
              <ProductPageBody
                key={`product-${stateId}`}
                state={state}
                mockMode={mockMode}
                onAddToCart={onAddToCart}
              />
            ) : (
              <>
                <section className="storefront-state-row" aria-label="Page state">
                  {!mockMode && !buyerSlicePage ? <p className="storefront-state-label">Page state: {stateId}</p> : null}
                  {isPlaceholder ? (
                    <p className="storefront-placeholder-badge" data-testid="page-placeholder-badge">
                      Placeholder state — preview only, pending source-verified behavior
                    </p>
                  ) : null}
                  <p
                    className={`state-notice state-notice--${state.noticeTone} storefront-state-message`}
                    data-testid="page-state-message"
                    role={messageRole}
                  >
                    {state.message}
                  </p>
                </section>
                {page.id === 'SCR-001' && stateId === 'populated' ? (
                  /* Dense cart: items/promotions left, summary/checkout/quote
                     in a sticky right rail on desktop, stacked on mobile. */
                  <div className="slice-cart-layout">
                    <div className="slice-cart-main">
                      <ScreenPageBody
                        screenId={page.id}
                        stateId={stateId}
                        topLevelComponentIds={['CMP-115', 'CMP-121']}
                        componentOrder={page.componentOrder}
                        visibleComponentIds={visibleComponentIds}
                        actionHandlers={actionHandlers}
                        valueOverrides={valueOverrides}
                      />
                    </div>
                    <aside className="slice-cart-aside" aria-label="Cart summary and checkout">
                      <ScreenPageBody
                        screenId={page.id}
                        stateId={stateId}
                        topLevelComponentIds={['CMP-120', 'CMP-124', 'CMP-125']}
                        componentOrder={page.componentOrder}
                        visibleComponentIds={visibleComponentIds}
                        actionHandlers={actionHandlers}
                        valueOverrides={valueOverrides}
                      />
                    </aside>
                  </div>
                ) : (
                  <ScreenPageBody
                    screenId={page.id}
                    stateId={stateId}
                    topLevelComponentIds={stateTopLevel}
                    componentOrder={page.componentOrder}
                    visibleComponentIds={visibleComponentIds}
                    actionHandlers={actionHandlers}
                    valueOverrides={valueOverrides}
                  />
                )}
              </>
            )}
            {!mockMode ? (
              <details className="page-review-disclosure" data-testid="page-review-disclosure">
                <summary>Review details</summary>
                <div className="page-review-body">
                  <p><strong>Screen:</strong> {page.id} · <strong>Route:</strong> {page.route}</p>
                  <p><strong>Scenario state:</strong> <span data-testid="review-scenario-state">{stateId}</span></p>
                  <p><strong>Trigger:</strong> {state.trigger}</p>
                  <p><strong>Next step:</strong> {state.nextAction}</p>
                  <p><strong>Components:</strong> {page.componentIds.join(', ')}</p>
                  <p>
                    <strong>Mapping notes:</strong> {page.gapComponentIds.length} gap component(s) carry visible GAP labels and register notes in the page body.
                  </p>
                  {page.id === 'SCR-001' ? (
                    <p data-testid="deferred-source-note">
                      Deferred source question: DP-129 quoted-cart coupon restriction is listed under populated, but no quoted-cart condition is proven; hidden in this preview pending source decision.
                    </p>
                  ) : null}
                </div>
              </details>
            ) : null}
          </div>
          <footer className="storefront-footer">
            <p className="storefront-footer-brand">Synthetic Storefront</p>
            <p className="storefront-footer-notice" data-testid="page-synthetic-notice">{previewNotice.text}</p>
          </footer>
        </div>
      </div>
    </main>
  );
}

export default StorefrontPage;
