import React from 'react';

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
      <span className={`${className} slice-product-image--placeholder`} role="img" aria-label={product?.imageAlt || 'Product image'}>
        {product?.imageAlt || 'Product image'}
      </span>
    );
  }
  return <img className={className} src={src} alt={product.imageAlt} loading="lazy" data-testid="product-image" />;
}

export default ProductImage;
