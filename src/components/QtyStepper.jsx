import React, { useEffect, useRef, useState } from 'react';
import { copy } from '../lib/ui-copy.js';
import { resolveTypedQuantity } from '../lib/quantity-commit.js';

// One elegant quantity control everywhere: segmented [-][editable qty][+],
// single border, same height as Add. No pill card, no shadow, no Remove
// here — Remove (trash) exists on the cart line only.
// Baymard cart rules: typing commits after debounce (typing "21" must not
// fire on "2"), focus auto-selects, "-" at minimum goes to 0 (cart only,
// allowZero) which removes the line with Undo.
// Pending typed value flushes on blur / Enter / unmount (navigation) and
// via registerFlush (checkout/quote) so the 250ms window never loses it.
// Invalid typed values revert; off-step/min/max snap visibly to a valid
// quantity (see lib/quantity-commit.js) — never a silent wrong commit.
// Shared by mock + Storybook slice card (was 2 implementations + inline).
export function QtyStepper({ p, qty, setQty, rule, className = 'ms-stepper', size = '', allowZero = false, debounceMs = 0, disabled = false, inputId, inputTestId, inputClassName, buttonClassName, ariaLabel, ariaDescribedBy, ariaInvalid, registerFlush }) {
  const [draft, setDraft] = useState(qty);
  const timer = useRef(null);
  const pending = useRef(null); // raw typed value awaiting debounce/flush
  const latest = useRef(null);
  latest.current = { qty, rule, allowZero, setQty };
  const flushPending = (apply = true) => {
    if (pending.current === null) return null;
    clearTimeout(timer.current);
    const raw = pending.current;
    pending.current = null;
    const cur = latest.current;
    const resolved = resolveTypedQuantity(raw, cur.rule,
      { allowZero: cur.allowZero, current: cur.qty });
    setDraft(resolved.value);
    if (apply) cur.setQty(resolved.value);
    return resolved.value;
  };
  const flushRef = useRef(flushPending);
  flushRef.current = flushPending;
  useEffect(() => { setDraft(qty); pending.current = null; clearTimeout(timer.current); }, [qty]);
  // Navigation/unmount must not drop a pending typed quantity.
  useEffect(() => () => { clearTimeout(timer.current); flushRef.current(); }, []);
  useEffect(() => {
    if (!registerFlush) return undefined;
    registerFlush((apply) => flushRef.current(apply));
    return () => registerFlush(null);
  });
  const commit = (v) => { clearTimeout(timer.current); pending.current = null; setDraft(v); setQty(v); };
  const stepBy = (d) => {
    const resolved = resolveTypedQuantity(draft, rule, { allowZero, current: qty });
    const cur = !Number.isInteger(resolved.value) || resolved.value === 0 ? rule.min : resolved.value;
    if (d < 0 && allowZero && cur <= rule.min) return commit(0);
    commit(Math.min(rule.max, Math.max(rule.min, cur + d * rule.step)));
  };
  const onType = (e) => {
    const raw = e.target.value;
    setDraft(raw);
    if (!debounceMs) return setQty(raw === '' ? '' : Number(raw));
    pending.current = raw;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => flushRef.current(), debounceMs);
  };
  const draftInvalid = debounceMs > 0 && draft !== ''
    && resolveTypedQuantity(draft, rule, { allowZero, current: qty }).value !== Number(draft);
  return (<span className={`${className} ${size}`}>
    <button type="button" className={buttonClassName} aria-label={copy('mock.common.decreaseQuantity', { name: p.name })} disabled={disabled || (!allowZero && draft <= rule.min)} onClick={() => stepBy(-1)}>−</button>
    <input id={inputId} data-testid={inputTestId} className={inputClassName} aria-label={ariaLabel || copy('mock.common.quantityFor', { name: p.name })} aria-describedby={ariaDescribedBy} aria-invalid={ariaInvalid ?? (draftInvalid || undefined)} disabled={disabled} type="number" inputMode="numeric"
      min={allowZero ? 0 : rule.min} max={rule.max} step={rule.step} value={draft}
      onFocus={(e) => e.target.select()} onChange={onType}
      onKeyDown={(e) => { if (debounceMs && e.key === 'Enter') { e.preventDefault(); flushPending(); } }}
      onBlur={() => { if (debounceMs) flushPending(); else if (draft === '') setDraft(qty); }} />
    <button type="button" className={buttonClassName} aria-label={copy('mock.common.increaseQuantity', { name: p.name })} disabled={disabled || draft >= rule.max} onClick={() => stepBy(1)}>+</button>
  </span>);
}
export const qtyValid = (qty, rule) => Number.isFinite(qty) && qty >= rule.min && qty <= rule.max && (qty - rule.min) % rule.step === 0;
