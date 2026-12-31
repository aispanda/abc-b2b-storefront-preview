export function normalizeHashPath(hash = '') {
  const raw = String(hash ?? '').trim().replace(/^#/, '');
  if (!raw) return '/';
  const path = raw.split('?')[0].split('&')[0];
  const prefixed = path.startsWith('/') ? path : `/${path}`;
  return prefixed.length > 1 ? prefixed.replace(/\/+$/, '') : '/';
}

export function routeHref(path) {
  return `#${normalizeHashPath(path)}`;
}

export function createRouteResolver(routes, fallbackPath = '/') {
  if (!routes || typeof routes !== 'object' || !Object.prototype.hasOwnProperty.call(routes, fallbackPath)) {
    throw new Error('fallback route must exist in route map');
  }
  const paths = Object.keys(routes);
  return {
    resolve(path) {
      const normalized = normalizeHashPath(path);
      const match = paths.includes(normalized) ? normalized : fallbackPath;
      return { path: match, ...routes[match] };
    },
  };
}

export function cartReducer(items, action) {
  if (action?.type === 'add') {
    const id = action.item?.id;
    if (typeof id !== 'string' || !id.trim()) return items;
    const quantity = Number(action.quantity ?? 1);
    if (!Number.isFinite(quantity) || quantity <= 0) return items;
    if (items.some((item) => item.id === id)) {
      return items.map((item) => (item.id === id ? { ...item, quantity: item.quantity + quantity } : item));
    }
    return [...items, { ...action.item, quantity }];
  }
  if (action?.type === 'remove') {
    if (typeof action.id !== 'string' || !action.id.trim()) return items;
    return items.filter((item) => item.id !== action.id);
  }
  if (action?.type === 'clear') return [];
  return items;
}

export function cartQuantity(items) {
  return items.reduce((total, item) => total + Number(item.quantity || 0), 0);
}
