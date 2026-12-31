import React, { useId } from 'react';
import { QuantitySelector } from './QuantitySelector.jsx';
import { propsForStateId } from '../lib/quantity-presentation.js';
import catalog from '../generated/storefront-components.json';
import fixtures from '../../fixtures/storefront-components.fixtures.json';

const product = fixtures.product;
const uiCopy = catalog.uiCopy;

function stateFor(stateId) {
  return fixtures.states.find((state) => state.stateId === stateId) || fixtures.states[1];
}

function disabledFor(stateId, componentId) {
  return stateFor(stateId).disabledComponentIds.includes(componentId);
}

function StateMessage({ stateId }) {
  return <p className="component-muted">{stateFor(stateId).message}</p>;
}

function ProductMediaGallery({ stateId }) {
  if (['loading', 'error'].includes(stateId)) {
    return (
      <div className="media-placeholder" role="img" aria-label={product.imagePlaceholder}>
        <span>{product.imagePlaceholder}</span>
      </div>
    );
  }
  return (
    <div className="media-placeholder media-placeholder--ready" role="img" aria-label={product.imageAlt}>
      <span>{product.imageAlt}</span>
    </div>
  );
}

function ProductTitle({ stateId }) {
  if (['loading', 'error'].includes(stateId)) return <StateMessage stateId={stateId} />;
  return <h2 className="product-title">{product.title}</h2>;
}

function ProductPrice({ stateId }) {
  if (stateId === 'price-missing') return <p className="price-missing">{product.priceMissing}</p>;
  if (['loading', 'error', 'unavailable'].includes(stateId)) return <StateMessage stateId={stateId} />;
  return (
    <div className="price-block">
      <strong>{product.price}</strong>
      <span>{product.priceHelp}</span>
    </div>
  );
}

function ProductDescription({ stateId }) {
  if (['loading', 'error'].includes(stateId)) return <StateMessage stateId={stateId} />;
  return <p className="product-description">{product.description}</p>;
}

function VariationSelector({ stateId }) {
  const selectId = useId();
  const disabled = ['loading', 'error', 'unavailable', 'price-missing'].includes(stateId);
  return (
    <div className="field-group">
      <label className="field-label" htmlFor={selectId}>{product.variationLabel}</label>
      <select id={selectId} className="component-select" defaultValue={product.variations[0]} disabled={disabled}>
        {product.variations.map((variation) => <option key={variation} value={variation}>{variation}</option>)}
      </select>
      {disabled ? <p className="helper-text">{stateFor(stateId).message}</p> : null}
    </div>
  );
}

function AddToCart({ stateId }) {
  const disabled = disabledFor(stateId, 'CMP-109');
  return (
    <button type="button" className="btn btn-primary" disabled={disabled}>
      {uiCopy['storefront.pdp.addToCart.label']}
    </button>
  );
}

function RequestQuote({ stateId }) {
  const disabled = disabledFor(stateId, 'CMP-110');
  return (
    <div className="quote-action">
      <button type="button" className="btn btn-secondary" disabled={disabled}>
        {uiCopy['storefront.pdp.requestQuote.label']}
      </button>
      <p className="helper-text">
        {uiCopy['storefront.pdp.quote.help']}
        {stateId === 'available' ? ` Target price: ${product.quoteTargetPrice}.` : ''}
      </p>
    </div>
  );
}

function BundleComponents({ stateId }) {
  if (stateId !== 'available') return <StateMessage stateId={stateId} />;
  return (
    <ul className="bundle-list">
      {product.bundleItems.map(([name, quantity]) => (
        <li key={name}><span>{name}</span><strong>Qty {quantity}</strong></li>
      ))}
    </ul>
  );
}

function ProductSetActions({ stateId }) {
  if (['loading', 'error'].includes(stateId)) return <StateMessage stateId={stateId} />;
  return (
    <div className="set-actions">
      <ul className="bundle-list">
        {product.setItems.map((item) => <li key={item}><span>{item}</span><strong>Selected</strong></li>)}
      </ul>
      <button type="button" className="btn btn-primary" disabled={stateId !== 'available'}>Add selected products</button>
    </div>
  );
}

function ProductStateNotice({ stateId }) {
  const state = stateFor(stateId);
  const role = ['invalid-quantity', 'error', 'unavailable'].includes(stateId) ? 'alert' : 'status';
  return <p className={`state-notice state-notice--${state.noticeTone}`} role={role}>{state.message}</p>;
}

function contentFor(componentId, stateId) {
  switch (componentId) {
    case 'CMP-101': return <ProductMediaGallery stateId={stateId} />;
    case 'CMP-102': return (
      <div className="component-stack">
        {contentFor('CMP-103', stateId)}
        {contentFor('CMP-104', stateId)}
        {contentFor('CMP-105', stateId)}
        {contentFor('CMP-106', stateId)}
      </div>
    );
    case 'CMP-103': return <ProductTitle stateId={stateId} />;
    case 'CMP-104': return <ProductPrice stateId={stateId} />;
    case 'CMP-105': return <ProductDescription stateId={stateId} />;
    case 'CMP-106': return <VariationSelector stateId={stateId} />;
    case 'CMP-107': return <QuantitySelector {...propsForStateId(stateId)} />;
    case 'CMP-108': return (
      <div className="component-stack">
        <QuantitySelector {...propsForStateId(stateId)} showActions={false} />
        <div className="actions">
          {contentFor('CMP-109', stateId)}
        </div>
        {contentFor('CMP-110', stateId)}
      </div>
    );
    case 'CMP-109': return <AddToCart stateId={stateId} />;
    case 'CMP-110': return <RequestQuote stateId={stateId} />;
    case 'CMP-111': return (
      <div className="component-stack">
        <h2 className="section-title">Bundle and set</h2>
        {contentFor('CMP-112', stateId)}
        {contentFor('CMP-113', stateId)}
      </div>
    );
    case 'CMP-112': return <BundleComponents stateId={stateId} />;
    case 'CMP-113': return <ProductSetActions stateId={stateId} />;
    case 'CMP-114': return <ProductStateNotice stateId={stateId} />;
    default: return <p className="component-muted">{componentId}</p>;
  }
}

export function StorefrontComponent({ componentId, stateId }) {
  const component = fixtures.components[componentId];
  return (
    <section className="component-preview" data-component={componentId} data-state={stateId} aria-label={component?.name || componentId}>
      {contentFor(componentId, stateId)}
    </section>
  );
}

export default StorefrontComponent;
