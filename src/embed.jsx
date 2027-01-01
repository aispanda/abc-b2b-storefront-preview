import React, { useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { QuantitySelector } from './components/QuantitySelector.jsx';
import { resolveEmbedState } from './lib/embed-state.js';
import { propsForStateId, resolveRuleId } from './lib/quantity-presentation.js';
import previewNotice from './generated/preview-notice.json';
import './styles/tokens.generated.css';
import './styles/preview.css';
import './styles/embed.css';

const readState = () => resolveEmbedState(window.location.search, window.location.hash);
const readRule = () => resolveRuleId(window.location.search);

function Embed() {
  const [state, setState] = useState(readState);
  const [ruleId, setRuleId] = useState(readRule);
  const [cartQuantity, setCartQuantity] = useState(null);
  const selectorProps = propsForStateId(state, ruleId);

  useEffect(() => {
    const onRoute = () => {
      setState(readState());
      setRuleId(readRule());
      setCartQuantity(null);
    };
    window.addEventListener('hashchange', onRoute);
    window.addEventListener('popstate', onRoute);
    return () => {
      window.removeEventListener('hashchange', onRoute);
      window.removeEventListener('popstate', onRoute);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.embedState = state;
    document.documentElement.dataset.embedRule = ruleId;
    const sendHeight = () => {
      const shell = document.querySelector('.embed-shell');
      const height = Math.ceil(shell ? shell.getBoundingClientRect().height : document.body.scrollHeight);
      window.parent.postMessage({ type: 'quantity-embed-height', height, state, ruleId }, '*');
    };
    sendHeight();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(sendHeight);
    observer?.observe(document.body);
    window.addEventListener('load', sendHeight);
    const frame = window.requestAnimationFrame(sendHeight);
    return () => {
      observer?.disconnect();
      window.removeEventListener('load', sendHeight);
      window.cancelAnimationFrame(frame);
    };
  }, [state, ruleId]);

  const handleQuantityChange = useCallback((quantity, displayState) => {
    const disabled = new Set(selectorProps.statesById[displayState]?.disabledComponentIds || []);
    window.parent.postMessage({
      type: 'quantity-embed-state',
      state,
      ruleId,
      ruleText: selectorProps.ruleText,
      quantity,
      displayState,
      addToCartDisabled: disabled.has('CMP-109'),
      cartQuantity,
    }, '*');
  }, [state, ruleId, selectorProps.ruleText, selectorProps.statesById, cartQuantity]);

  const handleAddToCart = useCallback(() => {
    const input = document.querySelector('[data-testid="quantity-input"]');
    const numeric = Number(input?.value);
    if (!Number.isFinite(numeric) || numeric <= 0) return;
    setCartQuantity(numeric);
    window.parent.postMessage({
      type: 'quantity-embed-state',
      state,
      ruleId,
      ruleText: selectorProps.ruleText,
      quantity: String(numeric),
      displayState: 'available',
      addToCartDisabled: false,
      cartQuantity: numeric,
    }, '*');
  }, [state, ruleId, selectorProps.ruleText]);

  return (
    <main className="embed-shell">
      <h1 className="embed-sr-only">Quantity selector preview</h1>
      <QuantitySelector
        key={`${state}-${ruleId}`}
        {...selectorProps}
        onQuantityChange={handleQuantityChange}
        onAddToCart={handleAddToCart}
      />
      <p className="embed-notice" data-testid="embed-notice">{previewNotice.text}</p>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<Embed />);
