// Typed cart-quantity resolution (Baymard debounce commit + blur flush).
// A typed value must never silently commit a wrong quantity:
// - empty / non-numeric / non-integer / negative -> revert to committed qty
// - exactly 0 in a cart line (allowZero) -> remove (Undo restores)
// - below min / above max / off-step -> snap to the nearest valid
//   quantity at or below the typed value (never above what was typed),
//   and the input draft shows the snapped value so it is not silent.
export function resolveTypedQuantity(raw, rule, { allowZero = false, current } = {}) {
  const revert = { action: 'revert', value: current };
  if (raw === '' || raw === null || raw === undefined) return revert;
  const v = Number(raw);
  if (!Number.isFinite(v) || !Number.isInteger(v) || v < 0) return revert;
  if (v === 0) return allowZero ? { action: 'commit', value: 0 } : revert;
  const clamped = Math.min(rule.max, Math.max(rule.min, v));
  const snapped = rule.min + Math.floor((clamped - rule.min) / rule.step) * rule.step;
  return { action: 'commit', value: snapped };
}

export const isValidQuantity = (qty, rule) => Number.isInteger(qty)
  && qty >= rule.min && qty <= rule.max && (qty - rule.min) % rule.step === 0;

// Cumulative cart add: existing line + requested add must never exceed
// the quantity rule maximum (Grok H4: 40 + 30 with max 50 accepted 70).
// Clamp to the largest on-step quantity at or below rule.max; report
// how many were actually added so the UI notice can be honest instead
// of claiming the full request landed. Never reduces an existing line.
export function resolveCartAdd(current, addQty, rule) {
  const cur = Number.isInteger(current) && current > 0 ? current : 0;
  const add = Number.isInteger(addQty) && addQty > 0 ? addQty : 0;
  const cap = rule.min + Math.floor((rule.max - rule.min) / rule.step) * rule.step;
  const desired = cur + add;
  const quantity = desired <= cap ? desired : Math.max(cur, cap);
  return { quantity, added: quantity - cur, clamped: desired > cap, cap };
}

// Pure cart-line operations for functional state updates. Each takes
// the CURRENT lines (the updater's prev), never a captured snapshot,
// so a late flush cannot resurrect a deleted line: applying a
// quantity to a cart that no longer contains the SKU is a no-op map,
// and restoring a removed line never duplicates a re-added SKU.
export function applyCartQuantity(lines, sku, quantity) {
  return lines.map((l) => (l.sku === sku ? { ...l, quantity } : l));
}

export function removeCartLine(lines, sku) {
  return lines.filter((l) => l.sku !== sku);
}

export function restoreCartLine(lines, line, index) {
  if (!line || lines.some((l) => l.sku === line.sku)) return lines;
  const at = Math.min(Math.max(index || 0, 0), lines.length);
  return [...lines.slice(0, at), line, ...lines.slice(at)];
}
