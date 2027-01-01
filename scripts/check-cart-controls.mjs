// VQA-CART checker: Salesforce cart-line controls stay compact inline.
// One segmented stepper [-][qty][+] (single border, 32px tall, nowrap);
// Remove is trash icon only — the word lives in aria-label/title, never
// visible text, never a full-width labelled outline button.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const root = new URL('..', import.meta.url).pathname;
export function checkCartControls({ mockJsx, mockCss, screensJsx, componentsCss }) {
  const findings = [];
  if (!/(className=\{`ms-stepper|className = 'ms-stepper')/.test(mockJsx) || !/<QtyStepper[^>]*setQty=/.test(mockJsx))
    findings.push('VQA-CART-001 mock cart quantity is not one segmented .ms-stepper');
  if (!/\.ms-qty\{[^}]*flex-wrap:nowrap/.test(mockCss))
    findings.push('VQA-CART-002 .ms-qty may wrap (stepper must stay inline)');
  if (!/\.ms-stepper\{[^}]*height:32px[^}]*border:1px solid/.test(mockCss))
    findings.push('VQA-CART-003 .ms-stepper is not a single-border 32px control');
  if (/btn2 ms-remove|ms-remove[^>]*>\s*<Icon[^>]*\/>\s*Remove/.test(mockJsx))
    findings.push('VQA-CART-004 mock Remove shows visible word / labelled button');
  if (!/className="ms-remove"[^>]*aria-label=\{copy\('mock\.common\.removeFromCart'/.test(mockJsx))
    findings.push('VQA-CART-005 mock Remove aria-label must carry "Remove ..."');
  if (!/\.ms-remove\{[^}]*width:40px[^}]*height:40px[^}]*border:0[^}]*background:transparent/.test(mockCss))
    findings.push('VQA-CART-006 mock Remove is not a 40px borderless icon button (owner: bigger, top-right)');
  if (!/screen-action--icon-only/.test(screensJsx) || !/aria-label=\{component\.id === 'CMP-119' \? (copy\('mock\.common\.remove'\)|'Remove')/.test(screensJsx))
    findings.push('VQA-CART-007 Storybook CMP-119 is not icon-only with aria-label Remove');
  if (!/\.screen-action--icon-only\{[^}]*width:32px[^}]*min-height:32px[^}]*border:0/.test(componentsCss))
    findings.push('VQA-CART-008 Storybook icon-only Remove is not compact 32px borderless');
  if (/#066afe/i.test(mockCss + componentsCss))
    findings.push('VQA-CART-009 brand blue drift #066AFE, owner lock #0176d3');
  return findings;
}
const read = (p) => readFileSync(join(root, p), 'utf8');
const findings = checkCartControls({
  mockJsx: read('src/components/StorefrontJourney.jsx') + read('src/mock-site.jsx') + read('src/components/QtyStepper.jsx') + read('src/components/StockBadge.jsx'), mockCss: read('src/styles/mock-site.css'),
  screensJsx: read('src/components/StorefrontScreens.jsx'),
  componentsCss: read('src/styles/components.css'),
});
if (process.argv.includes('--seeded')) {
  const seeded = checkCartControls({
    mockJsx: '<button className="btn2 ms-remove"><Icon name="trash" />Remove</button>',
    mockCss: '.ms-qty{flex-wrap:wrap} a{color:#066AFE}',
    screensJsx: '', componentsCss: '',
  });
  const codes = Array.from({ length: 9 }, (_, i) => `VQA-CART-00${i + 1}`);
  const ok = codes.every((c) => seeded.some((f) => f.startsWith(c)));
  console.log(ok ? `PASS seeded VQA-CART findings=${seeded.length}` : `FAIL seeded ${seeded.join('; ')}`);
  process.exit(ok && !findings.length ? 0 : 1);
}
console.log(findings.length ? `FAIL\n${findings.join('\n')}` : 'PASS VQA-CART findings=0');
process.exit(findings.length ? 1 : 0);
