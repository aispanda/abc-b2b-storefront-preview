// VQA-BUY checker: elegant simple quantity + Add on PLP/PDP, Remove cart only.
// One segmented stepper [-][editable qty][+] beside Add, same 40px height,
// single border, no pill/shadow/nested card. Trash/Remove must not appear
// on PLP/PDP surfaces — cart line only.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const root = new URL('..', import.meta.url).pathname;
export function checkBuyRow({ mockJsx, mockCss, screensJsx, componentsCss, quantityJsx, previewCss }) {
  const findings = [];
  if (!/function QtyStepper/.test(mockJsx) || (mockJsx.match(/<QtyStepper/g) || []).length < 3)
    findings.push('VQA-BUY-001 mock PLP/PDP/cart do not share one QtyStepper');
  if (!/ms-buy-row/.test(mockJsx) || !/\.ms-buy-row\{[^}]*display:flex[^}]*gap:8px[^}]*flex-wrap:nowrap/.test(mockCss))
    findings.push('VQA-BUY-002 PLP/PDP buy row is not one nowrap flex row gap 8');
  if (!/\.ms-stepper\.ms-stepper--buy\{height:40px/.test(mockCss) || !/\.btn\{[^}]*min-height:40px/.test(mockCss))
    findings.push('VQA-BUY-003 stepper and Add heights differ (both must be 40px)');
  if (/box-shadow|border-radius:999px/.test((mockCss.match(/\.ms-buy-row[^{]*\{[^}]*\}/g) || []).join('')))
    findings.push('VQA-BUY-004 buy row uses pill/shadow decoration');
  // Remove/trash: exactly the cart line in mock; never in Card/ProductPage.
  const cardAndPdp = mockJsx.slice(0, mockJsx.indexOf('function App')) +
    mockJsx.slice(mockJsx.indexOf('function ProductPage'), mockJsx.indexOf('function Checkout'));
  if (/ms-remove|name="trash"|>Remove</.test(cardAndPdp))
    findings.push('VQA-BUY-005 Remove/trash appears on PLP or PDP (cart only)');
  if ((mockJsx.match(/className="ms-remove"/g) || []).length !== 1)
    findings.push('VQA-BUY-006 mock must have exactly one Remove (cart line)');
  if (!/slice-stepper/.test(screensJsx) || !/\.slice-stepper\{[^}]*height:40px[^}]*border:1px solid/.test(componentsCss))
    findings.push('VQA-BUY-007 Storybook PLP card lacks segmented 40px stepper');
  if (/name="trash"/.test(screensJsx.slice(screensJsx.indexOf('function SliceProductCard'), screensJsx.indexOf('function SlicePanel'))))
    findings.push('VQA-BUY-008 Storybook PLP card shows trash/Remove');
  if (!/quantity-stepper/.test(quantityJsx) || !/(Decrease quantity|storybook\.quantity\.decrease)/.test(quantityJsx) || !/(Increase quantity|storybook\.quantity\.increase)/.test(quantityJsx)
      || !/\.quantity-stepper \{[^}]*height: 40px/.test(previewCss))
    findings.push('VQA-BUY-009 Storybook QuantitySelector is not a segmented stepper');
  if (!/type="number"/.test(mockJsx) || !/value=\{(qty|draft)\}/.test(mockJsx))
    findings.push('VQA-BUY-010 quantity is not directly editable');
  if (/#066afe/i.test(mockCss + componentsCss + previewCss))
    findings.push('VQA-BUY-011 brand blue drift #066AFE, owner lock #0176d3');
  return findings;
}
const read = (p) => readFileSync(join(root, p), 'utf8');
const files = () => ({
  mockJsx: read('src/mock-site.jsx') + read('src/components/QtyStepper.jsx') + read('src/components/StockBadge.jsx'), mockCss: read('src/styles/mock-site.css'),
  screensJsx: read('src/components/StorefrontScreens.jsx'),
  componentsCss: read('src/styles/components.css'),
  quantityJsx: read('src/components/QuantitySelector.jsx'),
  previewCss: read('src/styles/preview.css'),
});
const findings = checkBuyRow(files());
if (process.argv.includes('--seeded')) {
  const seeded = checkBuyRow({
    mockJsx: 'function Card(){return <button className="ms-remove"><Icon name="trash" />Remove</button>} function App(){return <button className="ms-remove"/>} function ProductPage(){} function Checkout(){}',
    mockCss: '.ms-buy-row{display:flex;gap:8px;flex-wrap:wrap;box-shadow:0 2px 8px #000;border-radius:999px} a{color:#066AFE}',
    screensJsx: 'function SliceProductCard(){return <Icon name="trash" />} function SlicePanel(){}',
    componentsCss: '', quantityJsx: '', previewCss: '',
  });
  const codes = Array.from({ length: 11 }, (_, i) => `VQA-BUY-${String(i + 1).padStart(3, '0')}`);
  const ok = codes.every((c) => seeded.some((f) => f.startsWith(c)));
  console.log(ok ? `PASS seeded VQA-BUY findings=${seeded.length}` : `FAIL seeded ${seeded.join('; ')}`);
  process.exit(ok && !findings.length ? 0 : 1);
}
console.log(findings.length ? `FAIL\n${findings.join('\n')}` : 'PASS VQA-BUY findings=0');
process.exit(findings.length ? 1 : 0);
