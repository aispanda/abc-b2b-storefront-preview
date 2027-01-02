// Single asset register checker: fixtures/registers/assets.csv is the ONE
// register for every visual asset. type enum: icon | product | category |
// hero | logo | placeholder (icons are assets; no separate icons.csv).
// Icon rows are name-only (role, set, glyph, where used); no icon artwork is
// vendored in this repository. Glyphs come from lucide-react at build time
// (Lucide ISC; Feather-derived subset MIT); Tabler (MIT) is reserve only by
// flagged exception.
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
export const IMAGE_SPEC = { format: 'webp', quality: '82', widthPx: '1344', heightPx: '1008', maxBytes: 153600, aspect: '4/3' };
// Per-asset-type optimum spec (PAT-IMG-001 prompt templates in patterns.csv)
export const TYPE_SPEC = {
  product: IMAGE_SPEC,
  category: { format: 'webp', quality: '82', widthPx: '1344', heightPx: '1008', maxBytes: 153600 },
  hero: { format: 'webp', quality: '82', widthPx: '1920', heightPx: '1080', maxBytes: 307200 },
  icon: { format: 'svg', quality: 'vector', widthPx: '16', heightPx: '16', maxBytes: 0 },
  logo: { format: 'svg', quality: 'vector', widthPx: '', heightPx: '', maxBytes: 0 },
  placeholder: { format: 'icon', quality: 'vector', widthPx: '', heightPx: '', maxBytes: 0 },
};
// Parse real WebP dimensions from file bytes (VP8 / VP8L / VP8X), never trust CSV alone.
export function webpDimensions(buf) {
  if (!buf || buf.length < 30 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return null;
  const kind = buf.toString('ascii', 12, 16);
  if (kind === 'VP8X') return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
  if (kind === 'VP8L') { const b = buf.readUInt32LE(21); return { width: 1 + (b & 0x3fff), height: 1 + ((b >> 14) & 0x3fff) }; }
  if (kind === 'VP8 ') return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
  return null;
}
export function checkAssets({ assets, fileExists, fileSha, fileSize = null, fileBytes = null }) {
  const f = [];
  if (new Set(assets.map((a) => a.assetId)).size !== assets.length) f.push('REG-AST-001 duplicate assetId');
  if (new Set(assets.filter((a) => a.sha256).map((a) => a.sha256)).size !== assets.filter((a) => a.sha256).length)
    f.push('REG-AST-006 duplicate sha256 asset copy');
  const iconNames = assets.filter((a) => a.type === 'icon').map((a) => a.name);
  if (new Set(iconNames).size !== iconNames.length) f.push('VQA-ICO-001 duplicate icon name in register');
  for (const a of assets) {
    if (!ASSET_TYPES.includes(a.type)) f.push(`REG-AST-008 unknown asset type "${a.type}" ${a.assetId} (allowed: ${ASSET_TYPES.join('/')})`);
    if (!a.name || (a.type !== 'icon' && !a.path)) f.push(`REG-AST-009 missing name/path ${a.assetId}`);
    if (!a.source || !a.productionSource || !(a.usedIn || a.usage)) f.push(`REG-AST-007 incomplete provenance/usage ${a.assetId}`);
    if (a.type === 'icon') {
      if (!/^ICO-\d{3}$/.test(a.assetId) || !a.role || !a.usage || !a.aria || !a.usedIn
        || !['lucide', 'tabler'].includes(a.iconSet) || !a.glyph) {
        f.push(`VQA-ICO-002 incomplete icon row ${a.assetId || a.name}`);
      }
      if (!/^[a-z][a-z0-9-]*$/.test(a.role || ''))
        f.push(`VQA-ICO-002 icon role not kebab-case ${a.assetId}: ${a.role}`);
      if (!/^[a-z0-9-]+$/.test(a.glyph || ''))
        f.push(`VQA-ICO-002 icon glyph not kebab-case ${a.assetId}: ${a.glyph}`);
      if (a.source !== a.iconSet
        || (a.iconSet === 'lucide' && !/^lucide-react@/.test(a.productionSource || ''))
        || (a.iconSet === 'tabler' && !/@tabler\/icons-react@/.test(a.productionSource || ''))) {
        f.push(`VQA-ICO-002 icon set/package drift ${a.assetId}: set=${a.iconSet} source=${a.source} productionSource=${a.productionSource}`);
      }
      if (a.path || a.sha256 || a.format || a.generationPrompt)
        f.push(`VQA-ICO-009 icon row carries artwork fields ${a.assetId} (name-only register entries only)`);
    } else {
      if (!a.altText) f.push(`REG-AST-002 missing altText ${a.assetId}`);
      if (!fileExists(a.path)) f.push(`REG-AST-003 asset file missing ${a.path}`);
      else if (a.sha256 && fileSha(a.path) !== a.sha256) f.push(`REG-AST-004 sha256 drift ${a.path}`);
      if (a.type === 'product' && a.aspect !== '4/3') f.push(`REG-AST-005 product photo aspect not 4/3 ${a.assetId}`);
      if (a.type === 'product' && !a.sku) f.push(`REG-AST-010 product asset missing sku ${a.assetId}`);
      if (a.type === 'product') {
        if (a.format !== IMAGE_SPEC.format || !a.path.endsWith('.webp') || a.quality !== IMAGE_SPEC.quality)
          f.push(`REG-AST-012 product image format/quality drift ${a.assetId} (want WebP quality 82)`);
        if (a.widthPx !== IMAGE_SPEC.widthPx || a.heightPx !== IMAGE_SPEC.heightPx)
          f.push(`REG-AST-013 product image pixels/dimensions drift ${a.assetId} (want 1344x1008 native 4:3)`);
        const bytes = Number(a.bytes), max = Number(a.maxBytes);
        if (!Number.isFinite(bytes) || bytes > IMAGE_SPEC.maxBytes || max !== IMAGE_SPEC.maxBytes)
          f.push(`REG-AST-014 product image byte budget exceeded ${a.assetId} bytes=${a.bytes} maxBytes=${a.maxBytes} (<=153600)`);
        if (fileSize && fileExists(a.path) && fileSize(a.path) !== bytes)
          f.push(`REG-AST-014 product image bytes drift vs disk ${a.assetId}: register=${bytes} disk=${fileSize(a.path)}`);
        if (!/\{altText\}/.test(a.generationPrompt || '') || !/no text/.test(a.generationPrompt || '')
            || !/1344x1008/.test(a.generationPrompt || '') || !/WebP quality 82/.test(a.generationPrompt || ''))
          f.push(`REG-AST-015 product generation prompt template drift ${a.assetId} (need {altText}, no text, 1344x1008, WebP quality 82)`);
      }
      const spec = TYPE_SPEC[a.type];
      if (spec && ['category', 'hero'].includes(a.type)) {
        if (a.format !== spec.format || !a.path.endsWith('.webp') || a.quality !== spec.quality
            || a.widthPx !== spec.widthPx || a.heightPx !== spec.heightPx
            || Number(a.bytes) > spec.maxBytes || Number(a.maxBytes) !== spec.maxBytes
            || !/\{altText\}/.test(a.generationPrompt || ''))
          f.push(`REG-AST-012 ${a.type} image spec drift ${a.assetId} (want WebP q82 ${spec.widthPx}x${spec.heightPx} <=${spec.maxBytes} bytes, prompt {altText})`);
      }
      if (spec && ['logo', 'placeholder'].includes(a.type)) {
        if (a.format !== spec.format || a.quality !== 'vector' || !a.generationPrompt)
          f.push(`REG-AST-015 ${a.type} spec drift ${a.assetId} (want ${spec.format} vector + generation prompt template)`);
      }
      if (fileBytes && a.format === 'webp' && fileExists(a.path)) {
        const dim = webpDimensions(fileBytes(a.path));
        if (!dim || dim.width !== Number(a.widthPx) || dim.height !== Number(a.heightPx))
          f.push(`REG-AST-013 WebP file dimensions drift ${a.assetId}: file=${dim ? `${dim.width}x${dim.height}` : 'not-webp'} register=${a.widthPx}x${a.heightPx}`);
      }
    }
  }
  return f;
}
export function checkIconUsage({ assets, sources, schemaIconNames = [] }) {
  const findings = [];
  const registered = new Set(assets.filter((a) => a.type === 'icon').map((a) => a.name));
  const used = new Set(schemaIconNames);
  for (const [file, text] of Object.entries(sources)) {
    for (const m of text.matchAll(/<Icon name="([a-z]+)"/g)) used.add(m[1]);
    for (const m of text.matchAll(/data-icon="([a-z]+)"/g)) used.add(m[1]);
    if (/<svg/.test(text) && !/analytics\/WidgetRenderer\.jsx$/.test(file)) { // chart SVG is data viz, not an icon
      findings.push(`VQA-ICO-003 inline svg outside WidgetRenderer: ${file}`);
    }
    if (/[\u{1F300}-\u{1FAFF}★☆]/u.test(text)) findings.push(`VQA-ICO-004 emoji/glyph icon in ${file}`);
  }
  for (const name of used) if (!registered.has(name)) findings.push(`VQA-ICO-005 unregistered icon used: ${name}`);
  for (const name of registered) if (!used.has(name)) findings.push(`VQA-ICO-006 registered icon never used: ${name}`);
  // VQA-ICO-008 ICONS map in Icon.jsx == registered icons 1:1; no inline sprite paths.
  const iconSrc = sources['src/components/Icon.jsx'] || '';
  const iconsBlock = iconSrc.match(/export const ICONS = \{([\s\S]*?)\n\};/)?.[1] || '';
  const iconNames = new Set([...iconsBlock.matchAll(/^\s{2}([a-z]+):/gm)].map((m) => m[1]));
  for (const name of registered) if (!iconNames.has(name))
    findings.push(`VQA-ICO-008 registered icon ${name} has no ICONS mapping in Icon.jsx`);
  for (const name of iconNames) if (!registered.has(name))
    findings.push(`VQA-ICO-008 ICONS mapping ${name} has no assets.csv type=icon row`);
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
const objectsSchema = JSON.parse(readFileSync(join(root, 'fixtures/registers/objects-schema.json'), 'utf8'));
const schemaIconNames = Object.values(objectsSchema.objects || {}).map((o) => o.iconName).filter(Boolean);
const deferred = readFileSync(join(root, 'fixtures/registers/DEFERRED.md'), 'utf8');
const sources = Object.fromEntries(walk(join(root, 'src'))
  .filter((p) => /\.(jsx|js|tsx|ts)$/.test(p))
  .map((p) => [p.replace(root, ''), readFileSync(p, 'utf8')]));
const css = Object.fromEntries(walk(join(root, 'src/styles'))
  .filter((p) => p.endsWith('.css'))
  .map((p) => [p.replace(root, ''), readFileSync(p, 'utf8')]));
const fileExists = (p) => existsSync(join(root, p));
const fileSha = (p) => createHash('sha256').update(readFileSync(join(root, p))).digest('hex');
const fileSize = (p) => statSync(join(root, p)).size;
const fileBytes = (p) => readFileSync(join(root, p));
const assetsText = readFileSync(join(root, 'fixtures/registers/assets.csv'), 'utf8');
const patternsText = readFileSync(join(root, 'fixtures/registers/patterns.csv'), 'utf8');
const tokensText = readFileSync(join(root, 'fixtures/registers/tokens.csv'), 'utf8');
const findings = [
  ...checkAssets({ assets, fileExists, fileSha, fileSize, fileBytes }),
  ...checkIconUsage({ assets, sources, schemaIconNames }),
  ...checkImagesAndBlue({ css }),
];
for (const needle of ['PAT-IMG-001', 'WebP', 'quality 82', '1344x1008', '153600', '800x600',
  "product='Studio product photo of {altText}", "category='Category tile", "hero='Wide storefront hero",
  "icon='Open-source Lucide glyph {glyph} from set {iconSet} (ISC; Feather-derived subset MIT): name-only register row role {role} in assets.csv",
  "logo='Vector logo", "placeholder='Neutral placeholder"])
  if (!patternsText.includes(needle)) findings.push(`REG-AST-015 PAT-IMG-001 image spec/prompt template missing: ${needle}`);
for (const [label, text] of [['assets.csv', assetsText], ['patterns.csv', patternsText]])
  if (/sldsIcon|slds-sprite|slds-icons|SLDS utility icon|utility:/.test(text))
    findings.push(`VQA-ICO-010 proprietary/vendored icon reference in ${label}`);
const vendoredSvg = [];
(function scanSvg(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', 'storybook-static', 'test-results', 'runs'].includes(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) scanSvg(full);
    else if (/\.svg$/i.test(entry.name)) vendoredSvg.push(full.replace(root, ''));
  }
})(root);
for (const p of vendoredSvg) findings.push(`VQA-ICO-009 vendored icon artwork file ${p}`);
for (const needle of ['--spec-image-aspect,4 / 3', '--spec-image-max-width,800px', '--spec-image-fit,contain'])
  if (!tokensText.includes(needle)) findings.push(`REG-AST-013 image token missing: ${needle}`);
for (const dup of ['fixtures/icons.csv', 'fixtures/registers/icons.csv',
  'fixtures/fixtures-manifest.csv', 'fixtures/registers/fixtures-manifest.csv'])
  if (existsSync(join(root, dup)))
    findings.push(`REG-AST-011 duplicate register ${dup} exists; icons belong in assets.csv type=icon, fixtures manifest is JSON only`);
if (!/seo-metadata\.csv/.test(deferred) || !/personas-permissions/.test(deferred) || !/fixtures-manifest\.json/.test(deferred) || !/patterns\.csv/.test(deferred) || !/PAT-IMG-001/.test(deferred) || !/SRC-WCAG-001/.test(deferred) || !/screenIds,componentIds/.test(deferred))
  findings.push('REG-DEF-001 deferred tracker incomplete');
if (process.argv.includes('--seeded')) {
  const bad = structuredClone(assets);
  bad[0].altText = ''; bad[0].sha256 = 'deadbeef'; bad[1].aspect = '1/1'; bad[2].path = 'src/assets/products/missing.png';
  bad[3].type = 'banner';
  const prod = bad.find((a) => a.type === 'product');
  prod.format = 'png'; prod.quality = '60'; prod.widthPx = '800'; prod.heightPx = '600';
  prod.bytes = '999999'; prod.maxBytes = '999999'; prod.generationPrompt = 'a photo';
  const ico = bad.find((a) => a.type === 'icon'); ico.glyph = ''; ico.path = '#ico-star';
  bad.push({ ...prod, assetId: 'AST-900', type: 'category', name: 'seeded-category', sku: '', format: 'png' });
  bad.push({ ...bad.find((a) => a.type === 'icon'), assetId: 'ICO-099', name: 'ghost', role: 'action-ghost', glyph: 'ghost', iconSet: 'lucide', usage: 'nowhere', usedIn: '' });
  const seeded = [
    ...checkAssets({ assets: bad, fileExists, fileSha, fileSize, fileBytes }),
    ...checkIconUsage({ assets: bad, sources: { ...sources, 'src/mock-site.jsx': sources['src/mock-site.jsx'] + '\n<Icon name="rocket" /> ★\n<svg></svg>',
      'src/components/Icon.jsx': (sources['src/components/Icon.jsx'] || '').replace('export const ICONS = {', "export const ICONS = {\n  rocket: Rocket,") } }),
    ...checkImagesAndBlue({ css: { x: '.ms-img{padding:12px;background:#f3f3f3;border:1px solid #c9c9c9;aspect-ratio:1/1} a{color:#066AFE}' } }),
  ];
  const ok = ['REG-AST-002','REG-AST-004','REG-AST-005','REG-AST-003','REG-AST-008',
    'VQA-ICO-002','VQA-ICO-006','VQA-ICO-005','VQA-ICO-004','VQA-ICO-003','VQA-ICO-007','VQA-ICO-008','VQA-ICO-009','VQA-IMG-001','REG-AST-012','REG-AST-013','REG-AST-014','REG-AST-015']
    .every((c) => seeded.some((x) => x.startsWith(c)));
  console.log(ok ? `PASS seeded REG-AST/VQA-ICO/IMG findings=${seeded.length}` : `FAIL seeded ${seeded.join('; ')}`);
  process.exit(ok && !findings.length ? 0 : 1);
}
const byType = ASSET_TYPES.map((t) => `${t}=${assets.filter((a) => a.type === t).length}`).join(' ');
console.log(findings.length ? `FAIL\n${findings.join('\n')}` : `PASS REG-AST/VQA-ICO/IMG assets=${assets.length} (${byType}) findings=0`);
process.exit(findings.length ? 1 : 0);
