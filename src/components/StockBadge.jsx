import React from 'react';
import { Icon } from './Icon.jsx';
import { copy } from '../lib/ui-copy.js';

// Single stock badge for mock + Storybook cards (was duplicated:
// mock-site badge() vs SliceProductCard span, with case-only label dupes).
// className carries each surface's existing CSS; label/state logic shared.
export function stockState(p) {
  return p.price == null ? 'price-on-request' : p.stock === 0 ? 'out-of-stock' : 'available';
}
export function StockBadge({ product, className = 'ms-badge' }) {
  const state = stockState(product);
  if (state === 'price-on-request')
    return <span className={className + ' ' + className + '--price-on-request req'}>{copy('mock.common.priceOnRequest')}</span>;
  if (state === 'out-of-stock')
    return <span className={className + ' ' + className + '--out-of-stock out'}>{copy('mock.common.outOfStock')}</span>;
  return <span className={className + ' ' + className + '--available'}><Icon name="check" /> {copy('mock.common.inStock')}</span>;
}
