// VQA-BAY checker: Baymard micro-interaction rules, Phase 1 slice.
// Cart SCR-001/CMP-118,119: 250ms debounce auto-update (no Update button),
// focus auto-select, "-" at minimum -> 0 removes, Undo restores, mobile
// tap targets >=44px gap>=8. PLP SCR-013/CMP-137,138: facet counts,
// multi-select, removable chips + Clear all, uniform cards, mobile
// (<1024px) sticky Filters drawer toggle.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const root = new URL('..', import.meta.url).pathname;
export function checkBaymard({ mockJsx, mockCss, screensJsx, componentsCss, quantityJsx }) {
  const f = [];
  if (!/debounceMs=\{250\}/.test(mockJsx) || !/setTimeout\(/.test(mockJsx) || /, debounceMs\);/.test(mockJsx) === false)
    f.push('VQA-BAY-001 cart typing does not commit after 250ms debounce');
  if (/>Update</.test(mockJsx)) f.push('VQA-BAY-002 separate Update button present');
  if (!/onFocus=\{\(e\) => e\.target\.select\(\)\}/.test(mockJsx)
      || !/<QtyStepper/.test(quantityJsx))
    f.push('VQA-BAY-003 quantity input does not auto-select on focus');
  if (!/allowZero/.test(mockJsx) || !/cur <= rule\.min\) return commit\(0\)/.test(mockJsx)
      || !/Number\(q\) <= 0 \? removeLine/.test(mockJsx))
    f.push('VQA-BAY-004 "-" at minimum does not decrement to 0 and remove');
  if (!/ms-undo/.test(mockJsx) || !/mock\.common\.undo/.test(mockJsx) || !/undoRemove/.test(mockJsx))
    f.push('VQA-BAY-005 removal has no inline Undo restoring the line');
  if (!mockCss.includes('@media(max-width:560px)') || !mockCss.includes('.ms-qty .ms-stepper{height:46px}')
      || !mockCss.includes('.ms-qty .ms-stepper button{width:44px;height:44px}')
      || !mockCss.includes('.ms-line-side .ms-remove{width:44px;height:44px}')
      || !/\.ms-qty\{[^}]*gap:8px/.test(mockCss))
    f.push('VQA-BAY-006 mobile quantity tap targets <44px or spacing <8px');
  if (!/countBy/.test(mockJsx) || !/selected\[key\]\.includes\(value\)/.test(mockJsx)
      || !/slice-filter-count/.test(mockJsx) || !/ms-check/.test(mockJsx))
    f.push('VQA-BAY-007 facet counts / multi-select missing');
  if (!/ms-chips/.test(mockJsx) || !/mock\.common\.removeFilter/.test(mockJsx) || !/mock\.common\.clearAll/.test(mockJsx)
      || !/slice-filter-chip/.test(mockJsx))
    f.push('VQA-BAY-008 applied filters are not removable chips + Clear all');
  // Uniform card attributes: every mock card renders badge/sku/title/
  // brand-rating/price-uom/foot from the one Card component.
  const card = mockJsx.slice(mockJsx.indexOf('function Card'), mockJsx.indexOf('function Filters'));
  if (!['ms-sku', 'ms-title', 'ms-price', 'ms-foot'].every((c) => card.includes(c)) || !/<StockBadge/.test(card))
    f.push('VQA-BAY-009 product card attributes are not uniform (single Card anatomy)');
  if (!/ms-filters-toggle/.test(mockJsx) || !/aria-expanded=\{open\}/.test(mockJsx)
      || !mockCss.includes('@media(max-width:1023px)') || !mockCss.includes('.ms-filters{display:none')
      || !mockCss.includes('.ms-filters--open{display:block}')
      || !/\.ms-filters-toggle\{display:inline-flex;position:sticky/.test(mockCss))
    f.push('VQA-BAY-010 mobile (<1024px) filters are not a sticky drawer toggle');
  if (/#066afe/i.test(mockCss + componentsCss))
    f.push('VQA-BAY-011 brand blue drift #066AFE, owner lock #0176d3');
  if (!/const \[billingSame, setBillingSame\] = useState\(true\)/.test(mockJsx)
      || !/checked=\{billingSame\}/.test(mockJsx)
      || !/mock\.checkout\.billingSame/.test(mockJsx))
    f.push('VQA-BAY-012 billing-same-as-shipping not default checked at checkout');
  if (!/blurCheck/.test(mockJsx) || !/onBlur=\{blurCheck/.test(mockJsx)
      || !/scrollIntoView/.test(mockJsx) || !/mock\.checkout\.poOptional/.test(mockJsx))
    f.push('VQA-BAY-013 checkout lacks blur validation / focus-first-error / optional marking');
  if (!/mock\.checkout\.guestNote/.test(mockJsx))
    f.push('VQA-BAY-014 guest checkout (DEC-007) not prominent at checkout');
  if (!/mock\.common\.noResultsHelp/.test(mockJsx) || !/mock\.common\.browseCatalog/.test(mockJsx))
    f.push('VQA-BAY-015 search no-results has no recovery links');
  if (!/onBlur=\{\(\) => \{ if \(debounceMs\) flushPending\(\);/.test(mockJsx)
      || !/resolveTypedQuantity/.test(mockJsx) || !/registerFlush/.test(mockJsx)
      || !/flushCartQuantities\(\); go\('\/checkout'\)/.test(mockJsx))
    f.push('VQA-BAY-016 typed qty not flushed/validated on blur + before checkout');
  return f;
}
const read = (p) => readFileSync(join(root, p), 'utf8');
const files = () => ({
  mockJsx: read('src/components/StorefrontJourney.jsx') + read('src/mock-site.jsx') + read('src/components/QtyStepper.jsx') + read('src/components/StockBadge.jsx'), mockCss: read('src/styles/mock-site.css'),
  screensJsx: read('src/components/StorefrontScreens.jsx'),
  componentsCss: read('src/styles/components.css'),
  quantityJsx: read('src/components/QuantitySelector.jsx'),
});
const findings = checkBaymard(files());
if (process.argv.includes('--seeded')) {
  const seeded = checkBaymard({
    mockJsx: 'function Card(){} function Filters(){} <button>Update</button> a{color:#066AFE}',
    mockCss: '.ms-qty{gap:2px} a{color:#066AFE}', screensJsx: '', componentsCss: '', quantityJsx: '',
  });
  const codes = Array.from({ length: 16 }, (_, i) => `VQA-BAY-${String(i + 1).padStart(3, '0')}`);
  const ok = codes.every((c) => seeded.some((x) => x.startsWith(c)));
  console.log(ok ? `PASS seeded VQA-BAY findings=${seeded.length}` : `FAIL seeded ${seeded.join('; ')}`);
  process.exit(ok && !findings.length ? 0 : 1);
}
console.log(findings.length ? `FAIL\n${findings.join('\n')}` : 'PASS VQA-BAY findings=0');
process.exit(findings.length ? 1 : 0);
