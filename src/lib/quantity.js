export const QUANTITY_STORY_NAMES = {
  loading: 'Loading',
  available: 'Available',
  'out-of-stock': 'OutOfStock',
  'invalid-quantity': 'InvalidQuantity',
  error: 'Error',
  unavailable: 'Unavailable',
  'price-missing': 'PriceMissing',
};

export const QUANTITY_STATE_ORDER = [
  'loading',
  'available',
  'out-of-stock',
  'invalid-quantity',
  'error',
  'unavailable',
  'price-missing',
];

export const QUANTITY_COPY_KEYS = {
  quantityLabel: 'storefront.pdp.quantity.label',
  addToCartLabel: 'storefront.pdp.addToCart.label',
  requestQuoteLabel: 'storefront.pdp.requestQuote.label',
  quantityHelp: 'storefront.pdp.quantity.help',
  quantityRule: 'storefront.pdp.quantity.rule',
  quantityRuleNoMax: 'storefront.pdp.quantity.ruleNoMax',
};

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

export function formatQuantityRule(copy, rule) {
  const hasMaximum = rule.maximum !== null && rule.maximum !== undefined && rule.maximum !== '';
  const key = hasMaximum ? QUANTITY_COPY_KEYS.quantityRule : QUANTITY_COPY_KEYS.quantityRuleNoMax;
  const template = String(copy?.[key] ?? '');
  if (!template) throw new Error(`Missing quantity rule copy key ${key}`);
  let text = template;
  if (Number(rule.increment) === 1) {
    text = text.replace(/,\s*in steps of \{step\}/i, '');
  }
  return text
    .replaceAll('{min}', String(rule.minimum))
    .replaceAll('{max}', hasMaximum ? String(rule.maximum) : '')
    .replaceAll('{step}', String(rule.increment));
}
