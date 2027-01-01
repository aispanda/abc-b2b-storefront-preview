import React, { createContext, useContext, useState } from 'react';
import fixtures from '../../fixtures/storefront-screens.fixtures.json';
import slice from '../../fixtures/slice-products.json';
import { DEFERRED_POINT_IDS, isActionComponent } from '../lib/page-applicability.js';
import { ProductImage } from './ProductImage.jsx';
import { ProductCard, Filters } from './StorefrontJourney.jsx';
import { Icon, IconSprite } from './Icon.jsx';
import { copy } from '../lib/ui-copy.js';
import { formatMoney as money } from '../lib/format.js';
import { OrderSummary } from './OrderSummary.jsx';
import { sliceCartTotals } from '../lib/commercial-rules.js';
import { EMPTY_SLICE_FILTER, filterSliceProducts } from '../lib/slice-filter.js';

// SCR-013 populated page story: Filters (CMP-138) and cards
// (CMP-137) share one selection so ticking a facet filters the
// cards, same as the mock site. Empty selection = all products.
const SliceFilterContext = createContext(null);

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

// Buyer replacements (rich slice panels with live buttons) render only
// in pageMode. Component contract stories (!pageMode) keep the generic
// data-owner/data-dp fields and mount no buttons (Grok PR28 B2:
// SCR-001 CMP-120, SCR-013 CMP-136/137/138 contract tests).
function ScreenStatePanel({ screenId, componentId, stateId, pageMode }) {
  const sliceFilter = useContext(SliceFilterContext);
  if (!pageMode || stateId !== 'populated') return null;
  if (screenId === 'SCR-013' && componentId === 'CMP-138') return (
    <Filters variant="slice" facets={slice.facets} products={slice.products}
      sel={sliceFilter?.sel} setSel={sliceFilter?.setSel} />);
  if (screenId === 'SCR-013' && componentId === 'CMP-137') {
    const visible = filterSliceProducts(slice.products, sliceFilter?.sel, slice.facets);
    return (<>
      <p className="slice-products-count" data-testid="slice-products-count" role="status" aria-live="polite">
        {copy(visible.length === 1 ? 'mock.common.productCountOne' : 'mock.common.productsCount', { count: visible.length })}
      </p>
      {visible.length === 0 && (
        <div className="slice-empty" data-testid="slice-empty">
          <p>{copy('mock.common.noProductsFound')}</p>
          <button type="button" className="btn2" onClick={() => sliceFilter?.setSel(EMPTY_SLICE_FILTER)}>
            {copy('mock.common.clearFilters')}
          </button>
        </div>
      )}
      <div className="slice-products" data-testid="slice-products">
        {visible.map(prod => <ProductCard key={prod.id} p={prod} variant="slice" />)}
      </div>
    </>);
  }
  if (screenId === 'SCR-001' && componentId === 'CMP-117') {
    const line = slice.cart.lines[0];
    const prod = slice.products.find((item) => item.id === line.sku);
    return prod ? <ProductImage product={prod} className="slice-cart-image" /> : null;
  }
  if (screenId === 'SCR-001' && componentId === 'CMP-120') {
    // Computed from commercial-rules register, not stored fixture totals
    // (checker verifies the stored slice totals still match).
    const t = sliceCartTotals(slice);
    return (
    <OrderSummary variant="slice" rows={[
      { label: copy('mock.common.subtotal'), value: t.subtotal },
      { label: copy('mock.common.promotionCoupon', { code: t.couponCode }), value: -t.disc },
      { label: copy('mock.common.shipping'), value: t.shipping },
      { label: copy('mock.common.tax'), value: t.tax },
      { label: copy('mock.common.total'), value: t.total, grand: true },
    ]} />); }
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
    'CMP-119': copy('mock.common.remove'),
    'CMP-124': copy('mock.common.checkout'),
    'CMP-125': copy('mock.common.requestQuote'),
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
      {root && <IconSprite />}
      {!buyerMode ? (
        <div className="screen-component-head">
          {!pageMode ? <span className="screen-component-kind">{component.lwrComponent}</span> : null}
          <h2 className="screen-component-name">{component.name}</h2>
          {isGap ? <span className="screen-gap-badge">{copy('storybook.gap.badge')}</span> : null}
          {disabled && !action ? <span className="screen-disabled-badge">{copy('storybook.state.disabledBadge')}</span> : null}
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
      <ScreenStatePanel screenId={screen.id} componentId={component.id} stateId={stateId} pageMode={pageMode} />
      {fields.length > 0 && !(pageMode && stateId === 'populated' && ((screen.id === 'SCR-013' && component.id === 'CMP-137') || (screen.id === 'SCR-001' && component.id === 'CMP-120'))) && (
        <dl className="screen-fields">
          {fields.map((point) => (
            <div key={point.id} data-dp={point.id} data-owner={component.id} className={`screen-field screen-field--${point.kind}`}>
              <dt>{buyerMode ? ({
                'Cart line product name': copy('mock.common.product'),
                'Cart line total': copy('storybook.buyer.lineTotal'),
                'Cart line quantity': copy('mock.common.quantity'),
                'Coupon code placeholder': copy('mock.common.couponCode'),
                'Applied promotion adjustment': copy('storybook.buyer.promotionApplied'),
                'Cart product subtotal': copy('mock.common.subtotal'),
                'Cart quote help': copy('storybook.buyer.quoteHelp'),
              }[point.name] || point.name) : point.name}</dt>
              <dd><FieldValue point={{ ...point, value: valueOverrides?.[point.id] ?? point.value }} /></dd>
            </div>
          ))}
        </dl>
      )}
      {action && (buyerMode ? (
        <button
          type="button"
          className={`btn screen-action${component.id === 'CMP-124' ? ' btn-primary' : component.id === 'CMP-119' ? ' screen-action--icon-only' : ' btn-secondary'}`}
          disabled={disabled}
          onClick={actionHandler?.onClick}
          aria-label={component.id === 'CMP-119' ? copy('mock.common.remove') : undefined}
          title={component.id === 'CMP-119' ? copy('mock.common.remove') : undefined}
        >
          {component.id === 'CMP-119' ? (
            <Icon name="trash" />
          ) : buyerActionLabel}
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
            {copy('storybook.action.gapNote', { state: copy(disabled ? 'storybook.state.disabled' : 'storybook.state.enabled') })}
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
            {copy('storybook.action.previewNote', { state: copy(disabled ? 'storybook.state.disabled' : 'storybook.state.enabled') })}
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
  const [sliceSel, setSliceSel] = useState(EMPTY_SLICE_FILTER);
  const visibleSet = visibleComponentIds ? new Set(visibleComponentIds) : null;
  const orderedIds = (topLevelComponentIds
    || Object.values(screen.components)
      .filter((component) => component.parentIds.includes(screenId))
      .map((component) => component.id)
      .sort())
    .filter((componentId) => !visibleSet || visibleSet.has(componentId));
  return (
    <SliceFilterContext.Provider value={{ sel: sliceSel, setSel: setSliceSel }}>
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
    </SliceFilterContext.Provider>
  );
}

export default ScreenComponent;
