export function normalizeHashPath(hash = '') {
  const raw = String(hash ?? '').trim().replace(/^#/, '');
  if (!raw) return '/';
  const path = raw.split('?')[0].split('&')[0];
  const prefixed = path.startsWith('/') ? path : `/${path}`;
  return prefixed.length > 1 ? prefixed.replace(/\/+$/, '') : '/';
}

export function routeHref(path) {
  const prefixed = String(path ?? '/').startsWith('/') ? String(path ?? '/') : `/${path}`;
  const normalized = prefixed.length > 1 ? prefixed.replace(/\/+$/, '') : '/';
  return `#${normalized}`;
}

export function createRouteResolver(routes, fallbackPath = '/') {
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
  if (action.type === 'add') {
    const quantity = Number(action.quantity ?? 1);
    if (items.some((item) => item.id === action.item.id)) {
      return items.map((item) => (item.id === action.item.id ? { ...item, quantity: item.quantity + quantity } : item));
    }
    return [...items, { ...action.item, quantity }];
  }
  if (action.type === 'remove') return items.filter((item) => item.id !== action.id);
  if (action.type === 'clear') return [];
  return items;
}

export function cartQuantity(items) {
  return items.reduce((total, item) => total + Number(item.quantity || 0), 0);
}
