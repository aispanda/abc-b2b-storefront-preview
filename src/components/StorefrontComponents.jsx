import React, { useEffect, useId, useState } from 'react';
import { QuantitySelector } from './QuantitySelector.jsx';
import { propsForStateId } from '../lib/quantity-presentation.js';
import { resolveQuantityState } from '../lib/quantity.js';
import catalog from '../generated/storefront-components.json';
import fixtures from '../../fixtures/storefront-components.fixtures.json';
import slice from '../../fixtures/slice-products.json';
import { ProductImage, resolveProductImage } from './ProductImage.jsx';
import { copy } from '../lib/ui-copy.js';

const product = fixtures.product;
const uiCopy = catalog.uiCopy;
const dataPointById = Object.fromEntries(catalog.dataPoints.map((point) => [point.id, point]));
const catalogById = Object.fromEntries(catalog.components.map((component) => [component.id, component]));

function stateFor(stateId) {
  return fixtures.states.find((state) => state.stateId === stateId) || fixtures.states[1];
}

function disabledFor(stateId, componentId) {
  return stateFor(stateId).disabledComponentIds.includes(componentId);
}

function dataPointVisible(dataPointId, stateId) {
  return Boolean(dataPointById[dataPointId]?.shownInStateIds.includes(stateId));
}

function componentVisibleInState(componentId, stateId) {
  const component = catalogById[componentId];
  if (!component || !component.dataPointIds.length) return false;
  return component.dataPointIds.some((dataPointId) => dataPointVisible(dataPointId, stateId));
}

function StateMessage({ stateId, container = false, suppress = false }) {
  if (suppress) return null;
  return (
    <p
      className="component-muted"
      {...(container ? { 'data-container-message': '' } : { 'data-leaf-message': '' })}
    >
      {stateFor(stateId).message}
    </p>
  );
}

function ProductMediaGallery({ stateId, hideMessages = false, hideNotice = false }) {
  const [selectedView, setSelectedView] = useState(0);
  if (dataPointVisible('DP-105', stateId)) {
    return (
      <div className="media-placeholder" role="img" aria-label={product.imagePlaceholder}>
        <span>{product.imagePlaceholder}</span>
      </div>
    );
  }
  if (dataPointVisible('DP-104', stateId)) {
    const sliceProduct = slice.products.find((item) => item.detailImageUrl) || slice.products[0];
    const views = [
      { src: resolveProductImage(sliceProduct?.imageUrl), alt: sliceProduct?.imageAlt || copy('storybook.common.productImage'), label: copy('storybook.gallery.mainView') },
      { src: resolveProductImage(sliceProduct?.detailImageUrl), alt: sliceProduct?.detailImageAlt || copy('storybook.common.productImage'), label: copy('storybook.gallery.detailView') },
    ].filter((view) => view.src);
    if (!views.length) {
      return <ProductImage product={sliceProduct} className="slice-pdp-image" />;
    }
    const active = views[Math.min(selectedView, views.length - 1)];
    return (
      <div className="slice-pdp-gallery">
        <img
          className="slice-pdp-image"
          src={active.src}
          alt={active.alt}
          loading="lazy"
          data-testid="product-image"
        />
        {views.length > 1 ? (
          <div className="slice-pdp-thumbs" role="group" aria-label={copy('storybook.gallery.views')}>
            {views.map((view, index) => (
              <button
                key={view.label}
                type="button"
                className="slice-pdp-thumb-btn"
                aria-label={copy('storybook.gallery.viewLabel', { label: view.label.toLowerCase(), alt: view.alt })}
                aria-pressed={index === selectedView}
                data-testid={`product-image-thumb-${index}`}
                onClick={() => setSelectedView(index)}
              >
                <img className="slice-pdp-thumb" src={view.src} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        ) : null}
      </div>
    );
  }
  return hideMessages ? null : <StateMessage stateId={stateId} suppress={hideNotice} />;
}

function ProductTitle({ stateId, hideMessages = false, hideNotice = false }) {
  if (dataPointVisible('DP-101', stateId)) return <h2 className="product-title">{product.title}</h2>;
  return hideMessages ? null : <StateMessage stateId={stateId} suppress={hideNotice} />;
}

function ProductPrice({ stateId }) {
  if (!dataPointVisible('DP-106', stateId)) return null;
  return (
    <div className="price-block">
      <strong>{product.price}</strong>
      <span>{uiCopy['storefront.pdp.price.help']}</span>
    </div>
  );
}

function ProductDescription({ stateId, hideMessages = false, hideNotice = false }) {
  if (dataPointVisible('DP-102', stateId)) {
    return <p className="product-description">{product.description}</p>;
  }
  return hideMessages ? null : <StateMessage stateId={stateId} suppress={hideNotice} />;
}

function VariationSelector({ stateId, hideMessages = false, hideNotice = false, mockMode = false }) {
  const selectId = useId();
  if (!dataPointVisible('DP-108', stateId)) {
    return hideMessages ? null : <StateMessage stateId={stateId} suppress={hideNotice} />;
  }
  return (
    <div className="field-group">
      <label className="field-label" htmlFor={selectId}>{product.variationLabel}</label>
      <select id={selectId} className="component-select" defaultValue={product.variations[0]} disabled={mockMode}>
        {product.variations.map((variation) => (
          <option key={variation} value={variation}>{variation}</option>
        ))}
      </select>
      {mockMode ? <p className="helper-text">{copy('storybook.variation.illustrative')}</p> : null}
    </div>
  );
}

function AddToCart({ stateId, hideMessages = false, hideNotice = false, onAddToCart = undefined }) {
  if (stateId === 'unavailable') {
    return hideMessages ? null : <StateMessage stateId={stateId} suppress={hideNotice} />;
  }
  return (
    <button
      type="button"
      className="btn btn-primary"
      disabled={disabledFor(stateId, 'CMP-109')}
      onClick={onAddToCart}
    >
      {uiCopy['storefront.pdp.addToCart.label']}
    </button>
  );
}

function RequestQuote({ stateId, hideMessages = false, hideNotice = false, mockMode = false }) {
  if (stateId === 'unavailable') {
    return hideMessages ? null : <StateMessage stateId={stateId} suppress={hideNotice} />;
  }
  if (mockMode) {
    return (
      <div className="screen-action-example" data-action-example="true">
        <span className="screen-action-label">{uiCopy['storefront.pdp.requestQuote.label']}</span>
        <span className="screen-action-note">{copy('storybook.preview.example')}</span>
      </div>
    );
  }
  return (
    <div className="quote-action">
      <button type="button" className="btn btn-secondary" disabled={disabledFor(stateId, 'CMP-110')}>
        {uiCopy['storefront.pdp.requestQuote.label']}
      </button>
      <p className="helper-text">
        {uiCopy['storefront.pdp.quote.help']}
        {stateId === 'available' ? copy('storybook.quote.targetPrice', { price: product.quoteTargetPrice }) : ''}
      </p>
    </div>
  );
}

function BundleComponents({ stateId, hideMessages = false, hideNotice = false }) {
  if (!componentVisibleInState('CMP-112', stateId)) {
    return hideMessages ? null : <StateMessage stateId={stateId} suppress={hideNotice} />;
  }
  return (
    <ul className="bundle-list">
      {product.bundleItems.map(([name, quantity]) => (
        <li key={name}><span>{name}</span><strong>Qty {quantity}</strong></li>
      ))}
    </ul>
  );
}

function ProductSetActions({ stateId, hideMessages = false, hideNotice = false, mockMode = false }) {
  if (stateId !== 'available') {
    return hideMessages ? null : <StateMessage stateId={stateId} suppress={hideNotice} />;
  }
  return (
    <div className="set-actions">
      <ul className="bundle-list">
        {product.setItems.map((item) => <li key={item}><span>{item}</span><strong>{copy('storybook.bundle.selected')}</strong></li>)}
      </ul>
      {mockMode ? (
        <div className="screen-action-example" data-action-example="true">
          <span className="screen-action-label">{copy('storybook.bundle.addSelected')}</span>
          <span className="screen-action-note">{copy('storybook.preview.example')}</span>
        </div>
      ) : (
        <button type="button" className="btn btn-primary" disabled={disabledFor(stateId, 'CMP-113')}>
          Add selected products
        </button>
      )}
    </div>
  );
}

function ProductStateNotice({ stateId, hideNotice = false, messageId = undefined }) {
  if (hideNotice) return null;
  const state = stateFor(stateId);
  const role = ['invalid-quantity', 'error', 'unavailable'].includes(stateId) ? 'alert' : 'status';
  return <p id={messageId} className={`state-notice state-notice--${state.noticeTone}`} role={role}>{state.message}</p>;
}

function PurchaseOptions({
  stateId,
  hideNotice = false,
  mockMode = false,
  onResolvedStateChange,
  noticeId = undefined,
  onAddToCart = undefined,
}) {
  const props = propsForStateId(stateId);
  const initialState = resolveQuantityState(stateId, props.initialQuantity, props.rule);
  const [actionState, setActionState] = useState(initialState);
  const [selectedQuantity, setSelectedQuantity] = useState(String(props.initialQuantity ?? ''));

  useEffect(() => {
    setActionState(resolveQuantityState(stateId, props.initialQuantity, props.rule));
    setSelectedQuantity(String(props.initialQuantity ?? ''));
  }, [stateId, props.initialQuantity, props.rule]);

  useEffect(() => {
    onResolvedStateChange?.(actionState);
  }, [actionState, onResolvedStateChange]);

  const handleAddToCart = () => {
    if (actionState !== 'available') return;
    const quantity = Number(selectedQuantity);
    if (!Number.isFinite(quantity) || quantity <= 0) return;
    onAddToCart?.(quantity);
  };

  if (stateId === 'unavailable') {
    return (
      <div className="component-stack">
        <StateMessage stateId={stateId} container suppress={hideNotice} />
      </div>
    );
  }

  return (
    <div className="component-stack">
      <div data-child="CMP-107" data-component="CMP-107">
        <QuantitySelector
          {...props}
          showActions={false}
          showStateNotice={!hideNotice}
          externalMessageId={noticeId}
          onStateChange={setActionState}
          onQuantityChange={setSelectedQuantity}
        />
      </div>
      <div className="actions">
        <div data-child="CMP-109" data-component="CMP-109">
          {contentFor('CMP-109', actionState, { hideMessages: true, hideNotice, onAddToCart: handleAddToCart })}
        </div>
      </div>
      <div data-child="CMP-110" data-component="CMP-110">
        {contentFor('CMP-110', actionState, { hideMessages: true, hideNotice, mockMode })}
      </div>
    </div>
  );
}

function contentFor(componentId, stateId, options = {}) {
  const {
    hideMessages = false,
    hideNotice = false,
    mockMode = false,
    onResolvedStateChange = undefined,
    noticeId = undefined,
    onAddToCart = undefined,
  } = options;
  switch (componentId) {
    case 'CMP-101': return <ProductMediaGallery stateId={stateId} hideMessages={hideMessages} hideNotice={hideNotice} />;
    case 'CMP-102': {
      const children = (catalogById['CMP-102']?.childIds || [])
        .filter((childId) => componentVisibleInState(childId, stateId));
      if (!children.length) return <StateMessage stateId={stateId} container suppress={hideNotice} />;
      return (
        <div className="component-stack">
          {children.map((childId) => (
            <div data-child={childId} data-component={childId} key={childId}>
              {contentFor(childId, stateId, { hideMessages: true, hideNotice, mockMode })}
            </div>
          ))}
        </div>
      );
    }
    case 'CMP-103': return <ProductTitle stateId={stateId} hideMessages={hideMessages} hideNotice={hideNotice} />;
    case 'CMP-104': return <ProductPrice stateId={stateId} />;
    case 'CMP-105': return <ProductDescription stateId={stateId} hideMessages={hideMessages} hideNotice={hideNotice} />;
    case 'CMP-106': return <VariationSelector stateId={stateId} hideMessages={hideMessages} hideNotice={hideNotice} mockMode={mockMode} />;
    case 'CMP-107': return <QuantitySelector {...propsForStateId(stateId)} />;
    case 'CMP-108': return (
      <PurchaseOptions
        stateId={stateId}
        hideNotice={hideNotice}
        mockMode={mockMode}
        onResolvedStateChange={onResolvedStateChange}
        noticeId={noticeId}
        onAddToCart={onAddToCart}
      />
    );
    case 'CMP-109': return (
      <AddToCart
        stateId={stateId}
        hideMessages={hideMessages}
        hideNotice={hideNotice}
        onAddToCart={onAddToCart}
      />
    );
    case 'CMP-110': return <RequestQuote stateId={stateId} hideMessages={hideMessages} hideNotice={hideNotice} mockMode={mockMode} />;
    case 'CMP-111': {
      const children = (catalogById['CMP-111']?.childIds || [])
        .filter((childId) => (childId === 'CMP-113'
          ? stateId === 'available'
          : componentVisibleInState(childId, stateId)));
      if (!children.length) return <StateMessage stateId={stateId} container suppress={hideNotice} />;
      return (
        <div className="component-stack">
          <h2 className="section-title">{copy('storybook.bundle.title')}</h2>
          {children.map((childId) => (
            <div data-child={childId} data-component={childId} key={childId}>
              {contentFor(childId, stateId, { hideMessages: true, hideNotice, mockMode })}
            </div>
          ))}
        </div>
      );
    }
    case 'CMP-112': return <BundleComponents stateId={stateId} hideMessages={hideMessages} hideNotice={hideNotice} />;
    case 'CMP-113': return <ProductSetActions stateId={stateId} hideMessages={hideMessages} hideNotice={hideNotice} mockMode={mockMode} />;
    case 'CMP-114': return <ProductStateNotice stateId={stateId} hideNotice={hideNotice} messageId={noticeId} />;
    default: return <p className="component-muted">{componentId}</p>;
  }
}

export function StorefrontComponent({
  componentId,
  stateId,
  hideNotice = false,
  mockMode = false,
  onResolvedStateChange = undefined,
  noticeId = undefined,
  onAddToCart = undefined,
}) {
  const component = fixtures.components[componentId];
  return (
    <section
      className="component-preview"
      data-component={componentId}
      data-state={stateId}
      aria-label={component?.name || componentId}
      aria-busy={stateId === 'loading' ? 'true' : undefined}
    >
      {contentFor(componentId, stateId, { hideNotice, mockMode, onResolvedStateChange, noticeId, onAddToCart })}
    </section>
  );
}

export default StorefrontComponent;
