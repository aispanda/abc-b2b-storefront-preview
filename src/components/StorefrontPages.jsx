import React from 'react';
import previewNotice from '../generated/preview-notice.json';
import pagesCatalog from '../generated/storefront-pages.json';
import { StorefrontComponent } from './StorefrontComponents.jsx';
import { ScreenPageBody } from './StorefrontScreens.jsx';

const ALERT_STATES = ['invalid-quantity', 'validation-error', 'error', 'unavailable', 'denied'];
const NAV_ITEMS = ['Home', 'Categories', 'Search', 'Cart', 'Orders', 'Quotes', 'Account'];

function ProductPageBody({ state }) {
  return (
    <>
      <section className="storefront-state-row" aria-label="Product state">
        <p className="storefront-state-label">Page state: {state.stateId}</p>
        <div className="storefront-product-state" data-testid="page-state-message">
          <StorefrontComponent componentId="CMP-114" stateId={state.stateId} />
        </div>
      </section>
      <div className="product-page-grid">
        <div className="product-page-gallery">
          <StorefrontComponent componentId="CMP-101" stateId={state.stateId} hideNotice />
        </div>
        <div className="product-page-details">
          <StorefrontComponent componentId="CMP-102" stateId={state.stateId} hideNotice />
          <StorefrontComponent componentId="CMP-108" stateId={state.stateId} hideNotice />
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
          <p className="preview-eyebrow">{page.id} / full page</p>
          <h1 className="preview-title">{page.title}</h1>
          <p className="preview-subtitle">Full-page synthetic composition from frozen registers. Storefront chrome, components and state message follow the screen register.</p>
          <p className="story-meta">Synthetic fixture: {page.id} | {page.title} | state {stateId} | {state.trigger}</p>
        </header>
        <div className="storefront-page">
          <header className="storefront-header">
            <a className="storefront-brand" href="#storefront-main">Synthetic Storefront</a>
            <span className="storefront-account">Buyer account</span>
          </header>
          <nav className="storefront-nav" aria-label="Synthetic storefront navigation">
            <ul>
              {NAV_ITEMS.map((item) => (
                <li key={item}><a href="#storefront-main">{item}</a></li>
              ))}
            </ul>
          </nav>
          <div className="storefront-content" id="storefront-main">
            <div className="storefront-page-heading">
              <p className="storefront-breadcrumb">Storefront / {page.id} / {stateId}</p>
              <h2 className="storefront-page-title">{page.title}</h2>
              <p className="storefront-page-purpose">{page.purpose}</p>
              <p className="storefront-page-route">Route: {page.route}</p>
            </div>
            {isProduct ? (
              <ProductPageBody state={state} />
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
                />
              </>
            )}
            <div className="storefront-page-meta">
              <p><strong>Next step:</strong> {state.nextAction}</p>
              <p><strong>Trigger:</strong> {state.trigger}</p>
            </div>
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
