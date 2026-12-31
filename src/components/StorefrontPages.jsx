import React, { useEffect, useState } from 'react';
import previewNotice from '../generated/preview-notice.json';
import pagesCatalog from '../generated/storefront-pages.json';
import { StorefrontComponent } from './StorefrontComponents.jsx';
import { ScreenPageBody } from './StorefrontScreens.jsx';

const ALERT_STATES = ['invalid-quantity', 'validation-error', 'error', 'unavailable', 'denied'];
const NAV_ITEMS = ['Home', 'Categories', 'Search', 'Cart', 'Orders', 'Quotes', 'Account'];
const PRODUCT_NOTICE_ID = 'product-state-message';

function ProductPageBody({
  state,
  mockMode = false,
  onAddToCart = null,
  mockNotice = null,
  mockStatus = null,
}) {
  const [resolvedStateId, setResolvedStateId] = useState(state.stateId);

  useEffect(() => {
    setResolvedStateId(state.stateId);
  }, [state.stateId]);

  return (
    <>
      <p className="storefront-action-note" data-testid="pdp-action-note">
        {mockMode
          ? 'Synthetic mock only — Add to cart updates temporary browser-only cart memory; no order, quote, or Salesforce transaction is created. Bundle, set, quote and variation controls are examples only.'
          : 'Preview actions only — Add to cart, Request quote and Add selected products do not create a cart, quote, or order.'}
      </p>
      <div className="product-page-grid">
        <div className="product-page-gallery">
          <StorefrontComponent componentId="CMP-101" stateId={state.stateId} hideNotice mockMode={mockMode} />
        </div>
        <div className="product-page-details">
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
          {mockMode && mockNotice ? <p className="storefront-action-note" data-testid="mock-route-notice">{mockNotice}</p> : null}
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
          {mockMode && mockStatus ? (
            <p className="state-notice state-notice--positive" role="status" data-testid="mock-live-status">{mockStatus}</p>
          ) : null}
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
  componentHandlers = null,
  onAddToCart = null,
  hiddenComponentIds = null,
  mockTopLevelOrder = null,
  mockRouteNotice = null,
  mockStatus = null,
  mockCheckoutSummary = null,
  mockOrders = null,
  onMockCompleteCheckout = null,
  valueOverrides = null,
  labelOverrides = null,
}) {
  const page = pagesCatalog.pages.find((item) => item.id === screenId);
  if (!page) throw new Error(`Unknown page fixture ${screenId}`);
  const state = page.states.find((item) => item.stateId === stateId);
  if (!state) throw new Error(`Unknown page state fixture ${screenId}/${stateId}`);
  const messageRole = ALERT_STATES.includes(stateId) ? 'alert' : 'status';
  const isProduct = page.layout === 'product';
  const isPlaceholder = stateId === 'placeholder';
  const mockMode = mode === 'mock-site';
  const stateTopLevel = mockMode && mockTopLevelOrder
    ? mockTopLevelOrder
    : (page.topLevelByState?.[stateId] || page.topLevelComponentIds);
  const baseVisible = page.visibleComponentIdsByState?.[stateId];
  const visibleComponentIds = hiddenComponentIds && baseVisible
    ? baseVisible.filter((id) => !hiddenComponentIds.includes(id))
    : baseVisible;

  return (
    <main
      className="preview-shell preview-shell--page"
      data-page-screen={page.id}
      data-page-state={stateId}
      data-page-layout={page.layout}
      data-page-placeholder={isPlaceholder ? 'true' : undefined}
    >
      <div className="preview-page preview-page--full">
        {!mockMode ? (
          <header className="preview-header page-preview-header">
            <p className="preview-eyebrow">Synthetic full-page preview</p>
            <h1 className="preview-title">{page.title}</h1>
            <p className="preview-subtitle">Synthetic screen preview. Navigation and unconnected actions are illustrative.</p>
          </header>
        ) : null}
        <div className="storefront-page">
          <header className="storefront-header">
            <span className="storefront-brand">Synthetic Storefront</span>
            <span className="storefront-account">{mockMode ? 'Synthetic buyer (demo)' : 'Buyer account'}</span>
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
              {mockMode ? (
                <h1 id="mock-site-page-title" tabIndex={-1} className="storefront-page-title">{page.title}</h1>
              ) : (
                <h2 className="storefront-page-title">{page.title}</h2>
              )}
              <p className="storefront-page-purpose">{page.purpose}</p>
            </div>
            {isProduct ? (
              <ProductPageBody
                key={`product-${stateId}`}
                state={state}
                mockMode={mockMode}
                onAddToCart={onAddToCart}
                mockNotice={mockRouteNotice}
                mockStatus={mockStatus}
              />
            ) : (
              <>
                <section className="storefront-state-row" aria-label="Page state">
                  {!mockMode ? <p className="storefront-state-label">Page state: {stateId}</p> : null}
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
                  {mockMode && mockRouteNotice ? (
                    <p className="storefront-action-note" data-testid="mock-route-notice">{mockRouteNotice}</p>
                  ) : null}
                  {mockMode && mockStatus ? (
                    <p className="state-notice state-notice--positive" role="status" data-testid="mock-live-status">{mockStatus}</p>
                  ) : null}
                </section>
                {mockMode && page.id === 'SCR-002' && mockCheckoutSummary ? (
                  <section className="screen-component" data-testid="mock-checkout-summary" aria-label="Synthetic checkout summary">
                    <div className="screen-component-head">
                      <h2 className="screen-component-name">Synthetic checkout summary</h2>
                    </div>
                    {mockCheckoutSummary.items.length > 0 ? (
                      <>
                        <dl className="screen-fields">
                          {mockCheckoutSummary.items.map((item) => (
                            <React.Fragment key={item.id}>
                              <div className="screen-field"><dt>Product</dt><dd>{item.title}</dd></div>
                              <div className="screen-field"><dt>Quantity</dt><dd>{item.quantity} units</dd></div>
                              <div className="screen-field"><dt>Demo line total</dt><dd>{item.lineTotal}</dd></div>
                            </React.Fragment>
                          ))}
                          <div className="screen-field"><dt>Demo total</dt><dd>{mockCheckoutSummary.total}</dd></div>
                        </dl>
                        <p className="helper-text">
                          Demo estimate = fixture price × quantity. No tax, shipping or promotions are calculated; no payment is taken.
                        </p>
                        <button
                          type="button"
                          className="btn btn-primary screen-action"
                          data-testid="mock-complete-checkout"
                          onClick={onMockCompleteCheckout}
                        >
                          Complete demo checkout
                        </button>
                      </>
                    ) : (
                      <p className="helper-text">Your cart is empty — nothing to finish in this demo.</p>
                    )}
                  </section>
                ) : null}
                {mockMode && page.id === 'SCR-027' && mockOrders?.length > 0 ? (
                  <section className="screen-component" data-testid="mock-order-summary" aria-label="Synthetic demo orders">
                    <div className="screen-component-head">
                      <h2 className="screen-component-name">Synthetic demo orders</h2>
                    </div>
                    {mockOrders.map((order) => (
                      <dl className="screen-fields" key={order.id}>
                        <div className="screen-field"><dt>Demo order reference</dt><dd>{order.id}</dd></div>
                        <div className="screen-field"><dt>Product</dt><dd>{order.items.map((item) => item.title).join(', ')}</dd></div>
                        <div className="screen-field"><dt>Quantity</dt><dd>{order.quantity} units</dd></div>
                        <div className="screen-field"><dt>Demo total</dt><dd>{order.total}</dd></div>
                      </dl>
                    ))}
                    <p className="helper-text">No payment, fulfillment, shipping or real transaction was created.</p>
                  </section>
                ) : null}
                <ScreenPageBody
                  screenId={page.id}
                  stateId={stateId}
                  topLevelComponentIds={stateTopLevel}
                  componentOrder={page.componentOrder}
                  visibleComponentIds={visibleComponentIds}
                  actionHandlers={actionHandlers}
                  componentHandlers={componentHandlers}
                  valueOverrides={valueOverrides}
                  labelOverrides={labelOverrides}
                />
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
            {!mockMode ? <p className="storefront-footer-notice" data-testid="page-synthetic-notice">{previewNotice.text}</p> : null}
          </footer>
        </div>
      </div>
    </main>
  );
}

export default StorefrontPage;
