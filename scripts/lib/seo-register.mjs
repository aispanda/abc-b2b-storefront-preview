// Site-wide SEO framework: fixtures/registers/seo-metadata.csv is the ONE
// register for every screen (30 screens; Phase 1 = 16). CSV is human-edited;
// src/generated/seo-metadata.json + public/sitemap.xml + public/robots.txt
// + public/llms.txt are generated (scripts/generate-seo.mjs), never hand-edited.
// llms.txt follows the llmstxt.org structure Salesforce uses at
// developer.salesforce.com/docs/llms.txt (SRC-SEO-001): H1, blockquote
// summary, detail notes, then ## sections of [Name](absolute URL): notes.
// It complements robots.txt/sitemap.xml for LLM agents; it never replaces
// them, and it lists ONLY the indexable public catalog.
// Indexable = public catalog only (Home/Category/Product). Search is
// noindex,follow with a clean canonical. Every private/auth/transaction
// screen is noindex,nofollow, no canonical, never in the sitemap.
export const SEO_ORIGIN = 'https://storefront.example.com'; // placeholder; production host substitutes real domain
export const INDEXABLE_SCREENS = ['SCR-012', 'SCR-013', 'SCR-015'];
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c; }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.some((c) => c !== ''));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

const SAMPLE = { storeName: 'Synthetic Storefront', categoryName: 'Category', categorySlug: 'ppe-gloves',
  productName: 'Nitrile Exam Gloves, Powder-Free, Medium', productSlug: 'SKU-NIT-100', sku: 'SKU-NIT-100',
  brand: 'MedSupply Pro', uom: 'box of 100', stockLabel: 'In stock', origin: SEO_ORIGIN };
export const renderTemplate = (t, vars = SAMPLE) =>
  String(t || '').replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
const clamp = (s, n) => (s.length <= n ? s : `${s.slice(0, n - 1).trimEnd()}…`);

export function checkSeoRegister({ rows, screenIds }) {
  const f = [];
  const base = rows.filter((r) => r.stateId === '*' || INDEXABLE_SCREENS.includes(r.screenId) && r.indexable === 'true' || r.screenId === 'SCR-014');
  for (const id of screenIds) {
    const mine = rows.filter((r) => r.screenId === id);
    if (!mine.length) f.push(`VQA-SEO-001 screen missing from seo-metadata.csv: ${id}`);
    if (mine.filter((r) => r.stateId === '*' || r.indexable === 'true' || id === 'SCR-014').length !== 1)
      f.push(`VQA-SEO-001 screen must have exactly one base row: ${id}`);
  }
  for (const r of rows) {
    if (!screenIds.includes(r.screenId)) f.push(`VQA-SEO-001 unknown screenId ${r.screenId}`);
    if (!['phase1', 'phase2'].includes(r.phase)) f.push(`VQA-SEO-002 bad phase ${r.screenId}/${r.stateId}`);
    if (!r.routePath?.startsWith('/')) f.push(`VQA-SEO-002 bad routePath ${r.screenId}`);
    const title = clamp(renderTemplate(r.titleTemplate), 60);
    const desc = clamp(renderTemplate(r.metaDescriptionTemplate), 155);
    if (title.length < 10 || title.length > 60) f.push(`VQA-SEO-003 title length ${title.length} ${r.screenId}/${r.stateId}`);
    if (desc.length < 25 || desc.length > 155) f.push(`VQA-SEO-003 description length ${desc.length} ${r.screenId}/${r.stateId}`);
    if (r.indexable === 'true' && desc.length < 120) f.push(`VQA-SEO-003 indexable description <120 ${r.screenId}`);
    if (/CMP-\d|DP-\d|SCR-\d|Lorem|TBD/.test(title + desc)) f.push(`VQA-SEO-003 internal ID/placeholder in copy ${r.screenId}`);
    const indexable = r.indexable === 'true';
    if (indexable && !INDEXABLE_SCREENS.includes(r.screenId)) f.push(`VQA-SEO-004 private screen marked indexable ${r.screenId}`);
    if (indexable && r.robotsMeta !== 'index, follow') f.push(`VQA-SEO-004 indexable robots wrong ${r.screenId}`);
    if (!indexable && !r.robotsMeta.startsWith('noindex')) f.push(`VQA-SEO-004 non-indexable must noindex ${r.screenId}/${r.stateId}`);
    if (r.sitemapInclude === 'true' && !indexable) f.push(`VQA-SEO-005 noindex row in sitemap ${r.screenId}/${r.stateId}`);
    if (indexable && r.sitemapInclude !== 'true') f.push(`VQA-SEO-005 indexable row missing from sitemap ${r.screenId}`);
    if (indexable || r.screenId === 'SCR-014' || r.stateId === 'unavailable') {
      const canon = renderTemplate(r.canonicalTemplate);
      if (!canon.startsWith(`${SEO_ORIGIN}/`)) f.push(`VQA-SEO-006 canonical missing/not absolute ${r.screenId}/${r.stateId}`);
      if (/[?&](utm_|sort|q=|filter)/.test(canon)) f.push(`VQA-SEO-006 canonical carries tracking/query params ${r.screenId}`);
    } else if (r.canonicalTemplate) f.push(`VQA-SEO-006 private screen must have no canonical ${r.screenId}`);
    const types = r.jsonLdSchemaType === 'none' ? [] : r.jsonLdSchemaType.split(';');
    if (indexable && !types.length) f.push(`VQA-SEO-007 indexable screen missing JSON-LD ${r.screenId}`);
    if (!indexable && r.stateId !== 'unavailable' && types.length) f.push(`VQA-SEO-007 private screen must have no JSON-LD ${r.screenId}`);
    if (indexable && !['website', 'product'].includes(r.ogType)) f.push(`VQA-SEO-008 indexable og:type wrong ${r.screenId}`);
    if (r.sitemapInclude === 'true' && (!r.changefreq || !(Number(r.priority) > 0 && Number(r.priority) <= 1)))
      f.push(`VQA-SEO-005 sitemap row missing changefreq/priority ${r.screenId}`);
  }
  const dupes = rows.map((r) => `${r.screenId}/${r.stateId}`);
  if (new Set(dupes).size !== dupes.length) f.push('VQA-SEO-001 duplicate screenId/stateId row');
  return f;
}

export function buildSitemap({ rows, products }) {
  const urls = [];
  for (const r of rows.filter((x) => x.sitemapInclude === 'true')) {
    if (r.screenId === 'SCR-012') urls.push({ loc: `${SEO_ORIGIN}/`, ...r });
    else if (r.screenId === 'SCR-013') {
      urls.push({ loc: `${SEO_ORIGIN}/category`, ...r });
      for (const c of [...new Set(products.map((p) => p.category))])
        urls.push({ loc: `${SEO_ORIGIN}/category/${slug(c)}`, ...r });
    } else if (r.screenId === 'SCR-015') {
      // SKU verbatim, never slugified: /product/{sku} resolves against
      // the catalog id case-sensitively (Grok PR28 M6).
      for (const p of products) urls.push({ loc: `${SEO_ORIGIN}/product/${p.id}`, ...r });
    }
  }
  const body = urls.map((u) => `  <url><loc>${u.loc}</loc><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Generated from fixtures/registers/seo-metadata.csv by scripts/generate-seo.mjs. Origin is a placeholder; production host substitutes the real domain and expands category/product instances from the live catalog. -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

export function buildRobots({ rows }) {
  const disallow = [...new Set(rows.filter((r) => !INDEXABLE_SCREENS.includes(r.screenId) && r.screenId !== 'SCR-014')
    .map((r) => r.routePath.replace(/\/\{[^}]+\}.*$/, '')).filter((p) => p && p !== '/'))].sort();
  return `# Generated from fixtures/registers/seo-metadata.csv by scripts/generate-seo.mjs.\n# Public catalog (home/category/product) is crawlable; search and every\n# private/auth/transaction route is disallowed and noindexed.\nUser-agent: *\nAllow: /\nDisallow: /search\n${disallow.map((p) => `Disallow: ${p}`).join('\n')}\n\nSitemap: ${SEO_ORIGIN}/sitemap.xml\n`;
}

export function checkSitemapRobots({ rows, products = [], sitemap, robots }) {
  const f = [];
  // Exact <loc> paths and exact Disallow lines: substring matching let
  // "Disallow: /orders" satisfy the /order route, so /order shipped
  // crawlable (Grok PR28 M6).
  const locPaths = [...String(sitemap).matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((m) => m[1].replace(SEO_ORIGIN, ''));
  const disallowed = new Set(String(robots).split('\n').map((l) => l.trim())
    .filter((l) => l.startsWith('Disallow: ')).map((l) => l.slice('Disallow: '.length)));
  for (const r of rows.filter((x) => x.indexable !== 'true')) {
    const path = r.routePath.replace(/\/\{[^}]+\}.*$/, '');
    if (path && path !== '/' && r.screenId !== 'SCR-015'
        && locPaths.some((p) => p === path || p.startsWith(`${path}/`)))
      f.push(`VQA-SEO-009 private route in sitemap: ${path}`);
    if (path && path !== '/' && r.screenId !== 'SCR-015' && !disallowed.has(path))
      f.push(`VQA-SEO-010 private route not disallowed in robots.txt: ${path}`);
  }
  if (!locPaths.some((p) => p.startsWith('/product/'))) f.push('VQA-SEO-009 sitemap missing product URLs');
  for (const p of products)
    if (!locPaths.includes(`/product/${p.id}`))
      f.push(`VQA-SEO-009 sitemap missing verbatim-case product URL /product/${p.id}`);
  if (!robots.includes(`Sitemap: ${SEO_ORIGIN}/sitemap.xml`)) f.push('VQA-SEO-010 robots.txt missing Sitemap line');
  return f;
}

export function buildLlmsTxt({ rows, products }) {
  const indexable = rows.filter((r) => r.indexable === 'true' && r.sitemapInclude === 'true');
  if (!indexable.length) return '# Synthetic Storefront\n';
  const cats = [...new Set(products.map((x) => x.category))];
  const lines = [
    '# Synthetic Storefront',
    '',
    '> Medical and facility supplies storefront: browse categories and products with SKUs, pack sizes (unit of measure), stock status and pricing. Public catalog only; cart, checkout, account and order pages require a buyer session and are not listed here.',
    '',
    'Generated from fixtures/registers/seo-metadata.csv by scripts/generate-seo.mjs; never hand-edit. Origin is a placeholder; production host substitutes the real domain and expands category/product instances from the live catalog. For crawlers use robots.txt and sitemap.xml; this file is the LLM-agent index of the same public catalog.',
    '',
    '## Catalog',
    '',
    `- [Home](${SEO_ORIGIN}/): storefront home, top categories and featured products.`,
    `- [Category index](${SEO_ORIGIN}/category): all product categories.`,
    ...cats.map((c) => `- [${c}](${SEO_ORIGIN}/category/${slug(c)}): products in ${c}, filterable by brand and price.`),
    '',
    '## Products',
    '',
    ...products.map((x) => `- [${x.name} (${x.id})](${SEO_ORIGIN}/product/${x.id}): ${x.brand}, ${x.category}, sold by ${x.uom}.`),
    '',
    '## Optional',
    '',
    `- [Sitemap](${SEO_ORIGIN}/sitemap.xml): every indexable catalog URL.`,
    `- [Robots](${SEO_ORIGIN}/robots.txt): crawler rules; private routes are disallowed.`,
    '',
  ];
  return lines.join('\n');
}

export function checkLlmsTxt({ rows, products, llms }) {
  const f = [];
  const text = String(llms || '');
  if (!/^# \S/m.test(text)) f.push('VQA-SEO-011 llms.txt missing H1 title');
  if (!/^> \S/m.test(text)) f.push('VQA-SEO-011 llms.txt missing blockquote summary');
  for (const section of ['## Catalog', '## Products', '## Optional'])
    if (!text.includes(section)) f.push(`VQA-SEO-011 llms.txt missing section ${section}`);
  const links = [...text.matchAll(/^- \[[^\]]+\]\(([^)]+)\)/gm)].map((m) => m[1]);
  if (!links.length) f.push('VQA-SEO-011 llms.txt has no markdown links');
  for (const url of links)
    if (!url.startsWith(`${SEO_ORIGIN}/`)) f.push(`VQA-SEO-011 llms.txt link not absolute origin URL: ${url}`);
  if (/SCR-\d|CMP-\d|Lorem|TBD/.test(text)) f.push('VQA-SEO-011 llms.txt carries internal ID/placeholder');
  // Agreement with register: every indexable instance listed, nothing private.
  for (const c of [...new Set(products.map((x) => x.category))])
    if (!links.includes(`${SEO_ORIGIN}/category/${slug(c)}`)) f.push(`VQA-SEO-012 llms.txt missing category ${c}`);
  for (const x of products)
    if (!links.includes(`${SEO_ORIGIN}/product/${x.id}`)) f.push(`VQA-SEO-012 llms.txt missing product ${x.id} (SKU must be verbatim case)`);
  if (!links.includes(`${SEO_ORIGIN}/sitemap.xml`)) f.push('VQA-SEO-012 llms.txt missing sitemap link');
  for (const r of rows.filter((x) => x.indexable !== 'true')) {
    const path = r.routePath.replace(/\/\{[^}]+\}.*$/, '');
    if (path && path !== '/' && r.screenId !== 'SCR-015' &&
        links.some((u) => u === `${SEO_ORIGIN}${path}` || u.startsWith(`${SEO_ORIGIN}${path}/`)))
      f.push(`VQA-SEO-012 llms.txt lists private route: ${path}`);
  }
  return f;
}
