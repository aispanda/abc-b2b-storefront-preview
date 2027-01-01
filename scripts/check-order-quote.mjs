// REG-ORDER checker: honest order identity + quote behavior in the
// clickable journey (src/components/StorefrontJourney.jsx).
//  REG-ORDER-001 Request quote must not route to checkout
//  REG-ORDER-002 unknown order detail must not fall back to a fixture
//  REG-ORDER-003 confirmation must not present a fixture order as the user's
//  REG-ORDER-004 placed-order identity spans all fixtures + current orders
//  REG-ORDER-005 quote panel exists with register labels, no fake order
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const root = new URL('..', import.meta.url).pathname;

export function checkOrderQuote({ journeyJsx }) {
  const f = [];
  if (/go\('\/checkout'\)[^<]*\{copy\('mock\.common\.requestQuote'\)\}/.test(journeyJsx)
    || /requestQuote[^<]*go\('\/checkout'\)/.test(journeyJsx))
    f.push('REG-ORDER-001 Request quote routes to /checkout (dishonest; use QuotePanel)');
  if (!/function QuotePanel/.test(journeyJsx) || !/onQuote/.test(journeyJsx))
    f.push('REG-ORDER-001 quote flow missing (QuotePanel/onQuote)');
  if (/\|\|\s*orderDetailBff\.fixtures\[0\]/.test(journeyJsx)
    || !/findOrderDetail\(route\.param, orderDetailBff\.fixtures, orders\)/.test(journeyJsx)
    || !/mock\.order\.notFoundTitle/.test(journeyJsx))
    f.push('REG-ORDER-002 unknown order detail falls back to a fixture instead of honest not-found');
  if (/lastOrder\s*\|\|/.test(journeyJsx) || !/mock\.confirmation\.noRecentTitle/.test(journeyJsx))
    f.push('REG-ORDER-003 confirmation without a placed order presents a fixture order as the user\'s');
  if (!/nextOrderIdentity\(\[\s*ordersBff\.fixtures/.test(journeyJsx)
    || !/orderDetailBff\.fixtures, checkoutBff\.fixtures, existingOrders/.test(journeyJsx))
    f.push('REG-ORDER-004 placed-order identity does not span summaries+detail+checkout fixtures and current orders');
  if (!/mock\.quote\.sentBody/.test(journeyJsx) || !/mock\.quote\.itemLine/.test(journeyJsx))
    f.push('REG-ORDER-005 quote confirmation/context labels missing from ui-copy register usage');
  return f;
}

const read = (p) => readFileSync(join(root, p), 'utf8');
const files = () => ({ journeyJsx: read('src/components/StorefrontJourney.jsx') });
const findings = checkOrderQuote(files());
if (process.argv.includes('--seeded')) {
  const seeded = checkOrderQuote({
    journeyJsx: `function App(){ const o = lastOrder || checkoutBff.fixtures[0];
      const d = orderDetailBff.fixtures.find((x) => x.orderSummaryId === route.param) || orderDetailBff.fixtures[0];
      return <button onClick={() => go('/checkout')}>{copy('mock.common.requestQuote')}</button>; }`,
  });
  const codes = ['REG-ORDER-001', 'REG-ORDER-002', 'REG-ORDER-003', 'REG-ORDER-004', 'REG-ORDER-005'];
  const ok = codes.every((c) => seeded.some((x) => x.startsWith(c)));
  console.log(ok ? `PASS seeded REG-ORDER findings=${seeded.length}` : `FAIL seeded ${seeded.join('; ')}`);
  process.exit(ok && !findings.length ? 0 : 1);
}
console.log(findings.length ? `FAIL\n${findings.join('\n')}` : 'PASS REG-ORDER findings=0');
process.exit(findings.length ? 1 : 0);
