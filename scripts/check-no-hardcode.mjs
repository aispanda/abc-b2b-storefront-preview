// REG-HARD checker (owner direction 2026-12-31: nothing hard-coded).
// Labels live in fixtures/registers/ui-copy.csv (REG-COPY), product/data
// in fixtures/registers, colors in token CSS only. This checker fails:
//  REG-HARD-001 hex color outside token files (CSS or inline style)
//  REG-HARD-002 hardcoded data literal (SKU/order/asset path) in
//               components or mock (stories stress fixture data exempt)
//  REG-HARD-003 hardcoded price literal in components or mock
//  REG-HARD-004 hardcoded label (delegates to REG-COPY ui-copy checker)
//  REG-HARD-005 generated story drift guard missing from generate:check
//  REG-HARD-006 inline style={...} in components/mock (layout in
//               classes/tokens; style={variable} counts too — Grok M2;
//               Icon.jsx sprite/icon sizing allowlisted only)
//  REG-HARD-007 hardcoded email/persona literal in components/mock/lib
//               (persona data lives in fixtures; split-'@' concat too)
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { checkUiCopy } from './check-ui-copy.mjs';
import { parseCsv } from './lib/seo-register.mjs';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');
const TOKEN_CSS = new Set(['tokens.generated.css']); // spec-tokens.css deleted in token merge; allowlisting it would resurrect it
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

export function checkNoHardcode({ css, code, uiCopyFindings, packageJson }) {
  const f = [];
  for (const [file, raw] of Object.entries(css)) {
    if (TOKEN_CSS.has(file.split('/').pop())) continue;
    for (const m of stripComments(raw).matchAll(/#[0-9a-fA-F]{3,8}\b|\brgba?\([^)]*\)|\bhsla?\([^)]*\)/g))
      f.push(`REG-HARD-001 color literal ${m[0]} in ${file} (use var(--token) from tokens.generated.css)`);
  }
  for (const [file, raw] of Object.entries(code)) {
    const src = stripComments(raw);
    for (const m of src.matchAll(/#[0-9a-fA-F]{3,8}\b|\brgba?\([^)]*\)|\bhsla?\([^)]*\)/g))
      f.push(`REG-HARD-001 color literal ${m[0]} in ${file} (use var(--token))`);
    if (!file.includes('/stories/')) {
      for (const m of src.matchAll(/['"`](SKU-[A-Z0-9-]+|ORD-[A-Z0-9-]+|assets\/products\/[^'"`]+)['"`]/g))
        f.push(`REG-HARD-002 hardcoded data literal "${m[1]}" in ${file} (move to fixtures/registers)`);
      for (const m of src.matchAll(/\$\d+\.\d{2}\b/g))
        f.push(`REG-HARD-003 hardcoded price "${m[0]}" in ${file} (move to fixture data)`);
    }
  }
  for (const [file, raw] of Object.entries(code)) {
    const src = stripComments(raw);
    if ((file.startsWith('src/components/') || file === 'src/mock-site.jsx')
        && !file.endsWith('/Icon.jsx') && /style=\{/.test(src))
      f.push(`REG-HARD-006 inline style={...} in ${file} (use a semantic class in mock-site.css/components.css with var(--token))`);
    if (!file.includes('/stories/')
        && (/[\w.+-]+@[\w-]+\.[\w.]+/.test(src) || /['"`]@['"`]\s*\+|\+\s*['"`]@['"`]/.test(src)))
      f.push(`REG-HARD-007 hardcoded email/persona literal in ${file} (persona data lives in fixtures/registers, not code)`);
  }
  for (const finding of uiCopyFindings)
    f.push(`REG-HARD-004 hardcoded label: ${finding}`);
  const genCheck = packageJson?.scripts?.['generate:check'] || '';
  if (!genCheck.includes('generate-screen-catalog.mjs --check') || !genCheck.includes('generate-ui-copy.mjs --check'))
    f.push('REG-HARD-005 generate:check must include screen-catalog (generated stories) and ui-copy drift checks');
  return f;
}

const walk = (dir) => readdirSync(join(root, dir), { recursive: true })
  .map((x) => `${dir}/${String(x).replaceAll('\\', '/')}`)
  .filter((x) => x.endsWith('.jsx') || x.endsWith('.js'));

function load() {
  const css = Object.fromEntries(readdirSync(join(root, 'src/styles'))
    .filter((f) => f.endsWith('.css')).map((f) => [`src/styles/${f}`, read(`src/styles/${f}`)]));
  // Recursive components + ALL of src/lib (Grok PR28 M1/M2: nested
  // component dirs and lib files other than seo.js escaped the scan).
  const codeFiles = [
    ...walk('src/components'), ...walk('src/lib'),
    'src/mock-site.jsx', 'src/mock-site-config.js',
    'src/stories/Phase1Interactions.stories.jsx', 'src/stories/QuantitySelector.stories.jsx',
    'src/stories/StorefrontComponents.stories.jsx', 'src/stories/StorefrontJourney.stories.jsx',
    ...['pages', 'screens'].flatMap((d) => readdirSync(join(root, 'src/stories', d))
      .filter((x) => x.endsWith('.stories.jsx')).map((x) => `src/stories/${d}/${x}`)),
  ];
  const code = Object.fromEntries(codeFiles.map((f) => [f, read(f)]));
  const uiCopySources = Object.fromEntries([
    'src/mock-site.jsx', 'src/mock-site-config.js', 'src/admin.jsx',
    'fixtures/registers/objects-schema.json', 'fixtures/registers/reports.json',
    'fixtures/registers/reports.csv', 'fixtures/registers/dashboards.json',
    'fixtures/registers/paths.json', 'fixtures/registers/page-layouts.json',
    'fixtures/registers/navigation.json',
    ...codeFiles.filter((f) => f.startsWith('src/components/') || f.startsWith('src/lib/')
      || f.startsWith('src/stories/')),
  ].map((f) => [f, read(f)]));
  uiCopySources['fixtures/registers/actions.csv'] = JSON.stringify(
    parseCsv(read('fixtures/registers/actions.csv')));
  return {
    css, code,
    uiCopyFindings: checkUiCopy({
      csvText: read('fixtures/registers/ui-copy.csv'),
      generatedText: read('src/generated/ui-copy.json'),
      sources: uiCopySources,
    }),
    packageJson: JSON.parse(read('package.json')),
  };
}

const findings = checkNoHardcode(load());
if (process.argv.includes('--seeded')) {
  const seeded = checkNoHardcode({
    css: { 'src/styles/components.css': '.x{color:#0176d3}', 'src/styles/spec-tokens.css': ':root{--a:#0176d3}' },
    code: { 'src/components/X.jsx': 'const a="SKU-NIT-100"; const b=\'$18.49\'; const c=\'#fff\'; const d="rgba(1,2,3,.5)"; const e=<div style={{width:1}}/>;',
      // Grok M2 bypasses: style={variable} and split-'@' persona email.
      'src/components/Y.jsx': 'const s={width:1}; const e=<div style={s}/>; const m="jordan.ellis" + "@" + "example.com";',
      'src/lib/z.js': 'export const contact = "buyer" + "@" + "example.com";' },
    uiCopyFindings: ['REG-COPY-007 hardcoded JSX label in X: "Order Summary"'],
    packageJson: { scripts: { 'generate:check': 'node scripts/generate.mjs --check' } },
  });
  const codes = ['REG-HARD-001', 'REG-HARD-002', 'REG-HARD-003', 'REG-HARD-004', 'REG-HARD-005', 'REG-HARD-006', 'REG-HARD-007'];
  const ok = codes.every((c) => seeded.some((x) => x.startsWith(c)))
    && seeded.filter((x) => x.startsWith('REG-HARD-001')).length === 4
    && seeded.some((x) => x.startsWith('REG-HARD-006') && x.includes('Y.jsx'))
    && seeded.filter((x) => x.startsWith('REG-HARD-007')).length === 2;
  console.log(ok ? `PASS seeded REG-HARD findings=${seeded.length}` : `FAIL seeded ${seeded.join('; ')}`);
  process.exit(ok && !findings.length ? 0 : 1);
}
console.log(findings.length ? `FAIL\n${findings.join('\n')}` : 'PASS REG-HARD findings=0');
process.exit(findings.length ? 1 : 0);
