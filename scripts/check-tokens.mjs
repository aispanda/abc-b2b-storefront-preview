#!/usr/bin/env node
// REG-TOK: ONE token file, ONE register. Same value != duplicate when the
// role differs (emphasis/state variants: muted vs disabled, card border vs
// disabled line, page bg vs panel). True duplicates = same role twice, or a
// literal repeated instead of an alias var(--...) to the single definition.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const seeded = process.argv.includes('--seeded');

function parseCsv(text) {
  const rows = []; let row = []; let field = ''; let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quoted) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i += 1; } else quoted = false; }
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

function check({ csvText, cssText, specFileExists, importTexts, usageText }) {
  const f = [];
  // REG-TOK-001 single token file
  if (specFileExists) f.push('REG-TOK-001 second token file src/styles/spec-tokens.css exists (merge into tokens.csv)');
  for (const [file, text] of Object.entries(importTexts)) {
    if (text.includes('spec-tokens')) f.push(`REG-TOK-001 ${file} imports spec-tokens.css`);
  }
  const rows = parseCsv(csvText);
  const header = rows[0].join(',');
  if (header !== 'name,value,role,source,notes') f.push(`REG-TOK-002 tokens.csv header ${header}`);
  const tokens = rows.slice(1).map((r) => ({ name: r[0], value: r[1], role: r[2], source: r[3], notes: r[4] }));
  const seen = new Set(); const roles = new Map(); const literals = new Map();
  for (const t of tokens) {
    if (!t.name?.startsWith('--') || !t.value || !t.role || !t.source || !t.notes) {
      f.push(`REG-TOK-002 blank/invalid row ${JSON.stringify(t)}`); continue;
    }
    if (seen.has(t.name)) f.push(`REG-TOK-003 duplicate token name ${t.name}`);
    seen.add(t.name);
    // REG-TOK-004 same role twice = true duplicate (semantic variants have distinct roles)
    const roleKey = t.role.toLowerCase();
    if (roles.has(roleKey)) f.push(`REG-TOK-004 duplicate role "${t.role}" (${roles.get(roleKey)} and ${t.name})`);
    roles.set(roleKey, t.name);
    // REG-TOK-005 repeated literal hex must be an alias so the value lives once
    if (/^#[0-9a-f]{6}$/i.test(t.value)) {
      const v = t.value.toLowerCase();
      if (literals.has(v)) f.push(`REG-TOK-005 literal ${v} repeated (${literals.get(v)}, ${t.name}); use var(--...) alias`);
      literals.set(v, t.name);
    }
    // REG-TOK-006 register <-> generated CSS drift
    if (!cssText.includes(`${t.name}: ${t.value};`)) f.push(`REG-TOK-006 ${t.name} missing/drifted in tokens.generated.css (run node scripts/generate.mjs)`);
    // REG-TOK-007 unused token = junk, prune it. Tokens explicitly marked
    // as reserved for the Wave 2 shell build stay registered and are counted
    // as deferred, not silently dropped.
    const deferred = /unused pending wave 2 shell/i.test(t.notes || '');
    if (!usageText.includes(`var(${t.name}`) && !tokens.some((o) => o.value === `var(${t.name})`) && !deferred) {
      f.push(`REG-TOK-007 unused token ${t.name} (prune it or record 'unused pending Wave 2 shell' in notes)`);
    }
  }
  // REG-TOK-008 font defined once; owner blue lock
  const fontDefs = (cssText.match(/--font-family-sans\s*:/g) || []).length;
  if (fontDefs !== 1) f.push(`REG-TOK-008 --font-family-sans defined ${fontDefs} times, want 1`);
  if (!cssText.includes('--color-accent: #0176d3;')) f.push('REG-TOK-008 owner blue #0176d3 missing');
  if (/#066afe/i.test(cssText + csvText)) f.push('REG-TOK-008 rejected blue #066AFE present');
  // REG-TOK-009 no token definitions outside the single generated file
  for (const [file, text] of Object.entries(importTexts)) {
    if (/--spec-[\w-]+\s*:/.test(text)) f.push(`REG-TOK-009 token definition outside tokens.generated.css in ${file}`);
  }
  return f;
}

function read(p) { return fs.existsSync(path.join(root, p)) ? fs.readFileSync(path.join(root, p), 'utf8') : ''; }
function walk(dir, exts) {
  const out = [];
  for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) out.push(...walk(rel, exts));
    else if (exts.some((x) => e.name.endsWith(x))) out.push(rel);
  }
  return out;
}

const cssFiles = walk('src/styles', ['.css']).filter((p) => !p.endsWith('tokens.generated.css'));
const importTexts = {};
for (const p of [...cssFiles, 'src/mock-site.jsx', 'src/embed.jsx', '.storybook/preview.js']) importTexts[p] = read(p);
const registerText = ['fixtures/registers/objects-schema.json', 'fixtures/registers/paths.json',
  'fixtures/registers/page-layouts.json', 'fixtures/registers/actions.csv', 'fixtures/registers/field-types.csv']
  .map((p) => read(p)).join('\n');
// Registers reference tokens by name (iconColor, colorToken); treat those bare names as use.
const registerUsage = registerText + '\n' + [...new Set(registerText.match(/--[a-z0-9-]+/g) || [])]
  .map((name) => `var(${name})`).join(' ');
const usageText = [...walk('src', ['.css', '.jsx', '.js']), '.storybook/preview.js']
  .filter((p) => !p.endsWith('tokens.generated.css')).map(read).join('\n') + '\n' + registerUsage;

const real = {
  csvText: read('fixtures/registers/tokens.csv'),
  cssText: read('src/styles/tokens.generated.css'),
  specFileExists: fs.existsSync(path.join(root, 'src/styles/spec-tokens.css')),
  importTexts, usageText,
};

if (!seeded) {
  const findings = check(real);
  if (findings.length) { findings.forEach((x) => console.error(`ERROR ${x}`)); process.exit(1); }
  const deferred = real.csvText.split('\n').slice(1).filter((line) => /unused pending wave 2 shell/i.test(line)).length;
  console.log(`PASS check-tokens tokens=${parseCsv(real.csvText).length - 1} findings=0 deferred_wave2=${deferred}`);
} else {
  // Self-contained fixture: seeded mutations must not depend on the live
  // register contents, and each asserts its exact finding message.
  const base = {
    csvText: 'name,value,role,source,notes\n--seed-text,#111111,seed body,x,y\n--seed-panel,#222222,seed panel,x,y\n',
    cssText: ':root{--font-family-sans: sans; --color-accent: #0176d3; --seed-text: #111111; --seed-panel: #222222;}',
    specFileExists: false,
    importTexts: {},
    usageText: 'var(--seed-text) var(--seed-panel)',
  };
  if (check(base).length) { console.error(`SEEDED BASE NOT CLEAN: ${JSON.stringify(check(base))}`); process.exit(1); }
  const mutations = [
    [{ ...base, specFileExists: true }, 'REG-TOK-001 second token file'],
    [{ ...base, csvText: base.csvText.replace('name,value', 'name,val') }, 'REG-TOK-002 tokens.csv header name,val,role,source,notes'],
    [{ ...base, csvText: `${base.csvText}--seed-text,#333333,other role,x,y\n` }, 'REG-TOK-003 duplicate token name --seed-text'],
    [{ ...base, csvText: `${base.csvText}--seed-text-2,#333333,seed body,x,y\n` }, 'REG-TOK-004 duplicate role "seed body"'],
    [{ ...base, csvText: `${base.csvText}--seed-dup,#111111,another role,x,y\n` }, 'REG-TOK-005 literal #111111 repeated'],
    [{ ...base, cssText: base.cssText.replace('--seed-text: #111111;', '--seed-text: #000000;') }, 'REG-TOK-006 --seed-text missing/drifted'],
    [{ ...base, csvText: `${base.csvText}--seed-unused,#123456,unused role,x,y\n`, cssText: `${base.cssText}\n:root{--seed-unused: #123456;}` }, 'REG-TOK-007 unused token --seed-unused'],
    [{ ...base, cssText: `${base.cssText}\n:root{--font-family-sans: serif;}` }, 'REG-TOK-008 --font-family-sans defined 2 times'],
    [{ ...base, importTexts: { 'src/styles/x.css': ':root{--spec-x: 1px;}' } }, 'REG-TOK-009 token definition outside tokens.generated.css in src/styles/x.css'],
  ];
  let caught = 0;
  mutations.forEach(([m, expected], i) => {
    const f = check(m);
    if (f.some((x) => x.includes(expected))) caught += 1;
    else console.error(`SEEDED MISS REG-TOK-00${i + 1} want "${expected}": ${JSON.stringify(f)}`);
  });
  if (caught !== mutations.length) process.exit(1);
  console.log(`PASS check-tokens --seeded findings=${caught}`);
}
