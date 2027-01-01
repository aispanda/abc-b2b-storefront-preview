import React, { useEffect, useRef, useState } from 'react';
import { copy } from '../lib/ui-copy.js';

// One elegant quantity control everywhere: segmented [-][editable qty][+],
// single border, same height as Add. No pill card, no shadow, no Remove
// here — Remove (trash) exists on the cart line only.
// Baymard cart rules: typing commits after debounce (typing "21" must not
// fire on "2"), focus auto-selects, "-" at minimum goes to 0 (cart only,
// allowZero) which removes the line with Undo.
// Shared by mock + Storybook slice card (was 2 implementations + inline).
export function QtyStepper({ p, qty, setQty, rule, className = 'ms-stepper', size = '', allowZero = false, debounceMs = 0, disabled = false, inputId, inputTestId, inputClassName, buttonClassName, ariaLabel, ariaDescribedBy, ariaInvalid }) {
  const [draft, setDraft] = useState(qty);
  const timer = useRef(null);
  useEffect(() => { setDraft(qty); }, [qty]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const commit = (v) => { clearTimeout(timer.current); setDraft(v); setQty(v); };
  const stepBy = (d) => {
    const cur = Number(draft) || rule.min;
    if (d < 0 && allowZero && cur <= rule.min) return commit(0);
    commit(Math.min(rule.max, Math.max(rule.min, cur + d * rule.step)));
  };
  const onType = (e) => {
    const raw = e.target.value;
    setDraft(raw);
    if (!debounceMs) return setQty(raw === '' ? '' : Number(raw));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (raw === '') return setDraft(qty);
      const v = Number(raw);
      if (Number.isFinite(v)) setQty(allowZero && v <= 0 ? 0 : Math.min(rule.max, Math.max(rule.min, v)));
    }, debounceMs);
  };
  return (<span className={`${className} ${size}`}>
    <button type="button" className={buttonClassName} aria-label={copy('mock.common.decreaseQuantity', { name: p.name })} disabled={disabled || (!allowZero && draft <= rule.min)} onClick={() => stepBy(-1)}>−</button>
    <input id={inputId} data-testid={inputTestId} className={inputClassName} aria-label={ariaLabel || copy('mock.common.quantityFor', { name: p.name })} aria-describedby={ariaDescribedBy} aria-invalid={ariaInvalid} disabled={disabled} type="number" inputMode="numeric"
      min={allowZero ? 0 : rule.min} max={rule.max} step={rule.step} value={draft}
      onFocus={(e) => e.target.select()} onChange={onType}
      onBlur={() => { if (draft === '') setDraft(qty); }} />
    <button type="button" className={buttonClassName} aria-label={copy('mock.common.increaseQuantity', { name: p.name })} disabled={disabled || draft >= rule.max} onClick={() => stepBy(1)}>+</button>
  </span>);
}
export const qtyValid = (qty, rule) => Number.isFinite(qty) && qty >= rule.min && qty <= rule.max && (qty - rule.min) % rule.step === 0;
