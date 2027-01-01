// REG-COPY checker: every mock label lives in
// fixtures/registers/ui-copy.csv (key,text,notes), generated to
// src/generated/ui-copy.json. No hardcoded label text in the mock
// (src/mock-site.jsx + src/mock-site-config.js): JSX text and
// capitalized / multi-word string literals fail unless allowlisted
// as data/code (routes, ids, class names, fixture values).
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parseCsv } from './lib/seo-register.mjs';
const root = new URL('..', import.meta.url).pathname;
// Data/code literals that are not labels: mock order/coupon codes,
// fixture user name, address-type option values, currency.
const ALLOW = new Set(['WELCOME10', 'ORD-10501', 'ORD-2026-10501', 'Jordan Ellis',
  'Shipping', 'Billing', 'USD', 'US']);
export function checkUiCopy({ csvText, generatedText, sources }) {
  const f = [];
  const header = csvText.split('\n')[0].trim();
  if (header !== 'key,text,notes') f.push(`REG-COPY-001 ui-copy.csv header is "${header}", want key,text,notes`);
  const rows = parseCsv(csvText);
  const keys = new Set();
  for (const r of rows) {
    if (!r.key || !r.text || !r.notes) f.push(`REG-COPY-002 blank key/text/notes row ${JSON.stringify(r)}`);
    if (keys.has(r.key)) f.push(`REG-COPY-003 duplicate ui-copy key ${r.key}`);
    keys.add(r.key);
    if (!/^mock\.[a-zA-Z0-9]+(\.[a-zA-Z0-9]+)+$/.test(r.key || '')) f.push(`REG-COPY-004 key not mock.* dotted: ${r.key}`);
  }
  let generated = null;
  try { generated = JSON.parse(generatedText); } catch { f.push('REG-COPY-005 generated ui-copy.json is not valid JSON'); }
  if (generated) {
    const want = Object.fromEntries(rows.map((r) => [r.key, r.text]));
    if (JSON.stringify(generated.copy) !== JSON.stringify(want))
      f.push('REG-COPY-005 generated ui-copy.json drifted from ui-copy.csv (run node scripts/generate-ui-copy.mjs)');
  }
  const used = new Set();
  for (const [file, raw] of Object.entries(sources)) {
    const src = raw.replace(/\/\/[^\n]*/g, ''); // strip line comments
    for (const m of src.matchAll(/copy\('([^']+)'/g)) {
      used.add(m[1]);
      if (!keys.has(m[1])) f.push(`REG-COPY-006 ${file} uses missing ui-copy key ${m[1]}`);
    }
    for (const m of src.matchAll(/'(mock\.[^']+)'/g)) used.add(m[1]);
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
      if (/^(mock\.|ms-|btn|SCR-|DP-|SKU-|assets\/|\/|#|f-|addr-|mock-site|data-|\d+px )/.test(lit)) continue;
      if (/^[a-z0-9][a-z0-9\-_./#?=&%@:;+*()[\]]*$/.test(lit)) continue; // code/data token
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
  generatedText: existsSync(join(root, 'src/generated/ui-copy.json')) ? read('src/generated/ui-copy.json') : '',
  sources: { 'src/mock-site.jsx': read('src/mock-site.jsx'),
    'src/mock-site-config.js': read('src/mock-site-config.js') },
});
const findings = checkUiCopy(files());
if (process.argv.includes('--seeded')) {
  const base = files();
  const seeded = checkUiCopy({
    csvText: 'key,text\nmock.common.cart,Cart\nmock.common.cart,Cart again\nbadkey,,\nmock.unused.key,Never used,seeded\n',
    generatedText: '{"copy":{}}',
    sources: { 'src/mock-site.jsx': "copy('mock.missing.key') <h2>Order Summary</h2> const x = 'Have a coupon code?';",
      'src/mock-site-config.js': "labelKey:'mock.also.missing'" },
  });
  const codes = Array.from({ length: 9 }, (_, i) => `REG-COPY-00${i + 1}`);
  const ok = codes.every((c) => seeded.some((x) => x.startsWith(c)));
  console.log(ok ? `PASS seeded REG-COPY findings=${seeded.length}` : `FAIL seeded ${seeded.join('; ')}`);
  process.exit(ok && !findings.length ? 0 : 1);
}
console.log(findings.length ? `FAIL\n${findings.join('\n')}` : 'PASS REG-COPY findings=0');
process.exit(findings.length ? 1 : 0);
