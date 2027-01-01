import React from 'react';
import { formatMoney } from '../lib/format.js';

// ONE order-summary rows component (Gemini final-check P1: the same
// subtotal/discount/shipping/tax/total markup was repeated in cart,
// checkout review, order detail, and the SCR-001 CMP-120 slice panel).
// rows: [{ label, value, grand?, negative?, strong? }]
//   value: number -> formatMoney; string -> rendered as-is (e.g. Free).
//   Discounts: pass a positive value with negative:true, OR a negative
//   value (formatMoney signs it −$3.70). Both together never double-sign.
// variant 'journey' = ms-tot divs; 'slice' = dl/dt/dd slice panel.
// One JSX tree; only element/class mapping is prop-driven.
export function OrderSummary({ rows, variant = 'journey', testId }) {
  const slice = variant === 'slice';
  const Row = slice ? 'div' : 'div';
  const Label = slice ? 'dt' : 'span';
  const Value = slice ? 'dd' : 'span';
  const Wrap = slice ? 'dl' : React.Fragment;
  const wrapProps = slice
    ? { className: 'slice-panel', 'data-testid': testId || 'slice-cart-summary' }
    : {};
  return (
    <Wrap {...wrapProps}>
      {rows.map((r, i) => (
        <Row key={`${r.label}-${i}`} className={slice ? undefined : `ms-tot${r.grand ? ' grand' : ''}`}>
          <Label>{r.label}</Label>
          <Value>{r.negative
            && !(typeof r.value === 'number' && r.value < 0)
            && !(typeof r.value === 'string' && /^[−-]/.test(r.value)) ? '−' : ''}{r.strong || r.grand
            ? <strong>{typeof r.value === 'number' ? formatMoney(r.value) : r.value}</strong>
            : (typeof r.value === 'number' ? formatMoney(r.value) : r.value)}</Value>
        </Row>
      ))}
    </Wrap>
  );
}
export default OrderSummary;
