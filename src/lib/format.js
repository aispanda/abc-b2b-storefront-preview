import { copy } from './ui-copy.js';

// ONE money formatter for every component (Gemini final-check P1:
// Journey and Screens each had a local money() with different coercion).
// Null price = price-on-request label from ui-copy register.
export function formatMoney(v) {
  return v == null ? copy('mock.common.priceOnRequest') : `$${Number(v).toFixed(2)}`;
}
