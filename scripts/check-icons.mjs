// VQA-ICO checker: icons.csv register <-> Icon usage in src.
// Rules: every registered icon used; every used icon registered;
// inline <svg> only in Icon.jsx / ProductImage placeholder; no emoji icons.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
export function checkIcons({ csv, sources }) {
  const findings = [];
  const rows = csv.trim().split('\n').slice(1).map((l) => l.split(','));
  const registered = new Map(rows.map((r) => [r[1], r]));
  if (registered.size !== rows.length) findings.push('VQA-ICO-001 duplicate icon name in register');
  for (const r of rows) {
    if (!/^ICO-\d{3}$/.test(r[0]) || !r[2]?.startsWith('utility:') || !r[3] || !r[5]) {
      findings.push(`VQA-ICO-002 incomplete register row ${r[0] || r[1]}`);
    }
  }
  const used = new Set();
  for (const [file, text] of Object.entries(sources)) {
    for (const m of text.matchAll(/<Icon name="([a-z]+)"/g)) used.add(m[1]);
    for (const m of text.matchAll(/data-icon="([a-z]+)"/g)) used.add(m[1]);
    if (/<svg/.test(text) && !/(Icon|ProductImage)\.jsx$/.test(file)) {
      findings.push(`VQA-ICO-003 inline svg outside Icon/ProductImage: ${file}`);
    }
    if (/[\u{1F300}-\u{1FAFF}★☆]/u.test(text)) findings.push(`VQA-ICO-004 emoji/glyph icon in ${file}`);
  }
  // box is used by ProductImage placeholder svg (data-icon), star etc via Icon.
  for (const name of used) if (!registered.has(name)) findings.push(`VQA-ICO-005 unregistered icon used: ${name}`);
  for (const name of registered.keys()) if (!used.has(name)) findings.push(`VQA-ICO-006 registered icon never used: ${name}`);
  return findings;
}

const csv = readFileSync(join(root, 'fixtures/icons.csv'), 'utf8');
const sources = Object.fromEntries(walk(join(root, 'src'))
  .filter((p) => /\.(jsx|js)$/.test(p))
  .map((p) => [p.replace(root, ''), readFileSync(p, 'utf8')]));
const findings = checkIcons({ csv, sources });
if (process.argv.includes('--seeded')) {
  const seeded = checkIcons({
    csv: csv + 'ICO-099,ghost,utility:ghost,nowhere,16,decorative\n',
    sources: { ...sources, 'src/mock-site.jsx': sources['src/mock-site.jsx'] + '\n<Icon name="rocket" /> ★\n<svg></svg>' },
  });
  const ok = seeded.some((f) => f.startsWith('VQA-ICO-006'))
    && seeded.some((f) => f.startsWith('VQA-ICO-005'))
    && seeded.some((f) => f.startsWith('VQA-ICO-004'))
    && seeded.some((f) => f.startsWith('VQA-ICO-003'));
  console.log(ok ? `PASS seeded VQA-ICO findings=${seeded.length}` : `FAIL seeded ${seeded}`);
  process.exit(ok && !findings.length ? 0 : 1);
}
console.log(findings.length ? `FAIL\n${findings.join('\n')}` : `PASS VQA-ICO icons=${csv.trim().split('\n').length - 1} findings=0`);
process.exit(findings.length ? 1 : 0);
