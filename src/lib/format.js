import { copy } from './ui-copy.js';

// ONE money formatter for every component (Gemini final-check P1:
// Journey and Screens each had a local money() with different coercion).
// Null price = price-on-request label from ui-copy register.
// Negative amounts sign before the currency: −$3.70, never $-3.70
// (Grok PR28 H2). A negative that rounds to zero renders $0.00.
export function formatMoney(v) {
  if (v == null) return copy('mock.common.priceOnRequest');
  const n = Number(v);
  const abs = Math.abs(n).toFixed(2);
  return `${n < 0 && abs !== '0.00' ? '−' : ''}$${abs}`;
}
