// P0 register checker: assets.csv only (priority). Other registers are
// deferred in fixtures/registers/DEFERRED.md, not yet source of truth.
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
const root = new URL('..', import.meta.url).pathname;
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
  for (const a of assets) {
    if (!a.altText) f.push(`REG-AST-002 missing altText ${a.assetId}`);
    if (!a.source || !a.productionSource || !a.usedIn) f.push(`REG-AST-007 incomplete provenance/usage ${a.assetId}`);
    if (a.kind === 'product-photo') {
      if (!fileExists(a.path)) f.push(`REG-AST-003 asset file missing ${a.path}`);
      else if (fileSha(a.path) !== a.sha256) f.push(`REG-AST-004 sha256 drift ${a.path}`);
      if (a.aspect !== '4/3') f.push(`REG-AST-005 product photo aspect not 4/3 ${a.assetId}`);
    }
  }
  return f;
}
const assets = parseCsv(readFileSync(join(root, 'fixtures/registers/assets.csv'), 'utf8'));
const deferred = readFileSync(join(root, 'fixtures/registers/DEFERRED.md'), 'utf8');
const fileExists = (p) => existsSync(join(root, p));
const fileSha = (p) => createHash('sha256').update(readFileSync(join(root, p))).digest('hex');
const findings = checkAssets({ assets, fileExists, fileSha });
if (!/seo\.csv/.test(deferred) || !/personas\.csv/.test(deferred) || !/fixtures-manifest\.csv/.test(deferred))
  findings.push('REG-DEF-001 deferred tracker incomplete');
if (process.argv.includes('--seeded')) {
  const bad = structuredClone(assets);
  bad[0].altText = ''; bad[0].sha256 = 'deadbeef'; bad[1].aspect = '1/1'; bad[2].path = 'src/assets/products/missing.png';
  const seeded = checkAssets({ assets: bad, fileExists, fileSha });
  const ok = ['REG-AST-002','REG-AST-004','REG-AST-005','REG-AST-003'].every((c) => seeded.some((x) => x.startsWith(c)));
  console.log(ok ? `PASS seeded REG-AST findings=${seeded.length}` : `FAIL seeded ${seeded.join('; ')}`);
  process.exit(ok && !findings.length ? 0 : 1);
}
console.log(findings.length ? `FAIL\n${findings.join('\n')}` : `PASS REG-AST assets=${assets.length} findings=0 (seo/personas/fixtures-manifest/routes deferred)`);
process.exit(findings.length ? 1 : 0);
