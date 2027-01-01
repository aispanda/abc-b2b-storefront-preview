// VQA-HOME checker: home category card = name left, count right, same line.
// Owner feedback 2026-12-31: "PPE / Gloves" and "148 products" must not
// stack with wasted space; left/right aligned on one line.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const root = new URL('..', import.meta.url).pathname;
export function checkHomeCategory({ mockJsx, mockCss }) {
  const findings = [];
  if (!/ms-card ms-category-card/.test(mockJsx) || !/ms-category-name/.test(mockJsx) || !/ms-category-count/.test(mockJsx))
    findings.push('VQA-HOME-001 home category card lacks ms-category-card/name/count classes');
  if (!/\.ms-category-card\{[^}]*flex-direction:row[^}]*align-items:center[^}]*justify-content:space-between[^}]*flex-wrap:nowrap/.test(mockCss))
    findings.push('VQA-HOME-002 category card is not one nowrap row, name left / count right');
  if (!/\.ms-category-name\{[^}]*min-height:0/.test(mockCss))
    findings.push('VQA-HOME-003 category name keeps product-title min-height (wasted space)');
  if (!/\.ms-category-count\{[^}]*margin-left:auto[^}]*white-space:nowrap/.test(mockCss))
    findings.push('VQA-HOME-004 category count is not pinned right on the same line');
  if (/box-shadow/.test((mockCss.match(/\.ms-category[^{]*\{[^}]*\}/g) || []).join('')) || /#066afe/i.test(mockCss))
    findings.push('VQA-HOME-005 category card shadow or blue drift #066AFE, owner lock #0176d3');
  return findings;
}
const read = (p) => readFileSync(join(root, p), 'utf8');
const findings = checkHomeCategory({
  mockJsx: read('src/components/StorefrontJourney.jsx') + read('src/mock-site.jsx') + read('src/components/QtyStepper.jsx') + read('src/components/StockBadge.jsx'), mockCss: read('src/styles/mock-site.css'),
});
if (process.argv.includes('--seeded')) {
  const seeded = checkHomeCategory({
    mockJsx: '<a className="ms-card"><span className="ms-title">PPE / Gloves</span><span>148 products</span></a>',
    mockCss: '.ms-card{flex-direction:column}.ms-category-card{box-shadow:0 2px 8px #000} a{color:#066AFE}',
  });
  const codes = Array.from({ length: 5 }, (_, i) => `VQA-HOME-${String(i + 1).padStart(3, '0')}`);
  const ok = codes.every((c) => seeded.some((f) => f.startsWith(c)));
  console.log(ok ? `PASS seeded VQA-HOME findings=${seeded.length}` : `FAIL seeded ${seeded.join('; ')}`);
  process.exit(ok && !findings.length ? 0 : 1);
}
console.log(findings.length ? `FAIL\n${findings.join('\n')}` : 'PASS VQA-HOME findings=0');
process.exit(findings.length ? 1 : 0);
