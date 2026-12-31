import React, { useEffect, useState } from 'react';
import previewNotice from '../generated/preview-notice.json';
import pagesCatalog from '../generated/storefront-pages.json';
import { StorefrontComponent } from './StorefrontComponents.jsx';
import { ScreenPageBody } from './StorefrontScreens.jsx';

const ALERT_STATES = ['invalid-quantity', 'validation-error', 'error', 'unavailable', 'denied'];
const NAV_ITEMS = ['Home', 'Categories', 'Search', 'Cart', 'Orders', 'Quotes', 'Account'];
const PRODUCT_NOTICE_ID = 'product-state-message';

function ProductPageBody({ state }) {
  const [resolvedStateId, setResolvedStateId] = useState(state.stateId);

  useEffect(() => {
    setResolvedStateId(state.stateId);
  }, [state.stateId]);

  return (
    <>
      <section className="storefront-state-row" aria-label="Product state" data-state-feedback={resolvedStateId}>
        <p className="storefront-state-label">Current state: {resolvedStateId}</p>
        <div className="storefront-product-state" data-testid="page-state-message">
          <StorefrontComponent
            componentId="CMP-114"
            stateId={resolvedStateId}
            noticeId={PRODUCT_NOTICE_ID}
          />
        </div>
      </section>
      <p className="storefront-action-note" data-testid="pdp-action-note">
        Preview actions only — Add to cart, Request quote and Add selected products do not create a cart, quote, or order.
      </p>
      <div className="product-page-grid">
        <div className="product-page-gallery">
          <StorefrontComponent componentId="CMP-101" stateId={state.stateId} hideNotice />
        </div>
        <div className="product-page-details">
          <StorefrontComponent componentId="CMP-102" stateId={state.stateId} hideNotice />
          <StorefrontComponent
            key={`purchase-${state.stateId}`}
            componentId="CMP-108"
            stateId={state.stateId}
            hideNotice
            onResolvedStateChange={setResolvedStateId}
            noticeId={PRODUCT_NOTICE_ID}
          />
        </div>
      </div>
      <div className="product-page-bundle">
        <StorefrontComponent componentId="CMP-111" stateId={state.stateId} hideNotice />
      </div>
    </>
  );
}

export function StorefrontPage({ screenId, stateId }) {
  const page = pagesCatalog.pages.find((item) => item.id === screenId);
  if (!page) throw new Error(`Unknown page fixture ${screenId}`);
  const state = page.states.find((item) => item.stateId === stateId);
  if (!state) throw new Error(`Unknown page state fixture ${screenId}/${stateId}`);
  const messageRole = ALERT_STATES.includes(stateId) ? 'alert' : 'status';
  const isProduct = page.layout === 'product';
  const isPlaceholder = stateId === 'placeholder';
  const stateTopLevel = page.topLevelByState?.[stateId] || page.topLevelComponentIds;
  const visibleComponentIds = page.visibleComponentIdsByState?.[stateId];

  return (
    <main
      className="preview-shell preview-shell--page"
      data-page-screen={page.id}
      data-page-state={stateId}
      data-page-layout={page.layout}
      data-page-placeholder={isPlaceholder ? 'true' : undefined}
    >
      <div className="preview-page preview-page--full">
        <header className="preview-header page-preview-header">
          <p className="preview-eyebrow">Synthetic full-page preview</p>
          <h1 className="preview-title">{page.title}</h1>
          <p className="preview-subtitle">Synthetic screen preview. Navigation and unconnected actions are illustrative.</p>
        </header>
        <div className="storefront-page">
          <header className="storefront-header">
            <span className="storefront-brand">Synthetic Storefront</span>
            <span className="storefront-account">Buyer account</span>
          </header>
          <nav className="storefront-nav" aria-label="Synthetic storefront navigation">
            <ul>
              {NAV_ITEMS.map((item) => (
                <li key={item}><span className="storefront-nav-label">{item}</span></li>
              ))}
            </ul>
          </nav>
          <div className="storefront-content" id="storefront-main">
            <div className="storefront-page-heading">
              <h2 className="storefront-page-title">{page.title}</h2>
              <p className="storefront-page-purpose">{page.purpose}</p>
            </div>
            {isProduct ? (
              <ProductPageBody key={`product-${stateId}`} state={state} />
            ) : (
              <>
                <section className="storefront-state-row" aria-label="Page state">
                  <p className="storefront-state-label">Page state: {stateId}</p>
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
                <ScreenPageBody
                  screenId={page.id}
                  stateId={stateId}
                  topLevelComponentIds={stateTopLevel}
                  componentOrder={page.componentOrder}
                  visibleComponentIds={visibleComponentIds}
                />
              </>
            )}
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
