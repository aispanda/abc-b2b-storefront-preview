import React from 'react';
import { copy } from '../lib/ui-copy.js';

// Product images live in this GitHub repo now (src/assets/products).
// Production images will come from an external CMS, not Salesforce:
// when that lands, imageUrl becomes the CMS URL and this resolver is removed.
const repoImages = import.meta.glob('../assets/products/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

export function resolveProductImage(imageUrl) {
  if (!imageUrl) return null;
  if (/^https?:\/\//.test(imageUrl)) return imageUrl;
  const file = imageUrl.split('/').pop();
  return repoImages[`../assets/products/${file}`] || null;
}

export function ProductImage({ product, className = 'slice-product-image' }) {
  const src = resolveProductImage(product?.imageUrl);
  if (!src) {
    return (
      <span className={`${className} slice-product-image--placeholder`} role="img" aria-label={product?.imageAlt || copy('storybook.common.productImage')}>
        <svg data-icon="box" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M21 8l-9-5-9 5v8l9 5 9-5V8z" /><path d="M3 8l9 5 9-5M12 13v8" />
        </svg>
        <span>{product?.id || product?.imageAlt || copy('storybook.common.productImage')}</span>
      </span>
    );
  }
  return <img className={className} src={src} alt={product.imageAlt} loading="lazy" data-testid="product-image" />;
}

export default ProductImage;
