// Site-wide SEO framework: fixtures/registers/seo-metadata.csv is the
// register for ALL 30 screens; src/generated/seo-metadata.json is generated
// from it (scripts/generate-seo.mjs, also emits public/sitemap.xml +
// public/robots.txt). Preview renders head tags for verification;
// production Pattern B host serves the same contract via SSR/ISR with the
// real domain substituted for the placeholder origin.
import register from '../generated/seo-metadata.json' with { type: 'json' };
import { copy } from './ui-copy.js';

export const SEO_ORIGIN = register.origin;
export const STORE_NAME = copy('storybook.page.brand');
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Product URLs carry the SKU verbatim: the journey route resolves
// /product/{sku} against the catalog id, so a lowercased slug 404s
// (Grok PR28 M6). Only category names are slugified.
export const productUrl = (p) => `${SEO_ORIGIN}/product/${p.id}`;
const clamp = (s, n) => (s.length <= n ? s : `${s.slice(0, n - 1).trimEnd()}…`);
const render = (t, vars) => String(t || '').replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');

export function seoRow(screenId, stateId) {
  return register.rows.find((r) => r.screenId === screenId && r.stateId === stateId)
    || register.rows.find((r) => r.screenId === screenId && r.stateId === '*')
    || register.rows.find((r) => r.screenId === screenId && r.indexable === 'true')
    || register.rows.find((r) => r.screenId === screenId)
    || null;
}

function breadcrumb(items) {
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, item], i) => ({
      '@type': 'ListItem', position: i + 1, name, item })) };
}

export function buildSeo({ screenId, stateId, products = [], categoryName = copy('mock.common.category'), categorySlug = '' }) {
  const row = seoRow(screenId, stateId);
  const [product] = products;
  const vars = { storeName: STORE_NAME, origin: SEO_ORIGIN, categoryName, categorySlug,
    productName: product?.name || '', sku: product?.id || '', productSlug: product?.id || '',
    brand: product?.brand || '', uom: product?.uom || '',
    stockLabel: copy(product?.stock > 0 ? 'mock.common.inStock' : 'mock.common.outOfStock') };
  if (!row) return { title: STORE_NAME, description: '', canonical: null,
    robots: 'noindex, nofollow', og: {}, jsonLd: [] };
  const title = clamp(render(row.titleTemplate, vars), 60);
  const description = clamp(render(row.metaDescriptionTemplate, vars), 155);
  let canonical = row.canonicalTemplate ? render(row.canonicalTemplate, vars) : null;
  if (canonical === `${SEO_ORIGIN}/category/`) canonical = `${SEO_ORIGIN}/category`;
  const robots = screenId === 'SCR-015' && stateId === 'unavailable' ? 'noindex, follow' : row.robotsMeta;
  const og = row.ogType ? { 'og:type': row.ogType, 'og:title': title, 'og:description': description,
    'og:image': product ? `${SEO_ORIGIN}/${product.imageUrl}` : undefined,
    'og:url': canonical || undefined } : {};
  const jsonLd = [];
  const types = row.jsonLdSchemaType === 'none' ? [] : row.jsonLdSchemaType.split(';');
  for (const type of types) {
    if (type === 'Organization') jsonLd.push({ '@context': 'https://schema.org', '@type': 'Organization',
      name: STORE_NAME, url: `${SEO_ORIGIN}/` });
    else if (type === 'WebSite') jsonLd.push({ '@context': 'https://schema.org', '@type': 'WebSite',
      name: STORE_NAME, url: `${SEO_ORIGIN}/`,
      potentialAction: { '@type': 'SearchAction',
        target: `${SEO_ORIGIN}/search?q={search_term_string}`, 'query-input': 'required name=search_term_string' } });
    else if (type === 'CollectionPage') jsonLd.push({ '@context': 'https://schema.org', '@type': 'CollectionPage',
      name: categoryName, url: canonical,
      mainEntity: { '@type': 'ItemList', itemListElement: products.map((p, i) => ({
        '@type': 'ListItem', position: i + 1, url: productUrl(p), name: p.name })) } });
    else if (type === 'Product' && product) {
      const priceMissing = product.price == null || stateId === 'price-missing';
      const offer = { '@type': 'Offer', priceCurrency: product.currency || 'USD', url: canonical,
        availability: `https://schema.org/${stateId === 'unavailable' || !(product.stock > 0) ? 'OutOfStock' : 'InStock'}` };
      if (!priceMissing) offer.price = product.price;
      // Merchant listing requires Offer price > 0: price-missing emits
      // Product + aggregateRating only (no ineligible Offer).
      jsonLd.push({ '@context': 'https://schema.org', '@type': 'Product', name: product.name,
        sku: product.id, image: [`${SEO_ORIGIN}/${product.imageUrl}`], description,
        brand: { '@type': 'Brand', name: product.brand },
        ...(product.rating ? { aggregateRating: { '@type': 'AggregateRating',
          ratingValue: product.rating, reviewCount: product.reviews } } : {}),
        ...(priceMissing ? {} : { offers: offer }) });
    } else if (type === 'BreadcrumbList') {
      jsonLd.push(screenId === 'SCR-015' && product
        ? breadcrumb([[copy('mock.common.home'), `${SEO_ORIGIN}/`],
            [product.category, `${SEO_ORIGIN}/category/${slug(product.category)}`],
            [product.name, canonical]])
        : breadcrumb([[copy('mock.common.home'), `${SEO_ORIGIN}/`], [categoryName, canonical]]));
    }
  }
  return { title, description, canonical, robots, og, jsonLd };
}

// DOM head writer shared by Storybook pages and the clickable mock site.
export function applySeoHead(seo) {
  const prevTitle = document.title;
  document.title = seo.title;
  const tags = [];
  const add = (el) => { el.dataset.seo = 'register'; document.head.appendChild(el); tags.push(el); };
  const meta = (attrs) => { const el = document.createElement('meta');
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v)); add(el); };
  if (seo.description) meta({ name: 'description', content: seo.description });
  meta({ name: 'robots', content: seo.robots });
  Object.entries(seo.og).forEach(([k, v]) => { if (v) meta({ property: k, content: v }); });
  if (seo.canonical) { const el = document.createElement('link');
    el.rel = 'canonical'; el.href = seo.canonical; add(el); }
  seo.jsonLd.forEach((block) => { const el = document.createElement('script');
    el.type = 'application/ld+json'; el.textContent = JSON.stringify(block); add(el); });
  return () => { document.title = prevTitle; tags.forEach((el) => el.remove()); };
}
