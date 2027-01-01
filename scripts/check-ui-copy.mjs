// REG-COPY checker: every mock label lives in
// fixtures/registers/ui-copy.csv (key,text,screenIds,componentIds,notes), generated to
// src/generated/ui-copy.json. No hardcoded label text in the mock
// (src/mock-site.jsx + src/mock-site-config.js): JSX text and
// capitalized / multi-word string literals fail unless allowlisted
// as data/code (routes, ids, class names, fixture values).
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseCsv } from './lib/seo-register.mjs';
const root = new URL('..', import.meta.url).pathname;
// Data/code literals that are not labels: mock order/coupon codes,
// address-type option values, currency. (Persona name removed from
// this allowlist 2027-01-01: AuthPage reads it from the profile
// fixture now — Grok PR28 M2.)
const ALLOW = new Set(['ORD-10501', 'ORD-2026-10501', 'Enter', // keyboard key name, not a label
  'Shipping', 'Billing', 'USD', 'US',
  // Fixture data-point names used as lookup keys (values are ui-copy):
  'Cart line product name', 'Cart line total', 'Cart line quantity',
  // LWR component-name lookup keys (src/lib/page-applicability.js,
  // matched against register data, never rendered as labels):
  'Button', 'Checkout Button', 'Request Quote', 'Reorder Button',
  'Cart Items', 'Remove cart line',
  'Coupon code placeholder', 'Applied promotion adjustment',
  'Cart product subtotal', 'Cart quote help',
  // Quantity story fixture state keys:
  'Loading', 'Available', 'Error', 'Unavailable',
  // Stress-story fixture product data (test data, not labels):
  'Nitrile Examination Gloves Powder-Free Textured Fingertips Medical Grade Extra Long Cuff 100',
  'Stress product image unavailable', 'In stock',
  // schema.org JSON-LD vocabulary (seo.js), not buyer labels:
  'Organization', 'WebSite', 'SearchAction', 'CollectionPage', 'ItemList',
  'ListItem', 'BreadcrumbList', 'Product', 'Offer', 'Brand',
  'required name=search_term_string']);
export function checkUiCopy({ csvText, generatedText, sources, askText = '' }) {
  const f = [];
  const header = csvText.split('\n')[0].trim();
  if (header !== 'key,text,screenIds,componentIds,notes') f.push(`REG-COPY-001 ui-copy.csv header is "${header}", want key,text,screenIds,componentIds,notes`);
  const rows = parseCsv(csvText);
  const keys = new Set();
  for (const r of rows) {
    if (!r.key || !r.text || !r.notes) f.push(`REG-COPY-002 blank key/text/notes row ${JSON.stringify(r)}`);
    if (keys.has(r.key)) f.push(`REG-COPY-003 duplicate ui-copy key ${r.key}`);
    keys.add(r.key);
    if (!/^(mock|storybook)\.[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+$/.test(r.key || '')) f.push(`REG-COPY-004 key not mock.*/storybook.* dotted: ${r.key}`);
    if (!r.screenIds || !r.componentIds) f.push(`REG-COPY-010 blank screenIds/componentIds mapping for ${r.key}`);
    for (const t of (r.screenIds || '').split(';').filter(Boolean))
      if (!/^SCR-\d{3}$/.test(t)) f.push(`REG-COPY-011 invalid screenId "${t}" for ${r.key}`);
    for (const t of (r.componentIds || '').split(';').filter(Boolean))
      if (!/^(CMP-\d{3}|[A-Z][A-Za-z]+)$/.test(t)) f.push(`REG-COPY-012 invalid componentId "${t}" for ${r.key}`);
  }
  // Duplicate text: never auto-merge (context may differ); each duplicate
  // must be on the owner ask list ui-copy-duplicates-ask.md.
  const byText = {};
  for (const r of rows) (byText[r.text.trim().toLowerCase()] ||= []).push(r.key); // case-only dupes are dupes (owner: same thing)
  for (const [text, ks] of Object.entries(byText))
    if (ks.length > 1 && !askText.toLowerCase().includes(`"${text}"`))
      f.push(`REG-COPY-013 duplicate text "${text}" (${ks.join(', ')}) not on ui-copy-duplicates-ask.md ask list`);
  let generated = null;
  try { generated = JSON.parse(generatedText); } catch { f.push('REG-COPY-005 generated ui-copy.json is not valid JSON'); }
  if (generated) {
    const want = Object.fromEntries(rows.map((r) => [r.key, r.text]));
    if (JSON.stringify(generated.copy) !== JSON.stringify(want))
      f.push('REG-COPY-005 generated ui-copy.json drifted from ui-copy.csv (run node scripts/generate-ui-copy.mjs)');
  }
  const used = new Set();
  for (const [file, raw0] of Object.entries(sources)) {
    // Generated story meta titles are screen-title register data, not labels.
    const raw = /src\/stories\/(pages|screens)\//.test(file) ? raw0.replace(/^\s*title:.*$/gm, '')
      : (file.endsWith('objects-schema.json') || file.endsWith('paths.json')) ? raw0.replace(/^\s*"apiName":.*$/gm, '').replace(/^\s*"value":\s*".*",?$/gm, '') // API names and picklist values are data, not labels
      : raw0;
    const src = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '') // strip block+line comments
      .replace(/new Error\((?:`[^`]*`|'[^']*'|"[^"]*")\)/g, ''); // developer errors, not buyer labels
    for (const m of src.matchAll(/copy\('([^']+)'/g)) {
      used.add(m[1]);
      if (!keys.has(m[1])) f.push(`REG-COPY-006 ${file} uses missing ui-copy key ${m[1]}`);
    }
    for (const m of src.matchAll(/['"]((?:mock|storybook)\.[^'"]+)['"]/g)) used.add(m[1]); // schema JSON labelKeys count as use
    for (const m of src.matchAll(/labelKey:'([^']+)'/g)) {
      used.add(m[1]);
      if (!keys.has(m[1])) f.push(`REG-COPY-006 ${file} uses missing ui-copy key ${m[1]}`);
    }
    // Hardcoded JSX text between tags.
    for (const m of src.matchAll(/>([^<>{}\n]*[A-Za-z][^<>{}\n]*)</g)) {
      const text = m[1].trim();
      if (/^[A-Za-z][A-Za-z .,'’?&!:-]*$/.test(text))
        f.push(`REG-COPY-007 hardcoded JSX label in ${file}: "${text}" (move to ui-copy.csv)`);
    }
    // Hardcoded label-like string literals: capitalized or multi-word.
    for (const m of src.matchAll(/'([^'\n]*)'|"([^"\n]*)"|`([^`\n]*)`/g)) {
      const lit = m[1] ?? m[2] ?? m[3];
      if (!lit || ALLOW.has(lit)) continue;
      if (/^((mock|storybook)\.|ms-|btn|SCR-|DP-|SKU-|assets\/|\/|#|f-|addr-|mock-site|data-|\d+px )/.test(lit)) continue;
      if (/^[a-z0-9][a-z0-9\-_./#?=&%@:;+*()[\]]*$/.test(lit)) continue; // code/data token
      if (/^[a-z0-9][a-z0-9\-_ ]*(\$\{[^}]*\}[a-z0-9\-_ ]*)*$/.test(lit) && lit.includes('-')) continue; // class names
      if (lit.split(' ').every((t) => /^[a-z0-9][a-z0-9\-_\/:.\[\]%]*$/.test(t)) && lit.includes('-')) continue; // tailwind utility classes
      if (lit.startsWith('[')) continue; // DOM selector in play() tests
      if (/^--[a-z-]+( [a-z-]+)?$/.test(lit)) continue; // class-name suffix
      if (/^[A-Z][A-Za-z]*( [A-Za-z]+)+/.test(lit) || /^[A-Z][a-z]+$/.test(lit) || /[a-z] [a-z]/.test(lit))
        f.push(`REG-COPY-008 hardcoded label literal in ${file}: "${lit}" (move to ui-copy.csv)`);
    }
  }
  for (const k of keys) if (!used.has(k)) f.push(`REG-COPY-009 unused ui-copy key ${k} (junk it or use it)`);
  return f;
}
const read = (p) => readFileSync(join(root, p), 'utf8');
const files = () => ({
  csvText: read('fixtures/registers/ui-copy.csv'),
  askText: existsSync(join(root, 'fixtures/registers/ui-copy-duplicates-ask.md')) ? read('fixtures/registers/ui-copy-duplicates-ask.md') : '',
  generatedText: existsSync(join(root, 'src/generated/ui-copy.json')) ? read('src/generated/ui-copy.json') : '',
  sources: Object.fromEntries([
    'src/mock-site.jsx', 'src/mock-site-config.js', 'src/admin.jsx',
    'fixtures/registers/objects-schema.json', 'fixtures/registers/reports.json',
    'fixtures/registers/reports.csv', 'fixtures/registers/dashboards.json',
    'fixtures/registers/paths.json', 'fixtures/registers/page-layouts.json',
    'fixtures/registers/navigation.json',
    // CSV registers' keys are data references, not label literals; scan them as quoted key values.
    { name: 'fixtures/registers/actions.csv', text: JSON.stringify(parseCsv(read('fixtures/registers/actions.csv'))) },
    // Recursive components + all of src/lib (Grok PR28 M1/M2).
    ...['src/components', 'src/lib'].flatMap((dir) => readdirSync(join(root, dir), { recursive: true })
      .map((x) => `${dir}/${String(x).replaceAll('\\', '/')}`)
      .filter((x) => x.endsWith('.jsx') || x.endsWith('.js'))),
    'src/stories/Phase1Interactions.stories.jsx', 'src/stories/QuantitySelector.stories.jsx',
    'src/stories/StorefrontComponents.stories.jsx', 'src/stories/StorefrontJourney.stories.jsx',
    ...['pages', 'screens'].flatMap((d) => readdirSync(join(root, 'src/stories', d))
      .filter((x) => x.endsWith('.stories.jsx')).map((x) => `src/stories/${d}/${x}`)),
  ].map((f) => typeof f === 'string' ? [f, read(f)] : [f.name, f.text])),
});
const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
const findings = isMain ? checkUiCopy(files()) : [];
if (isMain && process.argv.includes('--seeded')) {
  const base = files();
  const seeded = checkUiCopy({
    csvText: 'key,text,screenIds,componentIds,notes\nmock.common.cart,Cart,,,seeded\nmock.common.cart,Cart again,SCR-001,Cart,seeded\nbadkey,,SCR-001,Cart,\nmock.unused.key,Never used,SCR-001,Cart,seeded\nmock.common.dup,Same text,SCR-001,Cart,seeded\nmock.common.dup2,same TEXT,BAD,bad-comp,seeded\n',
    generatedText: '{"copy":{}}',
    sources: { 'src/mock-site.jsx': "copy('mock.missing.key') <h2>Order Summary</h2> const x = 'Have a coupon code?';",
      'src/mock-site-config.js': "labelKey:'mock.also.missing'" },
  });
  const codes = [...Array.from({ length: 9 }, (_, i) => `REG-COPY-00${i + 1}`), 'REG-COPY-010', 'REG-COPY-011', 'REG-COPY-012', 'REG-COPY-013'];
  const headerSeeded = checkUiCopy({ csvText: 'key,text\n', generatedText: '{"copy":{}}', sources: {} });
  const ok = codes.filter((c) => c !== 'REG-COPY-001').every((c) => seeded.some((x) => x.startsWith(c))) && headerSeeded.some((x) => x.startsWith('REG-COPY-001'));
  console.log(ok ? `PASS seeded REG-COPY findings=${seeded.length}` : `FAIL seeded ${seeded.join('; ')}`);
  process.exit(ok && !findings.length ? 0 : 1);
}
if (isMain) {
  console.log(findings.length ? `FAIL\n${findings.join('\n')}` : 'PASS REG-COPY findings=0');
  process.exit(findings.length ? 1 : 0);
}
