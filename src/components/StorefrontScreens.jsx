import React from 'react';
import fixtures from '../../fixtures/storefront-screens.fixtures.json';
import slice from '../../fixtures/slice-products.json';
import { DEFERRED_POINT_IDS, isActionComponent } from '../lib/page-applicability.js';

function visibleDataPoints(screen, componentId, stateId) {
  return Object.values(screen.dataPoints).filter(
    (point) => point.componentIds.includes(componentId)
      && point.shownInStateIds.includes(stateId)
      && !DEFERRED_POINT_IDS.has(point.id),
  );
}

function FieldValue({ point }) {
  if (point.kind === 'image') {
    return (
      <span className="media-placeholder media-placeholder--ready screen-media" role="img" aria-label={point.value}>
        <span>{point.value}</span>
      </span>
    );
  }
  if (point.kind === 'placeholder') {
    return <span className="screen-control">{point.value}</span>;
  }
  if (point.kind === 'currency' || point.kind === 'number') {
    return <strong className="screen-value">{point.value}</strong>;
  }
  return <span className="screen-value">{point.value}</span>;
}

const money = (v) => v == null ? 'Price on request' : `$${v.toFixed(2)}`;

function SliceFilters() {
  const [selected, setSelected] = React.useState({ category: ['PPE'], brand: [], price: '$10-$25' });
  const counts = {
    category: { PPE: 2, Injection: 1, 'Wound Care': 0 },
    brand: { 'MedSupply Pro': 1, ClinicalWorks: 1, SafeAir: 1 },
    price: { 'Under $10': 1, '$10-$25': 1, '$25+': 0 },
  };
  const toggle = (group, value) => setSelected((current) => ({
    ...current,
    [group]: current[group].includes(value)
      ? current[group].filter((item) => item !== value)
      : [...current[group], value],
  }));
  const clearAll = () => setSelected({ category: [], brand: [], price: '' });
  const hasSelection = selected.category.length > 0 || selected.brand.length > 0 || selected.price !== '';
  return (
    <form className="slice-filters" data-testid="slice-filters" aria-label="Product filters" onSubmit={(event) => event.preventDefault()}>
      {['category', 'brand'].map((group) => (
        <fieldset key={group} className="slice-filter-group">
          <legend>{group[0].toUpperCase() + group.slice(1)}</legend>
          {slice.facets[group].map((value) => (
            <label key={value} className="slice-filter-option">
              <span>
                <input
                  type="checkbox"
                  name={group}
                  value={value}
                  checked={selected[group].includes(value)}
                  onChange={() => toggle(group, value)}
                />{' '}
                {value}
              </span>
              <span className="slice-filter-count" aria-label={`${counts[group][value]} products`}>{counts[group][value]}</span>
            </label>
          ))}
        </fieldset>
      ))}
      <fieldset className="slice-filter-group">
        <legend>Price</legend>
        {slice.facets.price.map((value) => (
          <label key={value} className="slice-filter-option">
            <span>
              <input
                type="radio"
                name="price"
                value={value}
                checked={selected.price === value}
                onChange={() => setSelected((current) => ({ ...current, price: value }))}
              />{' '}
              {value}
            </span>
            <span className="slice-filter-count" aria-label={`${counts.price[value]} products`}>{counts.price[value]}</span>
          </label>
        ))}
      </fieldset>
      <button type="button" className="slice-filter-clear" onClick={clearAll} disabled={!hasSelection}>
        Clear all filters
      </button>
    </form>
  );
}

function SlicePanel({ screenId, componentId, stateId }) {
  if (stateId !== 'populated') return null;
  if (screenId === 'SCR-013' && componentId === 'CMP-138') return <SliceFilters />;
  if (screenId === 'SCR-013' && componentId === 'CMP-137') return (
    <div className="slice-products" data-testid="slice-products">
      {slice.products.map(prod => (
        <article key={prod.id} className="slice-product" data-testid="slice-product-card">
          <h2>{prod.name}</h2>
          <dl className="slice-product-fields">
            <div><dt>State</dt><dd><strong>{prod.price == null ? 'Price on request' : prod.stock === 0 ? 'Out of stock' : 'Available'}</strong></dd></div>
            <div><dt>Brand</dt><dd>{prod.brand}</dd></div>
            <div><dt>Category</dt><dd>{prod.category}</dd></div>
            <div><dt>SKU</dt><dd>{prod.id}</dd></div>
            <div><dt>Rating</dt><dd>{prod.rating ? `${prod.rating} (${prod.reviews} reviews)` : 'No reviews yet'}</dd></div>
            <div><dt>Price</dt><dd><strong>{money(prod.price)}</strong>{prod.listPrice ? <> <s>{money(prod.listPrice)}</s></> : null}</dd></div>
            <div><dt>Stock</dt><dd>{prod.stock > 0 ? `In stock: ${prod.stock.toLocaleString()}` : 'Out of stock'}</dd></div>
            <div><dt>Unit</dt><dd>{prod.uom}</dd></div>
            <div><dt>Size</dt><dd>{prod.attributes?.size || 'Standard'}</dd></div>
            <div><dt>Material</dt><dd>{prod.attributes?.material || 'Not specified'}{prod.attributes?.latexFree ? ' · Latex-free' : ''}</dd></div>
            <div><dt>Quantity</dt><dd>Min {prod.quantityRule.min}, max {prod.quantityRule.max}, step {prod.quantityRule.step}</dd></div>
          </dl>
          <button
            type="button"
            className={`btn slice-product-action${prod.price != null && prod.stock > 0 ? ' btn-primary' : ' btn-secondary'}`}
            disabled={prod.stock === 0}
          >
            {prod.price == null ? 'Request quote' : prod.stock === 0 ? 'Out of stock' : 'Add to cart'}
          </button>
        </article>))}
    </div>);
  if (screenId === 'SCR-001' && componentId === 'CMP-120') return (
    <dl className="slice-panel" data-testid="slice-cart-summary">
      <div><dt>Subtotal</dt><dd>{money(slice.cart.subtotal)}</dd></div>
      <div><dt>Promotion ({slice.cart.coupon})</dt><dd>{money(slice.cart.promotion)}</dd></div>
      <div><dt>Shipping</dt><dd>{money(slice.cart.shipping)}</dd></div>
      <div><dt>Tax</dt><dd>{money(slice.cart.tax)}</dd></div>
      <div><dt>Total</dt><dd><strong>{money(slice.cart.total)}</strong></dd></div>
    </dl>);
  return null;
}

function ScreenNode({
  screen,
  componentId,
  stateId,
  root = false,
  pageMode = false,
  componentOrder = null,
  visibleComponentIds = null,
  actionHandlers = null,
  valueOverrides = null,
}) {
  const component = screen.components[componentId];
  const state = screen.states.find((item) => item.stateId === stateId);
  if (!component || !state) throw new Error(`Unknown screen fixture ${screen.id}/${componentId}/${stateId}`);
  if (pageMode && visibleComponentIds && !visibleComponentIds.has(componentId)) return null;
  const visible = visibleDataPoints(screen, componentId, stateId);
  const messages = visible.filter((point) => point.kind === 'message' && (!pageMode || point.value !== state.message));
  const fields = visible.filter((point) => point.kind !== 'message');
  const action = isActionComponent(component);
  const disabled = state.disabledComponentIds.includes(component.id);
  const alertState = ['invalid-quantity', 'validation-error', 'error', 'unavailable', 'denied'].includes(stateId);
  const isGap = component.disposition === 'gap';
  const candidateHandler = action && !isGap ? actionHandlers?.[component.id] : null;
  const actionHandler = typeof candidateHandler?.onClick === 'function' ? candidateHandler : null;
  const orderIndex = componentOrder ? new Map(componentOrder.map((id, index) => [id, index])) : null;
  const orderedChildIds = pageMode && orderIndex
    ? [...component.childIds].sort((a, b) => (orderIndex.get(a) ?? 999) - (orderIndex.get(b) ?? 999))
    : component.childIds;
  const renderedChildIds = pageMode && visibleComponentIds
    ? orderedChildIds.filter((childId) => visibleComponentIds.has(childId))
    : orderedChildIds;
  const buyerMode = pageMode && stateId === 'populated' && ['SCR-001', 'SCR-013'].includes(screen.id);
  if (buyerMode && component.id === 'CMP-126') return null;
  const buyerActionLabel = {
    'CMP-119': 'Remove',
    'CMP-124': 'Checkout',
    'CMP-125': 'Request quote',
  }[component.id] || component.name.replace(/ button$| action$/i, '');

  return (
    <section
      className={`screen-component${root ? ' screen-component--root' : ''}${isGap ? ' screen-component--gap' : ''}${disabled ? ' screen-component--disabled' : ''}${buyerMode ? ' screen-component--buyer' : ''}`}
      data-screen={screen.id}
      data-component={component.id}
      data-state={stateId}
      data-leaf={component.leaf ? 'true' : 'false'}
      data-disposition={component.disposition}
      data-disabled={disabled ? 'true' : 'false'}
      aria-label={component.name}
      aria-busy={stateId === 'loading' ? 'true' : undefined}
    >
      {!buyerMode ? (
        <div className="screen-component-head">
          {!pageMode ? <span className="screen-component-kind">{component.lwrComponent}</span> : null}
          <h2 className="screen-component-name">{component.name}</h2>
          {isGap ? <span className="screen-gap-badge">GAP placeholder</span> : null}
          {disabled && !action ? <span className="screen-disabled-badge">Disabled in this state</span> : null}
        </div>
      ) : null}
      {!buyerMode && isGap && component.notes ? <p className="screen-gap-note">{component.notes}</p> : null}
      {messages.map((point) => (
        <p
          key={point.id}
          data-dp={point.id}
          data-owner={component.id}
          className={`state-notice state-notice--${point.value === state.message ? state.noticeTone : 'neutral'}`}
          role={alertState ? 'alert' : 'status'}
        >
          {point.value}
        </p>
      ))}
      <SlicePanel screenId={screen.id} componentId={component.id} stateId={stateId} />
      {fields.length > 0 && !(stateId === 'populated' && ((screen.id === 'SCR-013' && component.id === 'CMP-137') || (screen.id === 'SCR-001' && component.id === 'CMP-120'))) && (
        <dl className="screen-fields">
          {fields.map((point) => (
            <div key={point.id} data-dp={point.id} data-owner={component.id} className={`screen-field screen-field--${point.kind}`}>
              <dt>{buyerMode ? ({
                'Cart line product name': 'Product',
                'Cart line total': 'Line total',
                'Cart line quantity': 'Quantity',
                'Coupon code placeholder': 'Coupon code',
                'Applied promotion adjustment': 'Promotion applied',
                'Cart product subtotal': 'Subtotal',
                'Cart quote help': 'Need a quote?',
              }[point.name] || point.name) : point.name}</dt>
              <dd><FieldValue point={{ ...point, value: valueOverrides?.[point.id] ?? point.value }} /></dd>
            </div>
          ))}
        </dl>
      )}
      {action && (buyerMode ? (
        <button
          type="button"
          className={`btn screen-action${component.id === 'CMP-124' ? ' btn-primary' : ' btn-secondary'}`}
          disabled={disabled}
          onClick={actionHandler?.onClick}
        >
          {buyerActionLabel}
        </button>
      ) : actionHandler ? (
        <button
          type="button"
          className="btn btn-primary screen-action"
          disabled={disabled}
          onClick={actionHandler.onClick}
        >
          {component.name}
        </button>
      ) : isGap ? (
        <div
          className="screen-action-placeholder"
          data-action-placeholder="true"
          data-fixture-disabled={disabled ? 'true' : 'false'}
        >
          <span className="screen-action-label">{component.name}</span>
          <span className="screen-action-note">
            GAP placeholder — static example; no action connected; fixture state: {disabled ? 'disabled' : 'enabled'}.
          </span>
        </div>
      ) : (
        <div
          className="screen-action-example"
          data-action-example="true"
          data-fixture-disabled={disabled ? 'true' : 'false'}
        >
          <span className="screen-action-label">{component.name}</span>
          <span className="screen-action-note">
            Preview example — static only; no action connected; fixture state: {disabled ? 'disabled' : 'enabled'}.
          </span>
        </div>
      ))}
      {renderedChildIds.length > 0 && (
        <div className="screen-children">
          {renderedChildIds.map((childId) => (
            <ScreenNode
              key={childId}
              screen={screen}
              componentId={childId}
              stateId={stateId}
              pageMode={pageMode}
              componentOrder={componentOrder}
              visibleComponentIds={visibleComponentIds}
              actionHandlers={actionHandlers}
              valueOverrides={valueOverrides}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export function ScreenComponent({ screenId, componentId, stateId }) {
  const screen = fixtures.screens[screenId];
  if (!screen) throw new Error(`Unknown screen fixture ${screenId}`);
  if (!screen.components[componentId]) throw new Error(`Unknown component fixture ${screenId}/${componentId}`);
  if (!screen.states.some((state) => state.stateId === stateId)) throw new Error(`Unknown state fixture ${screenId}/${stateId}`);
  return (
    <div className="screen-preview">
      <ScreenNode screen={screen} componentId={componentId} stateId={stateId} root />
    </div>
  );
}

export function ScreenPageBody({
  screenId,
  stateId,
  topLevelComponentIds = null,
  componentOrder = null,
  visibleComponentIds = null,
  actionHandlers = null,
  valueOverrides = null,
}) {
  const screen = fixtures.screens[screenId];
  if (!screen) throw new Error(`Unknown screen fixture ${screenId}`);
  if (!screen.states.some((state) => state.stateId === stateId)) throw new Error(`Unknown state fixture ${screenId}/${stateId}`);
  const visibleSet = visibleComponentIds ? new Set(visibleComponentIds) : null;
  const orderedIds = (topLevelComponentIds
    || Object.values(screen.components)
      .filter((component) => component.parentIds.includes(screenId))
      .map((component) => component.id)
      .sort())
    .filter((componentId) => !visibleSet || visibleSet.has(componentId));
  return (
    <div className="screen-page-body" data-page-body>
      {orderedIds.map((componentId) => (
        <ScreenNode
          key={componentId}
          screen={screen}
          componentId={componentId}
          stateId={stateId}
          root
          pageMode
          componentOrder={componentOrder}
          visibleComponentIds={visibleSet}
          actionHandlers={actionHandlers}
          valueOverrides={valueOverrides}
        />
      ))}
    </div>
  );
}

export default ScreenComponent;
