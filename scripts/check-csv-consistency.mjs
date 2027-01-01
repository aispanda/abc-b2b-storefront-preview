// Cross-CSV consistency: duplicates, drift and missing links between
// registers. One fact, one home; denormalised copies must match exactly.
// REG-CSV-001..010. Seeded mode must fail.
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const root = new URL('..', import.meta.url).pathname;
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
const dup = (vals) => [...new Set(vals.filter((v, i) => vals.indexOf(v) !== i))];
export function checkCsv({ assets, seo, sources, patterns, products, deferred, iconsCsv, fixturesCsv }) {
  const f = [];
  for (const [name, rows, key] of [['assets', assets, 'assetId'], ['sources', sources, 'sourceId'], ['patterns', patterns, 'patternId'], ['products', products, 'sku']])
    for (const d of dup(rows.map((r) => r[key]))) f.push(`REG-CSV-001 duplicate ${key} ${d} in ${name}.csv`);
  for (const d of dup(sources.map((r) => r.url))) f.push(`REG-CSV-002 duplicate source url ${d}`);
  for (const d of dup(seo.map((r) => `${r.screenId}|${r.stateId}`))) f.push(`REG-CSV-003 duplicate seo screen+state ${d}`);
  const assetIds = new Set(assets.map((a) => a.assetId));
  const sourceIds = new Set(sources.map((s) => s.sourceId));
  const bySku = new Map(assets.filter((a) => a.type === 'product' && !a.name.endsWith('-detail')).map((a) => [a.sku, a]));
  for (const p of products) {
    const a = bySku.get(p.sku);
    if (!a) f.push(`REG-CSV-004 product ${p.sku} has no product asset row`);
    else {
      if (a.altText !== p.imageAlt) f.push(`REG-CSV-005 altText drift ${p.sku}: assets.csv vs slice-products.csv`);
      if (!a.path.endsWith(p.imageUrl.replace(/^assets\//, '')) && a.path !== `src/${p.imageUrl}`)
        f.push(`REG-CSV-005 image path drift ${p.sku}: ${a.path} vs ${p.imageUrl}`);
    }
  }
  for (const s of sources) for (const id of (s.supportsAssets || '').split(';').filter(Boolean))
    if (!assetIds.has(id)) f.push(`REG-CSV-006 source ${s.sourceId} supportsAssets unknown ${id}`);
  for (const p of patterns) {
    if (!p.rule || !p.checkerRule || (!p.usedInScreens && !p.evidencePageIds))
      f.push(`REG-CSV-007 pattern ${p.patternId} missing rule/checkerRule/screens`);
    for (const id of (p.assetIds || '').split(';').filter(Boolean))
      if (!assetIds.has(id)) f.push(`REG-CSV-008 pattern ${p.patternId} unknown asset ${id}`);
    for (const id of (p.sourceIds || '').split(';').filter(Boolean))
      if (!sourceIds.has(id)) f.push(`REG-CSV-008 pattern ${p.patternId} unknown source ${id}`);
    for (const scr of (p.usedInScreens || '').split(';').filter(Boolean))
      if (!/^SCR-\d{3}$/.test(scr)) f.push(`REG-CSV-008 pattern ${p.patternId} bad screen ${scr}`);
    for (const org of (p.evidencePageIds || '').split(';').filter(Boolean))
      if (!/^ORG-00[1-8]$/.test(org)) f.push(`REG-CSV-008 pattern ${p.patternId} bad evidence page ${org}`);
  }
  for (const name of ['quantity-stepper', 'remove-line', 'buy-row', 'product-card', 'filters', 'form', 'checkout', 'navigation-search', 'icon', 'seo', 'product-image'])
    if (!patterns.some((p) => p.name === name)) f.push(`REG-CSV-009 missing consistency pattern ${name}`);
  if (iconsCsv) f.push('REG-CSV-010 duplicate register fixtures/icons.csv exists');
  if (fixturesCsv) f.push('REG-CSV-010 duplicate register fixtures-manifest.csv exists; JSON manifest only');
  if (/fixtures-manifest\.csv/.test(deferred) && !/no fixtures-manifest\.csv|not fixtures-manifest\.csv/.test(deferred))
    f.push('REG-CSV-010 DEFERRED.md still lists fixtures-manifest.csv as a register');
  return f;
}
const read = (p) => parseCsv(readFileSync(join(root, p), 'utf8'));
const data = {
  assets: read('fixtures/registers/assets.csv'), seo: read('fixtures/registers/seo-metadata.csv'),
  sources: read('fixtures/registers/sources.csv'), patterns: read('fixtures/registers/patterns.csv'),
  products: read('fixtures/slice-products.csv'),
  deferred: readFileSync(join(root, 'fixtures/registers/DEFERRED.md'), 'utf8'),
  iconsCsv: existsSync(join(root, 'fixtures/icons.csv')),
  fixturesCsv: existsSync(join(root, 'fixtures/registers/fixtures-manifest.csv')),
};
const findings = checkCsv(data);
if (process.argv.includes('--seeded')) {
  const bad = structuredClone(data);
  bad.assets.push({ ...bad.assets[0] }); bad.sources.push({ ...bad.sources[0], sourceId: 'SRC-DUP-001' });
  bad.seo.push({ ...bad.seo[0] }); bad.products[0].imageAlt = 'drifted';
  bad.products.push({ sku: 'SKU-NONE', imageAlt: 'x', imageUrl: 'assets/products/none.png' });
  bad.patterns = bad.patterns.filter((p) => p.name !== 'quantity-stepper');
  bad.patterns[0].assetIds = 'ICO-999'; bad.iconsCsv = true;
  const seeded = checkCsv(bad);
  const ok = ['REG-CSV-001', 'REG-CSV-002', 'REG-CSV-003', 'REG-CSV-004', 'REG-CSV-005', 'REG-CSV-008', 'REG-CSV-009', 'REG-CSV-010']
    .every((c) => seeded.some((x) => x.startsWith(c)));
  console.log(ok ? `PASS seeded REG-CSV findings=${seeded.length}` : `FAIL seeded ${seeded.join('; ')}`);
  process.exit(ok && !findings.length ? 0 : 1);
}
console.log(findings.length ? `FAIL\n${findings.join('\n')}`
  : `PASS REG-CSV assets=${data.assets.length} seo=${data.seo.length} sources=${data.sources.length} patterns=${data.patterns.length} products=${data.products.length} findings=0`);
process.exit(findings.length ? 1 : 0);
