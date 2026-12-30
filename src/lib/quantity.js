export const QUANTITY_STORY_NAMES = {
  loading: 'Loading',
  available: 'Available',
  'out-of-stock': 'OutOfStock',
  'invalid-quantity': 'InvalidQuantity',
  error: 'Error',
  unavailable: 'Unavailable',
};

export const QUANTITY_STATE_ORDER = [
  'loading',
  'available',
  'out-of-stock',
  'invalid-quantity',
  'error',
  'unavailable',
];

export function splitIds(value) {
  return String(value ?? '')
    .split(';')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function validateQuantity(value, rule) {
  const number = typeof value === 'number' ? value : Number(String(value ?? '').trim());
  if (!Number.isInteger(number)) return false;
  if (number < rule.minimum || number > rule.maximum) return false;
  return (number - rule.minimum) % rule.increment === 0;
}

export function resolveQuantityState(requestedState, quantity, rule) {
  if (requestedState === 'available' || requestedState === 'invalid-quantity') {
    return validateQuantity(quantity, rule) ? 'available' : 'invalid-quantity';
  }
  return requestedState;
}
