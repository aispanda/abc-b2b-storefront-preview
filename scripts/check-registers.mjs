// Single asset register checker: fixtures/registers/assets.csv is the ONE
// register for every visual asset. type enum: icon | product | category |
// hero | logo | placeholder (icons are assets; no separate icons.csv).
// Rules: REG-AST (register integrity) + VQA-ICO (icon usage in src) +
// VQA-IMG (flush product photos) + brand blue lock #0176d3.
// Other registers deferred in fixtures/registers/DEFERRED.md.
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
const root = new URL('..', import.meta.url).pathname;
export const ASSET_TYPES = ['icon', 'product', 'category', 'hero', 'logo', 'placeholder'];
function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i];
    if (q) { if (c === '"' && text[i+1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c; }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.some((c) => c !== ''));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}
export function checkAssets({ assets, fileExists, fileSha }) {
  const f = [];
  if (new Set(assets.map((a) => a.assetId)).size !== assets.length) f.push('REG-AST-001 duplicate assetId');
  if (new Set(assets.filter((a) => a.sha256).map((a) => a.sha256)).size !== assets.filter((a) => a.sha256).length)
    f.push('REG-AST-006 duplicate sha256 asset copy');
  const iconNames = assets.filter((a) => a.type === 'icon').map((a) => a.name);
  if (new Set(iconNames).size !== iconNames.length) f.push('VQA-ICO-001 duplicate icon name in register');
  for (const a of assets) {
    if (!ASSET_TYPES.includes(a.type)) f.push(`REG-AST-008 unknown asset type "${a.type}" ${a.assetId} (allowed: ${ASSET_TYPES.join('/')})`);
    if (!a.name || !a.path) f.push(`REG-AST-009 missing name/path ${a.assetId}`);
    if (!a.source || !a.productionSource || !(a.usedIn || a.usage)) f.push(`REG-AST-007 incomplete provenance/usage ${a.assetId}`);
    if (a.type === 'icon') {
      if (!/^ICO-\d{3}$/.test(a.assetId) || !a.sldsIcon?.startsWith('utility:') || !a.usage || !a.aria
        || a.path !== `#ico-${a.name}` || !/^\d+$/.test(a.sizePx || '')) {
        f.push(`VQA-ICO-002 incomplete icon row ${a.assetId || a.name}`);
      }
    } else {
      if (!a.altText) f.push(`REG-AST-002 missing altText ${a.assetId}`);
      if (!fileExists(a.path)) f.push(`REG-AST-003 asset file missing ${a.path}`);
      else if (a.sha256 && fileSha(a.path) !== a.sha256) f.push(`REG-AST-004 sha256 drift ${a.path}`);
      if (a.type === 'product' && a.aspect !== '4/3') f.push(`REG-AST-005 product photo aspect not 4/3 ${a.assetId}`);
      if (a.type === 'product' && !a.sku) f.push(`REG-AST-010 product asset missing sku ${a.assetId}`);
    }
  }
  return f;
}
export function checkIconUsage({ assets, sources }) {
  const findings = [];
  const registered = new Set(assets.filter((a) => a.type === 'icon').map((a) => a.name));
  const used = new Set();
  for (const [file, text] of Object.entries(sources)) {
    for (const m of text.matchAll(/<Icon name="([a-z]+)"/g)) used.add(m[1]);
    for (const m of text.matchAll(/data-icon="([a-z]+)"/g)) used.add(m[1]);
    if (/<svg/.test(text) && !/(Icon|ProductImage)\.jsx$/.test(file)) {
      findings.push(`VQA-ICO-003 inline svg outside Icon/ProductImage: ${file}`);
    }
    if (/[\u{1F300}-\u{1FAFF}★☆]/u.test(text)) findings.push(`VQA-ICO-004 emoji/glyph icon in ${file}`);
  }
  for (const name of used) if (!registered.has(name)) findings.push(`VQA-ICO-005 unregistered icon used: ${name}`);
  for (const name of registered) if (!used.has(name)) findings.push(`VQA-ICO-006 registered icon never used: ${name}`);
  return findings;
}
export function checkImagesAndBlue({ css }) {
  const findings = [];
  const all = Object.values(css).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  if (/#066afe/i.test(all)) findings.push('VQA-ICO-007 brand blue drift: #066AFE present, owner lock #0176d3');
  if (!/#0176d3/i.test(all)) findings.push('VQA-ICO-007 brand blue #0176d3 missing');
  for (const cls of ['slice-product-image', 'slice-pdp-image', 'slice-cart-image', 'ms-img', 'ms-line img']) {
    const m = all.match(new RegExp('\\.' + cls.replace(' ', '\\s+') + '\\{([^}]*)\\}'))
      || all.match(new RegExp(cls.replace('.', '\\.') + '\\{([^}]*)\\}'));
    const body = m?.[1] || '';
    if (!/padding:\s*0/.test(body) || !/background:\s*transparent/.test(body)
      || !/border:\s*0/.test(body) || !/(4\/3|--spec-image-aspect)/.test(body)) {
      findings.push(`VQA-IMG-001 image not flush native 4/3: ${cls}`);
    }
  }
  return findings;
}
function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const assets = parseCsv(readFileSync(join(root, 'fixtures/registers/assets.csv'), 'utf8'));
const deferred = readFileSync(join(root, 'fixtures/registers/DEFERRED.md'), 'utf8');
const sources = Object.fromEntries(walk(join(root, 'src'))
  .filter((p) => /\.(jsx|js)$/.test(p))
  .map((p) => [p.replace(root, ''), readFileSync(p, 'utf8')]));
const css = Object.fromEntries(walk(join(root, 'src/styles'))
  .filter((p) => p.endsWith('.css'))
  .map((p) => [p.replace(root, ''), readFileSync(p, 'utf8')]));
const fileExists = (p) => existsSync(join(root, p));
const fileSha = (p) => createHash('sha256').update(readFileSync(join(root, p))).digest('hex');
const findings = [
  ...checkAssets({ assets, fileExists, fileSha }),
  ...checkIconUsage({ assets, sources }),
  ...checkImagesAndBlue({ css }),
];
if (existsSync(join(root, 'fixtures/icons.csv'))) findings.push('REG-AST-011 duplicate register fixtures/icons.csv exists; icons belong in assets.csv type=icon');
if (!/seo-metadata\.csv/.test(deferred) || !/personas-permissions/.test(deferred) || !/fixtures-manifest\.json/.test(deferred) || !/patterns\.csv/.test(deferred))
  findings.push('REG-DEF-001 deferred tracker incomplete');
if (process.argv.includes('--seeded')) {
  const bad = structuredClone(assets);
  bad[0].altText = ''; bad[0].sha256 = 'deadbeef'; bad[1].aspect = '1/1'; bad[2].path = 'src/assets/products/missing.png';
  bad[3].type = 'banner';
  bad.push({ ...bad.find((a) => a.type === 'icon'), assetId: 'ICO-099', name: 'ghost', path: '#ico-ghost', sldsIcon: 'utility:ghost', usage: 'nowhere' });
  const seeded = [
    ...checkAssets({ assets: bad, fileExists, fileSha }),
    ...checkIconUsage({ assets: bad, sources: { ...sources, 'src/mock-site.jsx': sources['src/mock-site.jsx'] + '\n<Icon name="rocket" /> ★\n<svg></svg>' } }),
    ...checkImagesAndBlue({ css: { x: '.ms-img{padding:12px;background:#f3f3f3;border:1px solid #c9c9c9;aspect-ratio:1/1} a{color:#066AFE}' } }),
  ];
  const ok = ['REG-AST-002','REG-AST-004','REG-AST-005','REG-AST-003','REG-AST-008',
    'VQA-ICO-006','VQA-ICO-005','VQA-ICO-004','VQA-ICO-003','VQA-ICO-007','VQA-IMG-001']
    .every((c) => seeded.some((x) => x.startsWith(c)));
  console.log(ok ? `PASS seeded REG-AST/VQA-ICO/IMG findings=${seeded.length}` : `FAIL seeded ${seeded.join('; ')}`);
  process.exit(ok && !findings.length ? 0 : 1);
}
const byType = ASSET_TYPES.map((t) => `${t}=${assets.filter((a) => a.type === t).length}`).join(' ');
console.log(findings.length ? `FAIL\n${findings.join('\n')}` : `PASS REG-AST/VQA-ICO/IMG assets=${assets.length} (${byType}) findings=0`);
process.exit(findings.length ? 1 : 0);
