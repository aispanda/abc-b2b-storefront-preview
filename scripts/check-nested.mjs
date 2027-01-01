// VQA-NEST checker: one bordered grouping level only.
// Inner grouping inside a card/panel must be flat (spacing, heading,
// divider, soft notice fill). Controls, badges, thumbs, tables, notices
// and dashed GAP diagnostics are documented exemptions, not cards.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const root = new URL('..', import.meta.url).pathname;
export function checkNested({ css }) {
  const all = Object.values(css).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  const findings = [];
  const rule = (sel) => {
    const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return all.match(new RegExp(esc + '\\s*\\{([^}]*)\\}'))?.[1] || '';
  };
  const flat = (body) => /border:\s*0/.test(body) && /padding:\s*0/.test(body)
    && /background:\s*transparent/.test(body);
  if (!flat(rule('.screen-component .screen-component')))
    findings.push('VQA-NEST-001 nested .screen-component is not flat (card in card)');
  if (!flat(rule('.screen-component:has(.slice-product, .slice-filters)')))
    findings.push('VQA-NEST-002 ancestor of product/filter cards is not flat');
  if (!/\.component-preview:has\(/.test(all) || !flat(all.match(/\.component-preview:has\([^)]*\)\s*\{([^}]*)\}/)?.[1] || ''))
    findings.push('VQA-NEST-003 component-preview framing not flat around inner surface');
  if (!/\.ms-panel \.ms-panel/.test(all) || !/\.ms-card \.ms-card/.test(all))
    findings.push('VQA-NEST-004 mock nested panel/card flattening rule missing');
  if (!/border:\s*0/.test(rule('.screen-component .screen-action-example,\n.component-preview .screen-action-example'))
      && !/\.screen-component \.screen-action-example[^{]*\{[^}]*border:\s*0/.test(all))
    findings.push('VQA-NEST-005 nested action example keeps second border');
  // One separation: no card selector may combine border + shadow.
  for (const m of all.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].trim(), body = m[2];
    if (/(component-preview|screen-component|quantity-card|slice-product|slice-filters|ms-card|ms-panel|ms-hero)/.test(sel)
        && /border:\s*1px/.test(body) && /box-shadow:\s*(?!none)/.test(body))
      findings.push(`VQA-NEST-006 border+shadow double separation: ${sel.slice(0, 60)}`);
  }
  if (/#066afe/i.test(all)) findings.push('VQA-NEST-007 brand blue drift #066AFE, owner lock #0176d3');
  return findings;
}
const css = Object.fromEntries(readdirSync(join(root, 'src/styles'))
  .filter((f) => f.endsWith('.css'))
  .map((f) => [f, readFileSync(join(root, 'src/styles', f), 'utf8')]));
const findings = checkNested({ css });
if (process.argv.includes('--seeded')) {
  const seeded = checkNested({ css: { x: '.screen-component{border:1px solid #c9c9c9;box-shadow:0 2px 8px #000}.screen-component .screen-component{border:1px solid #c9c9c9;padding:16px;background:#fff} a{color:#066AFE}' } });
  const ok = ['VQA-NEST-001','VQA-NEST-002','VQA-NEST-003','VQA-NEST-004','VQA-NEST-005','VQA-NEST-006','VQA-NEST-007']
    .every((c) => seeded.some((f) => f.startsWith(c)));
  console.log(ok ? `PASS seeded VQA-NEST findings=${seeded.length}` : `FAIL seeded ${seeded.join('; ')}`);
  process.exit(ok && !findings.length ? 0 : 1);
}
console.log(findings.length ? `FAIL\n${findings.join('\n')}` : 'PASS VQA-NEST findings=0');
process.exit(findings.length ? 1 : 0);
