import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { QuantitySelector } from './components/QuantitySelector.jsx';
import { resolveEmbedState } from './lib/embed-state.js';
import { propsForStateId } from './lib/quantity-presentation.js';
import previewNotice from './generated/preview-notice.json';
import './styles/tokens.generated.css';
import './styles/preview.css';
import './styles/embed.css';

const readState = () => resolveEmbedState(window.location.search, window.location.hash);

function Embed() {
  const [state, setState] = useState(readState);

  useEffect(() => {
    const onRoute = () => setState(readState());
    window.addEventListener('hashchange', onRoute);
    window.addEventListener('popstate', onRoute);
    return () => {
      window.removeEventListener('hashchange', onRoute);
      window.removeEventListener('popstate', onRoute);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.embedState = state;
    const sendHeight = () => {
      const shell = document.querySelector('.embed-shell');
      const height = Math.ceil(shell ? shell.getBoundingClientRect().height : document.body.scrollHeight);
      window.parent.postMessage({ type: 'quantity-embed-height', height, state }, '*');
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
  }, [state]);

  return (
    <main className="embed-shell">
      <h1 className="embed-sr-only">Quantity selector preview</h1>
      <QuantitySelector {...propsForStateId(state)} />
      <p className="embed-notice" data-testid="embed-notice">{previewNotice.text}</p>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<Embed />);
