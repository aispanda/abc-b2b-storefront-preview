import React from 'react';
import fixtures from '../../fixtures/storefront-screens.fixtures.json';
import slice from '../../fixtures/slice-products.json';
import { DEFERRED_POINT_IDS, isActionComponent } from '../lib/page-applicability.js';
import { ProductImage } from './ProductImage.jsx';
import { Icon, IconSprite } from './Icon.jsx';
import { copy } from '../lib/ui-copy.js';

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

const money = (v) => v == null ? copy('mock.common.priceOnRequest') : `$${v.toFixed(2)}`;

function SliceFilters() {
  const [selected, setSelected] = React.useState({ category: [slice.facets.category[0]], brand: [], price: slice.facets.price[1] });
  const countBy = (fn) => slice.products.reduce((acc, prod) => { const k = fn(prod); if (k) acc[k] = (acc[k] || 0) + 1; return acc; }, {});
  const counts = {
    category: countBy((prod) => prod.category.split(' /')[0]),
    brand: countBy((prod) => prod.brand),
    price: countBy((prod) => prod.price == null ? null : prod.price < 10 ? slice.facets.price[0] : prod.price <= 25 ? slice.facets.price[1] : slice.facets.price[2]),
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
    <form className="slice-filters" data-testid="slice-filters" aria-label={copy('storybook.filters.productFilters')} onSubmit={(event) => event.preventDefault()}>
      {['category', 'brand'].map((group) => (
        <fieldset key={group} className="slice-filter-group">
          <legend>{copy(group === 'category' ? 'mock.common.category' : 'mock.common.brand')}</legend>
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
              <span className="slice-filter-count" aria-label={copy('mock.common.productsCount', { count: counts[group][value] || 0 })}>{counts[group][value] || 0}</span>
            </label>
          ))}
        </fieldset>
      ))}
      <fieldset className="slice-filter-group">
        <legend>{copy('storybook.filters.price')}</legend>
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
            <span className="slice-filter-count" aria-label={copy('mock.common.productsCount', { count: counts.price[value] || 0 })}>{counts.price[value] || 0}</span>
          </label>
        ))}
      </fieldset>
      {hasSelection && (
        <div className="slice-filter-chips" aria-label={copy('mock.common.appliedFilters')}>
          {[...selected.category, ...selected.brand, ...(selected.price ? [selected.price] : [])].map((value) => (
            <button type="button" key={value} className="slice-filter-chip" aria-label={copy('mock.common.removeFilter', { value })}
              onClick={() => setSelected((current) => ({
                category: current.category.filter((item) => item !== value),
                brand: current.brand.filter((item) => item !== value),
                price: current.price === value ? '' : current.price,
              }))}>{value} <Icon name="close" /></button>
          ))}
        </div>
      )}
      <button type="button" className="slice-filter-clear" onClick={clearAll} disabled={!hasSelection}>
        {copy('mock.common.clearAllFilters')}
      </button>
    </form>
  );
}

function SliceProductCard({ prod }) {
  const state = prod.price == null ? 'price-on-request' : prod.stock === 0 ? 'out-of-stock' : 'available';
  const rule = prod.quantityRule || { min: 1, max: 100, step: 1 };
  const [qty, setQty] = React.useState(rule.min);
  const valid = Number.isFinite(qty) && qty >= rule.min && qty <= rule.max && (qty - rule.min) % rule.step === 0;
  const stepBy = (d) => setQty(Math.min(rule.max, Math.max(rule.min, (Number(qty) || rule.min) + d * rule.step)));
  return (
    <article className="slice-product" data-testid="slice-product-card" data-state={state}>
      <div className="slice-product-media">
        <ProductImage product={prod} />
        <span className={`slice-product-badge slice-product-badge--${state}`}>
          {state === 'available' ? <><Icon name="check" /> {copy('storybook.card.inStockBadge')}</> : state === 'out-of-stock' ? copy('storybook.card.outOfStockBadge') : copy('storybook.card.priceOnRequestBadge')}
        </span>
      </div>
      <p className="slice-product-sku">{prod.id}</p>
      <h2 className="slice-product-title">{prod.name}</h2>
      <p className="slice-product-meta">{prod.brand} · {prod.rating ? <><Icon name="star" /> {prod.rating} {copy('mock.common.reviews', { count: prod.reviews })}</> : copy('storybook.card.noReviews')}</p>
      <p className="slice-product-price"><strong>{money(prod.price)}</strong>{prod.listPrice ? <> <s>{money(prod.listPrice)}</s></> : null} <span>/ {prod.uom}</span></p>
      <p className="slice-product-stock">{prod.stock > 0 ? copy('storybook.card.inStockCount', { count: prod.stock.toLocaleString() }) : copy('mock.common.outOfStock')}</p>
      <div className="slice-product-footer">
        {state === 'available' && (
          <span className="slice-stepper">
            <button type="button" aria-label={copy('mock.common.decreaseQuantity', { name: prod.name })} disabled={qty <= rule.min} onClick={() => stepBy(-1)}>−</button>
            <input aria-label={copy('mock.common.quantityFor', { name: prod.name })} type="number" inputMode="numeric" min={rule.min} max={rule.max} step={rule.step}
              value={qty} onFocus={(e) => e.target.select()} onChange={(e) => setQty(e.target.value === '' ? '' : Number(e.target.value))} />
            <button type="button" aria-label={copy('mock.common.increaseQuantity', { name: prod.name })} disabled={qty >= rule.max} onClick={() => stepBy(1)}>+</button>
          </span>)}
        <button type="button" disabled={state === 'out-of-stock' || (state === 'available' && !valid)}
          className={`btn slice-product-action${state === 'available' ? ' btn-primary' : ' btn-secondary'}`}>
          {state === 'price-on-request' ? copy('mock.common.requestQuote') : state === 'out-of-stock' ? copy('mock.common.outOfStock') : <><Icon name="cart" /> {copy('mock.common.addToCart')}</>}
        </button>
      </div>
    </article>);
}

function SlicePanel({ screenId, componentId, stateId }) {
  if (stateId !== 'populated') return null;
  if (screenId === 'SCR-013' && componentId === 'CMP-138') return <SliceFilters />;
  if (screenId === 'SCR-013' && componentId === 'CMP-137') return (
    <div className="slice-products" data-testid="slice-products">
      {slice.products.map(prod => <SliceProductCard key={prod.id} prod={prod} />)}
    </div>);
  if (screenId === 'SCR-001' && componentId === 'CMP-117') {
    const line = slice.cart.lines[0];
    const prod = slice.products.find((item) => item.id === line.sku);
    return prod ? <ProductImage product={prod} className="slice-cart-image" /> : null;
  }
  if (screenId === 'SCR-001' && componentId === 'CMP-120') return (
    <dl className="slice-panel" data-testid="slice-cart-summary">
      <div><dt>{copy('mock.common.subtotal')}</dt><dd>{money(slice.cart.subtotal)}</dd></div>
      <div><dt>{copy('mock.common.promotionCoupon', { code: slice.cart.coupon })}</dt><dd>{money(slice.cart.promotion)}</dd></div>
      <div><dt>{copy('mock.common.shipping')}</dt><dd>{money(slice.cart.shipping)}</dd></div>
      <div><dt>{copy('mock.common.tax')}</dt><dd>{money(slice.cart.tax)}</dd></div>
      <div><dt>{copy('mock.common.total')}</dt><dd><strong>{money(slice.cart.total)}</strong></dd></div>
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
      <SlicePanel screenId={screen.id} componentId={component.id} stateId={stateId} />
      {fields.length > 0 && !(stateId === 'populated' && ((screen.id === 'SCR-013' && component.id === 'CMP-137') || (screen.id === 'SCR-001' && component.id === 'CMP-120'))) && (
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
