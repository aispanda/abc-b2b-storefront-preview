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
function SlicePanel({ screenId, componentId, stateId }) {
  if (stateId !== 'populated') return null;
  if (screenId === 'SCR-013' && componentId === 'CMP-138') return (
    <div className="slice-panel" data-testid="slice-filters">
      {Object.entries(slice.facets).map(([name, values]) => (
        <div key={name}><h3>{name[0].toUpperCase()+name.slice(1)}</h3><ul>{values.map(v=><li key={v}>{v}</li>)}</ul></div>
      ))}
    </div>);
  if (screenId === 'SCR-013' && componentId === 'CMP-137') return (
    <div className="slice-products" data-testid="slice-products">
      {slice.products.map(prod => (
        <article key={prod.id} className="slice-product">
          <h3>{prod.name}</h3>
          <p>{prod.brand} · {prod.category} · {prod.id}</p>
          <p><strong>{money(prod.price)}</strong>{prod.listPrice ? <> <s>{money(prod.listPrice)}</s></> : null} · {prod.uom}</p>
          <p>{prod.stock > 0 ? `In stock: ${prod.stock.toLocaleString()}` : 'Out of stock'}{prod.rating ? ` · Rating ${prod.rating} (${prod.reviews} reviews)` : ''}</p>
          {prod.attributes ? <p>{Object.entries(prod.attributes).map(([k,v])=>`${k}: ${v}`).join(' · ')}</p> : null}
          <p>Quantity: min {prod.quantityRule.min}, max {prod.quantityRule.max}, step {prod.quantityRule.step}</p>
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

  return (
    <section
      className={`screen-component${root ? ' screen-component--root' : ''}${isGap ? ' screen-component--gap' : ''}${disabled ? ' screen-component--disabled' : ''}`}
      data-screen={screen.id}
      data-component={component.id}
      data-state={stateId}
      data-leaf={component.leaf ? 'true' : 'false'}
      data-disposition={component.disposition}
      data-disabled={disabled ? 'true' : 'false'}
      aria-label={component.name}
      aria-busy={stateId === 'loading' ? 'true' : undefined}
    >
      <div className="screen-component-head">
        {!pageMode ? <span className="screen-component-kind">{component.lwrComponent}</span> : null}
        <h2 className="screen-component-name">{component.name}</h2>
        {isGap ? <span className="screen-gap-badge">GAP placeholder</span> : null}
        {disabled && !action ? <span className="screen-disabled-badge">Disabled in this state</span> : null}
      </div>
      {isGap && component.notes ? <p className="screen-gap-note">{component.notes}</p> : null}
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
      {fields.length > 0 && !(screen.id === 'SCR-013' && component.id === 'CMP-137' && stateId === 'populated') && (
        <dl className="screen-fields">
          {fields.map((point) => (
            <div key={point.id} data-dp={point.id} data-owner={component.id} className={`screen-field screen-field--${point.kind}`}>
              <dt>{point.name}</dt>
              <dd><FieldValue point={{ ...point, value: valueOverrides?.[point.id] ?? point.value }} /></dd>
            </div>
          ))}
        </dl>
      )}
      {action && (actionHandler ? (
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
