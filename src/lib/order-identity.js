// Order identity for the clickable mock. A newly placed order must
// never reuse an orderSummaryId or orderNumber that already exists in
// ANY fixture group (order summaries, order detail, checkout) or in
// the current session orders. Pure functions, unit-tested in
// tests/order-identity.test.mjs.

export function collectOrderIdentities(recordGroups) {
  const ids = new Set();
  const numbers = new Set();
  let maxSuffix = 0;
  for (const group of recordGroups) {
    for (const record of group || []) {
      if (!record) continue;
      for (const [field, set] of [['orderSummaryId', ids], ['orderNumber', numbers]]) {
        const value = record[field];
        if (typeof value !== 'string' || !value) continue;
        set.add(value);
        const suffix = Number(value.split('-').pop());
        if (Number.isFinite(suffix)) maxSuffix = Math.max(maxSuffix, suffix);
      }
    }
  }
  return { ids, numbers, maxSuffix };
}

export function nextOrderIdentity(recordGroups, year = new Date().getFullYear()) {
  const { ids, numbers, maxSuffix } = collectOrderIdentities(recordGroups);
  let next = maxSuffix + 1;
  // Collision loop: even if the numeric suffixes are sparse or an id
  // exists without its matching number (or vice versa), the candidate
  // pair must be unused in both namespaces before it is issued.
  while (ids.has(`ORD-${next}`) || numbers.has(`ORD-${year}-${next}`)) next += 1;
  return { orderSummaryId: `ORD-${next}`, orderNumber: `ORD-${year}-${next}` };
}

// Exact-match order detail lookup. Returns the fixture detail or the
// session-placed order for `param`, or null when unknown — callers
// must render an honest not-found state, never another order.
export function findOrderDetail(param, detailFixtures, currentOrders) {
  if (!param) return null;
  return (detailFixtures || []).find((f) => f.orderSummaryId === param)
    || (currentOrders || []).find((o) => o.orderSummaryId === param)
    || null;
}
