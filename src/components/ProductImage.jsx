import React from 'react';
import { copy } from '../lib/ui-copy.js';
import { Icon } from './Icon.jsx';

// Product images live in this GitHub repo now (src/assets/products).
// Production images will come from an external CMS, not Salesforce:
// when that lands, imageUrl becomes the CMS URL and this resolver is removed.
const repoImages = import.meta.glob('../assets/products/*.{webp,png}', {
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

// Image spec (assets.csv + PAT-IMG-001 + tokens): WebP quality 82,
// source 1344x1008 native 4:3, max 153600 bytes, intrinsic 800x600.
export function ProductImage({ product, className = 'slice-product-image', priority = false }) {
  const src = resolveProductImage(product?.imageUrl);
  if (!src) {
    return (
      <span className={`${className} slice-product-image--placeholder`} role="img" aria-label={product?.imageAlt || copy('storybook.common.productImage')}>
        <Icon name="box" size={48} />
        <span>{product?.id || product?.imageAlt || copy('storybook.common.productImage')}</span>
      </span>
    );
  }
  return <img className={className} src={src} alt={product.imageAlt} width={800} height={600} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} data-testid="product-image" />;
}

export default ProductImage;
