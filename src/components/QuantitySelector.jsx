import React, { useEffect, useId, useRef, useState } from 'react';
import { QUANTITY_COPY_KEYS, resolveQuantityState } from '../lib/quantity.js';
import { copy as uiCopyText } from '../lib/ui-copy.js'; // prop `copy` is a map; do not shadow

function noticeTone(state) {
  if (state === 'out-of-stock' || state === 'price-missing') return 'warning';
  if (state === 'loading') return 'neutral';
  return 'negative';
}

export function QuantitySelector({
  state = 'available',
  initialQuantity = 1,
  rule,
  ruleText = '',
  statesById,
  copy = {},
  showActions = true,
  showStateNotice = true,
  externalMessageId = null,
  onStateChange,
  onQuantityChange,
  onAddToCart,
  onRequestQuote,
}) {
  const [quantity, setQuantity] = useState(initialQuantity === null || initialQuantity === undefined ? '' : String(initialQuantity));
  const baseId = useId();
  const helpId = `${baseId}-help`;
  const ruleId = `${baseId}-rule`;
  const messageId = `${baseId}-message`;
  const displayState = resolveQuantityState(state, quantity, rule);
  const quantityChangeRef = useRef(onQuantityChange);
  useEffect(() => {
    quantityChangeRef.current = onQuantityChange;
  }, [onQuantityChange]);
  useEffect(() => {
    onStateChange?.(displayState);
  }, [displayState, onStateChange]);
  useEffect(() => {
    quantityChangeRef.current?.(quantity, displayState);
  }, [quantity, displayState]);
  const stateInfo = statesById[displayState] || statesById[state] || {};
  const disabled = new Set(stateInfo.disabledComponentIds || []);
  const addToCartDisabled = disabled.has('CMP-109');
  const requestQuoteDisabled = disabled.has('CMP-110');
  const editable = displayState === 'available' || displayState === 'invalid-quantity';
  const message = stateInfo.message || copy[stateInfo.messageKey] || '';
  const showNotice = showStateNotice && displayState !== 'available' && Boolean(message);
  const role = displayState === 'invalid-quantity' ? 'alert' : 'status';
  const quantityLabel = copy[QUANTITY_COPY_KEYS.quantityLabel] || '';
  const addToCartLabel = copy[QUANTITY_COPY_KEYS.addToCartLabel] || '';
  const requestQuoteLabel = copy[QUANTITY_COPY_KEYS.requestQuoteLabel] || '';
  const helperText = copy[QUANTITY_COPY_KEYS.quantityHelp] || '';
  const describedMessageId = showNotice ? messageId : (externalMessageId && displayState !== 'available' ? externalMessageId : null);
  const describedBy = [helpId, editable && ruleText ? ruleId : null, describedMessageId].filter(Boolean).join(' ');

  return (
    <section className="quantity-preview" data-state={displayState} aria-busy={displayState === 'loading'}>
      <div className="quantity-card">
        <fieldset className="quantity-fieldset" disabled={!editable}>
          <legend className="field-label">{quantityLabel}</legend>
          <div className="quantity-row">
            <span className="quantity-stepper">
            <button type="button" className="quantity-step" aria-label={uiCopyText('storybook.quantity.decrease')}
              disabled={!editable || Number(quantity) <= (rule?.minimum ?? 1)}
              onClick={() => setQuantity(String(Math.max(rule?.minimum ?? 1, (Number(quantity) || rule?.minimum || 1) - (rule?.increment || 1))))}>−</button>
            <input
              id={`${baseId}-input`}
              className="quantity-input"
              type="number"
              inputMode="numeric"
              min={rule?.minimum}
              max={rule?.maximum}
              step={rule?.increment}
              value={quantity}
              onFocus={(event) => event.target.select()}
              onChange={(event) => setQuantity(event.target.value)}
              disabled={!editable}
              aria-label={quantityLabel}
              aria-describedby={describedBy}
              aria-invalid={displayState === 'invalid-quantity'}
              data-testid="quantity-input"
            />
            <button type="button" className="quantity-step" aria-label={uiCopyText('storybook.quantity.increase')}
              disabled={!editable || Number(quantity) >= (rule?.maximum ?? Infinity)}
              onClick={() => setQuantity(String(Math.min(rule?.maximum ?? Infinity, (Number(quantity) || rule?.minimum || 1) + (rule?.increment || 1))))}>+</button>
            </span>
          </div>
          <p id={helpId} className="helper-text" data-testid="quantity-help">
            {helperText}
          </p>
          {editable && ruleText ? (
            <p id={ruleId} className="buyer-rule" data-testid="quantity-rule">
              {ruleText}
            </p>
          ) : null}
        </fieldset>

        {showNotice ? (
          <p
            id={messageId}
            className={`state-notice state-notice--${noticeTone(displayState)}`}
            role={role}
            data-testid="state-message"
          >
            {message}
          </p>
        ) : null}

        {showActions ? (
          <div className="actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={addToCartDisabled}
              onClick={onAddToCart}
              data-testid="add-to-cart"
            >
              {addToCartLabel}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={requestQuoteDisabled}
              onClick={onRequestQuote}
              data-testid="request-quote"
            >
              {requestQuoteLabel}
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
