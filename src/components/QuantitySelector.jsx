import React, { useId, useState } from 'react';
import { resolveQuantityState } from '../lib/quantity.js';

const DEFAULT_LABELS = {
  quantity: 'Quantity',
  addToCart: 'Add to cart',
  requestQuote: 'Request quote',
};

function noticeTone(state) {
  if (state === 'available') return 'positive';
  if (state === 'out-of-stock') return 'warning';
  if (state === 'loading') return 'neutral';
  return 'negative';
}

export function QuantitySelector({
  state = 'available',
  initialQuantity = 1,
  rule,
  statesById,
  copy = {},
  labels = DEFAULT_LABELS,
  onAddToCart,
  onRequestQuote,
}) {
  const [quantity, setQuantity] = useState(initialQuantity === null || initialQuantity === undefined ? '' : String(initialQuantity));
  const baseId = useId();
  const helpId = `${baseId}-help`;
  const messageId = `${baseId}-message`;
  const displayState = resolveQuantityState(state, quantity, rule);
  const stateInfo = statesById[displayState] || statesById[state] || {};
  const disabled = new Set(stateInfo.disabledComponentIds || []);
  const addToCartDisabled = disabled.has('CMP-109');
  const requestQuoteDisabled = disabled.has('CMP-110');
  const editable = displayState === 'available' || displayState === 'invalid-quantity';
  const message = stateInfo.message || copy[stateInfo.messageKey] || '';
  const helperText = copy['storefront.pdp.quantity.help'] || '';
  const role = displayState === 'invalid-quantity' ? 'alert' : 'status';
  const mergedLabels = { ...DEFAULT_LABELS, ...labels };

  return (
    <section className="quantity-preview" data-state={displayState} aria-busy={displayState === 'loading'}>
      <div className="quantity-card">
        <p className="preview-eyebrow">SCR-015 / CMP-107</p>
        <h1 className="preview-title">Product purchase preview</h1>
        <p className="preview-subtitle">Quantity selector fixture preview; synthetic data only.</p>

        <fieldset className="quantity-fieldset" disabled={!editable}>
          <legend className="field-label">{mergedLabels.quantity}</legend>
          <div className="quantity-row">
            <input
              id={`${baseId}-input`}
              className="quantity-input"
              type="number"
              inputMode="numeric"
              min={rule?.minimum}
              max={rule?.maximum}
              step={rule?.increment}
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              disabled={!editable}
              aria-label={mergedLabels.quantity}
              aria-describedby={`${helpId} ${messageId}`}
              aria-invalid={displayState === 'invalid-quantity'}
              data-testid="quantity-input"
            />
            <span className="fixture-rule">
              Fixture rule (synthetic): min {rule?.minimum}, max {rule?.maximum}, step {rule?.increment}
            </span>
          </div>
          <p id={helpId} className="helper-text" data-testid="quantity-help">
            {helperText}
          </p>
        </fieldset>

        <p
          id={messageId}
          className={`state-notice state-notice--${noticeTone(displayState)}`}
          role={role}
          data-testid="state-message"
        >
          {message}
        </p>

        <div className="actions">
          <button
            type="button"
            className="btn btn-primary"
            disabled={addToCartDisabled}
            onClick={onAddToCart}
            data-testid="add-to-cart"
          >
            {mergedLabels.addToCart}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={requestQuoteDisabled}
            onClick={onRequestQuote}
            data-testid="request-quote"
          >
            {mergedLabels.requestQuote}
          </button>
        </div>
      </div>
    </section>
  );
}
