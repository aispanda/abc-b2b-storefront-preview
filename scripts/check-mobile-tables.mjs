// REG-MOB checker: at phone width (390px) no list or related-list
// column may be clipped without a scroll affordance. The fix is
// stronger than a scroll hint: the generic schema DataTable reflows
// to stacked, labelled cards at <=640px (admin-theme.css), so every
// column is visible. Runtime proof for every object/related list is
// tests/e2e/admin-mobile.spec.js; this static gate keeps the wiring
// from being removed silently.
//  REG-MOB-001 list AND related DataTables carry .schema-datatable
//              and every cell carries its schema label (data-label)
//  REG-MOB-002 <=640px card reflow: block table/rows/cells, no
//              sideways scroll container, cells wrap (no nowrap clip)
//  REG-MOB-003 labels render beside values (::before attr(data-label))
//              and the header row is visually hidden, not display:none
//  REG-MOB-004 no page-level horizontal overflow guards (border-box
//              search input, table max-width/min-width)
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const root = new URL('..', import.meta.url).pathname;

export function checkMobileTables({ schemaViews, adminCss }) {
  const f = [];
  const tables = (schemaViews.match(/className="schema-datatable"/g) || []).length;
  if (tables < 2)
    f.push(`REG-MOB-001 only ${tables} schema-datatable table(s); list and related lists must both opt in`);
  if (!/className="schema-cell" data-label=\{copy\(field\.labelKey\)\}/.test(schemaViews))
    f.push('REG-MOB-001 cells lack data-label from the schema labelKey register');
  const media = adminCss.match(/@media \(max-width: 640px\) \{([\s\S]*?)\n\}/)?.[1] || '';
  if (!/\.schema-datatable table,[\s\S]*?\.schema-datatable td \{ display: block; width: 100%; \}/.test(media)
    || !/\[data-slot="table-container"\] \{ overflow-x: visible; \}/.test(media)
    || !/\.schema-datatable td \{ white-space: normal;/.test(media))
    f.push('REG-MOB-002 <=640px stacked-card reflow missing (block rows, visible overflow, wrapping cells)');
  if (!/\.schema-cell::before \{[\s\S]*?content: attr\(data-label\);/.test(media)
    || !/\.schema-datatable thead \{[\s\S]*?clip: rect\(0 0 0 0\);/.test(media)
    || /\.schema-datatable thead \{[^}]*display: none/.test(media))
    f.push('REG-MOB-003 cell labels not rendered from data-label, or header row removed from a11y tree');
  if (!/\.schema-search input \{ box-sizing: border-box; max-width: 100%; \}/.test(adminCss)
    || !/\.schema-datatable \{ max-width: 100%; min-width: 0; \}/.test(adminCss))
    f.push('REG-MOB-004 page-overflow guards missing (search input border-box / table max-width)');
  return f;
}

const read = (p) => readFileSync(join(root, p), 'utf8');
const findings = checkMobileTables({
  schemaViews: read('src/components/admin-explorer/SchemaViews.jsx'),
  adminCss: read('src/styles/admin-theme.css'),
});
if (process.argv.includes('--seeded')) {
  // Seeded failure: the pre-fix shape (plain DataTable, nowrap cells in
  // an invisible sideways scroller, no labels) must trip every code.
  const seeded = checkMobileTables({
    schemaViews: '<DataTable rowClick="show" bulkActionButtons={false}><Column /></DataTable>'
      + '<DataTable rowClick="show" bulkActionButtons={false}><Column /></DataTable>',
    adminCss: '.schema-search { width: min(30rem, calc(100vw - 4rem)); }',
  });
  const codes = ['REG-MOB-001', 'REG-MOB-002', 'REG-MOB-003', 'REG-MOB-004'];
  const ok = codes.every((c) => seeded.some((x) => x.startsWith(c)));
  console.log(ok ? `PASS seeded REG-MOB findings=${seeded.length}` : `FAIL seeded ${seeded.join('; ')}`);
  process.exit(ok && !findings.length ? 0 : 1);
}
console.log(findings.length ? `FAIL\n${findings.join('\n')}` : 'PASS REG-MOB-001..004 findings=0');
process.exit(findings.length ? 1 : 0);
