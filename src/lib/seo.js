// SEO contract (handover 2026-12-31 §3): preview renders head tags for
// verification; production Pattern B host serves SSR/ISR with real domain.
export const SEO_ORIGIN = 'https://storefront.example.com';
export const STORE_NAME = 'Synthetic Storefront';
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const productUrl = (p) => `${SEO_ORIGIN}/product/${slug(p.id)}`;
const clamp = (s, n) => (s.length <= n ? s : `${s.slice(0, n - 1).trimEnd()}…`);

export function buildSeo({ screenId, stateId, products = [] }) {
  const [product] = products;
  if (screenId === 'SCR-015' && product) {
    const url = productUrl(product);
    const unavailable = stateId === 'unavailable';
    const priceMissing = product.price == null || stateId === 'price-missing';
    const title = clamp(`${product.name} (${product.id}) | ${STORE_NAME}`, 60);
    const description = clamp(
      `${product.name} by ${product.brand}. SKU ${product.id}, ${product.uom}. ${product.stock > 0 ? 'In stock' : 'Out of stock'} — order online for your facility.`,
      155,
    );
    const offer = { '@type': 'Offer', priceCurrency: product.currency || 'USD', url,
      availability: `https://schema.org/${product.stock > 0 ? 'InStock' : 'OutOfStock'}` };
    if (!priceMissing) offer.price = product.price;
    return { title, description, canonical: url,
      robots: unavailable ? 'noindex, follow' : 'index, follow',
      og: { 'og:type': 'product', 'og:title': title, 'og:description': description,
        'og:image': `${SEO_ORIGIN}/${product.imageUrl}`, 'og:url': url },
      jsonLd: [
        { '@context': 'https://schema.org', '@type': 'Product', name: product.name,
          sku: product.id, image: [`${SEO_ORIGIN}/${product.imageUrl}`],
          description, brand: { '@type': 'Brand', name: product.brand }, offers: offer },
        breadcrumb([['Home', `${SEO_ORIGIN}/`],
          [product.category, `${SEO_ORIGIN}/category/${slug(product.category)}`],
          [product.name, url]]),
      ] };
  }
  if (screenId === 'SCR-013') {
    const url = `${SEO_ORIGIN}/category`;
    const title = clamp(`Category | ${STORE_NAME}`, 60);
    const description = clamp(
      'Browse medical and facility supplies by category, brand and price. Compare SKUs, pack sizes and stock, then add to cart or request a quote.', 155);
    return { title, description, canonical: url, robots: 'index, follow',
      og: { 'og:type': 'website', 'og:title': title, 'og:description': description,
        'og:image': products[0] ? `${SEO_ORIGIN}/${products[0].imageUrl}` : undefined, 'og:url': url },
      jsonLd: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Category', url,
          mainEntity: { '@type': 'ItemList', itemListElement: products.map((p, i) => ({
            '@type': 'ListItem', position: i + 1, url: productUrl(p), name: p.name })) } },
        breadcrumb([['Home', `${SEO_ORIGIN}/`], ['Category', url]]),
      ] };
  }
  // Cart and other private screens: never indexed.
  return { title: `Cart | ${STORE_NAME}`,
    description: 'Review items in your cart before checkout.',
    canonical: null, robots: 'noindex, nofollow', og: {}, jsonLd: [] };
}
function breadcrumb(items) {
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, item], i) => ({
      '@type': 'ListItem', position: i + 1, name, item })) };
}
