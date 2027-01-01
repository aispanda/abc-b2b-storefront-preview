import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ProductImage } from './ProductImage.jsx';
import { Icon, IconSprite } from './Icon.jsx';
import { StockBadge, stockState } from './StockBadge.jsx';
import { QtyStepper, qtyValid } from './QtyStepper.jsx';
import { normalizeHashPath, routeHref } from '../lib/mock-store-router.js';
import { resolveMockSiteRoute, buildMockSiteNavItems } from '../mock-site-config.js';
import { buildSeo, applySeoHead } from '../lib/seo.js';
import { copy } from '../lib/ui-copy.js';
import { formatMoney as money } from '../lib/format.js';
import { EMPTY_SLICE_FILTER } from '../lib/slice-filter.js';
import { OrderSummary } from './OrderSummary.jsx';
import { nextOrderIdentity, findOrderDetail } from '../lib/order-identity.js';
import { commercialRules, computeCartTotals, couponMatches } from '../lib/commercial-rules.js';
import { resolveCartAdd, applyCartQuantity, removeCartLine, restoreCartLine } from '../lib/quantity-commit.js';
import slice from '../../fixtures/slice-products.json';
import homeBff from '../data/mock-bff/home.json';
import searchBff from '../data/mock-bff/search.json';
import checkoutBff from '../data/mock-bff/checkout.json';
import ordersBff from '../data/mock-bff/order-summaries.json';
import orderDetailBff from '../data/mock-bff/order-detail.json';
import profileBff from '../data/mock-bff/profile.json';
import addressesBff from '../data/mock-bff/addresses.json';

// Canonical interactive storefront components (Storybook library).
// The clickable mock (src/mock-site.jsx) is a thin entry that renders
// StorefrontJourneyApp; it defines NO components of its own. Storybook
// stories (src/stories/StorefrontJourney.stories.jsx) render these same
// components. JSON in GitHub (src/data/mock-bff) mimics Salesforce
// Commerce Connect responses; swap the JSON adapter for the real API
// later, screens unchanged. No Salesforce backend, no security.
const PRODUCTS = slice.products;
const home = homeBff.fixtures[0];
const searchFx = searchBff.fixtures[0];
const checkoutFx = checkoutBff.fixtures[0];
// Case-insensitive: a lowercased /product/sku-... link (old sitemap,
// shared URL) must resolve to that product, not fall back to the
// first catalog item (Grok PR28 M6).
const bySku = (sku) => PRODUCTS.find((p) => p.id.toLowerCase() === String(sku || '').toLowerCase());
const categoryHref = (name) => `${routeHref('/category')}?cat=${encodeURIComponent(name)}`;
// ONE ProductCard (CMP-137), one JSX tree. variant='slice' is the
// Storybook slice presentation (slice classes/data-testid/list price/
// stock count); default is the journey presentation (links, ms classes).
// Prop-driven class/element mapping only — no private SliceCard body
// (REG-DUP-006, Gemini final-check P1).
function Card({ p, add, go, onQuote, variant = 'journey', priority = false }) {
  const slice = variant === 'slice';
  const state = stockState(p);
  const rule = p.quantityRule || { min: 1, max: 100, step: 1 };
  const [qty, setQty] = useState(rule.min);
  const available = p.price != null && p.stock > 0;
  const cls = slice
    ? { card: 'slice-product', sku: 'slice-product-sku', title: 'slice-product-title',
        meta: 'slice-product-meta', price: 'slice-product-price', foot: 'slice-product-footer' }
    : { card: 'ms-card', sku: 'ms-sku', title: 'ms-title', meta: undefined,
        price: undefined, foot: 'ms-foot ms-buy-row' };
  const Title = slice ? 'h2' : 'a';
  const titleProps = slice ? {} : { href: routeHref(`/product/${p.id}`) };
  const media = (<>
    <ProductImage product={p} className={slice ? undefined : 'ms-img'} priority={priority} />
    {slice && <StockBadge product={p} className="slice-product-badge" />}
  </>);
  return (
    <article className={cls.card} data-testid={slice ? 'slice-product-card' : undefined}
      data-state={slice ? state : undefined}>
      {!slice && <StockBadge product={p} />}
      {slice ? <div className="slice-product-media">{media}</div>
        : <a href={routeHref(`/product/${p.id}`)} aria-label={p.name}>{media}</a>}
      {slice ? <p className={cls.sku}>{p.id}</p> : <div className={cls.sku}>{p.id}</div>}
      <Title className={cls.title} {...titleProps}>{p.name}</Title>
      {slice
        ? <p className={cls.meta}>{p.brand} · {p.rating ? <><Icon name="star" /> {p.rating} {copy('mock.common.reviews', { count: p.reviews })}</> : copy('storybook.card.noReviews')}</p>
        : <div>{p.brand} · {p.rating ? <><Icon name="star" /> {p.rating} {copy('mock.common.reviews', { count: p.reviews })}</> : copy('mock.common.noRatings')}</div>}
      {slice
        ? <p className={cls.price}><strong>{money(p.price)}</strong>{p.listPrice ? <> <s>{money(p.listPrice)}</s></> : null} <span>/ {p.uom}</span></p>
        : <div><span className="ms-price">{money(p.price)}</span> <span className="ms-uom">/ {p.uom}</span></div>}
      {slice && <p className="slice-product-stock">{p.stock > 0 ? copy('storybook.card.inStockCount', { count: p.stock.toLocaleString() }) : copy('mock.common.outOfStock')}</p>}
      <div className={cls.foot}>
        {available && <QtyStepper p={p} qty={qty} setQty={setQty} rule={rule}
          {...(slice ? { className: 'slice-stepper' } : { size: 'ms-stepper--buy' })} />}
        {slice
          ? <button type="button" disabled={state === 'out-of-stock' || (state === 'available' && !qtyValid(qty, rule))}
              aria-label={state === 'price-on-request' ? copy('mock.quote.forProduct', { name: p.name }) : undefined}
              onClick={() => state === 'price-on-request'
                ? onQuote && onQuote([{ sku: p.id, name: p.name, quantity: qty }])
                : add && add(p, qty)}
              className={`btn slice-product-action${state === 'available' ? ' btn-primary' : ' btn-secondary'}`}>
              {state === 'price-on-request' ? copy('mock.common.requestQuote') : state === 'out-of-stock' ? copy('mock.common.outOfStock') : <><Icon name="cart" /> {copy('mock.common.addToCart')}</>}
            </button>
          : p.price == null
            ? <button className="btn2 ms-add" aria-label={copy('mock.quote.forProduct', { name: p.name })}
                onClick={() => onQuote && onQuote([{ sku: p.id, name: p.name, quantity: qty }])}>{copy('mock.common.requestQuote')}</button>
            : !available
              ? <button className="btn ms-add" disabled>{copy('mock.common.outOfStock')}</button>
              : <button className="btn ms-add" disabled={!qtyValid(qty, rule)} onClick={() => add(p, qty)}><Icon name="cart" /> {copy('mock.common.addToCart')}</button>}
      </div>
    </article>);
}

// ONE Filters (CMP-138), one JSX tree. Journey: controlled sel/setSel,
// category+brand, mobile drawer toggle. Slice: category+brand+price
// radio facet, applied chips; controlled when sel/setSel are passed
// (SCR-013 page shares one selection), otherwise internal fallback.
// Prop-driven only — no private FiltersSliceVariant body (REG-DUP-006).
function Filters({ cats, brands, sel, setSel, variant = 'journey', facets = null, products = PRODUCTS, initialSel = null }) {
  const slice = variant === 'slice';
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const [focusRequest, setFocusRequest] = useState(null);
  const [internal, setInternal] = useState(() => initialSel
    || (facets ? { category: [facets.category[0]], brand: [], price: facets.price[1] } : { category: [], brand: [], price: '' }));
  // Controlled when sel/setSel are passed (SCR-013 page story shares
  // one selection between Filters and the cards); slice stories
  // without them keep internal selection.
  const controlled = sel != null && typeof setSel === 'function';
  const selected = controlled ? sel : slice ? internal : sel;
  const setSelected = controlled ? setSel : slice ? setInternal : setSel;
  const countBy = (fn) => products.reduce((acc, prod) => { const k = fn(prod); if (k) acc[k] = (acc[k] || 0) + 1; return acc; }, {});
  const counts = slice ? {
    category: countBy((prod) => prod.category.split(' /')[0]),
    brand: countBy((prod) => prod.brand),
    price: countBy((prod) => prod.price == null ? null : prod.price < 10 ? facets.price[0] : prod.price <= 25 ? facets.price[1] : facets.price[2]),
  } : {
    category: countBy((prod) => prod.category),
    brand: countBy((prod) => prod.brand),
  };
  const groups = slice
    ? [{ key: 'category', type: 'checkbox', values: facets.category },
       { key: 'brand', type: 'checkbox', values: facets.brand },
       { key: 'price', type: 'radio', values: facets.price }]
    : [{ key: 'category', type: 'checkbox', values: cats },
       { key: 'brand', type: 'checkbox', values: brands }];
  const legend = (key) => copy(key === 'price' ? 'storybook.filters.price'
    : key === 'category' ? 'mock.common.category' : 'mock.common.brand');
  const toggle = (group, value, checked) => setSelected((prev) => ({
    ...prev,
    [group]: group === 'price' ? value
      : checked ? [...prev[group], value] : prev[group].filter((x) => x !== value),
  }));
  const appliedValues = slice
    ? [...selected.category, ...selected.brand, ...(selected.price ? [selected.price] : [])] : [];
  const applied = selected.category.length + selected.brand.length;
  const hasSelection = applied > 0 || (slice && selected.price !== '');
  const clearAll = () => {
    setSelected(slice ? EMPTY_SLICE_FILTER : { category: [], brand: [] });
    if (slice) setFocusRequest({ kind: 'input' });
  };
  const removeFilter = (value) => {
    const index = appliedValues.indexOf(value);
    const remaining = appliedValues.filter((item) => item !== value);
    setSelected((prev) => ({
      category: prev.category.filter((item) => item !== value),
      brand: prev.brand.filter((item) => item !== value),
      price: prev.price === value ? '' : prev.price,
    }));
    const nextChip = remaining.length
      ? remaining[Math.max(0, Math.min(index, remaining.length - 1))] : null;
    setFocusRequest(nextChip ? { kind: 'chip', value: nextChip } : { kind: 'input' });
  };
  useEffect(() => {
    if (!focusRequest || !wrapRef.current) return undefined;
    const root = wrapRef.current;
    if (focusRequest.kind === 'chip') {
      const chips = [...root.querySelectorAll('[data-filter-chip]')];
      const target = chips.find((chip) => chip.dataset.filterChip === focusRequest.value) || chips[chips.length - 1];
      if (target) target.focus();
    } else {
      const first = root.querySelector('input:not([disabled])');
      if (first) first.focus();
    }
    setFocusRequest(null);
    return undefined;
  }, [focusRequest]);
  const Wrap = slice ? 'form' : 'aside';
  const wrapProps = slice
    ? { className: 'slice-filters', 'data-testid': 'slice-filters',
        'aria-label': copy('storybook.filters.productFilters'),
        onSubmit: (event) => event.preventDefault() }
    : { className: `ms-panel ms-filters${open ? ' ms-filters--open' : ''}`,
        'aria-label': copy('mock.common.filters') };
  return (<>
    {!slice && <button type="button" className="btn2 ms-filters-toggle" aria-expanded={open}
      onClick={() => setOpen((prev) => !prev)}><Icon name="filter" /> {copy('mock.common.filters')}{applied ? ` (${applied})` : ''}</button>}
    <Wrap {...wrapProps} ref={wrapRef}>
      {!slice && <h2><Icon name="filter" /> {copy('mock.common.filters')}</h2>}
      {groups.map(({ key, type, values }) => (
        <fieldset key={key} className={slice ? 'slice-filter-group' : undefined}>
          <legend>{legend(key)}</legend>
          {values.map((value) => {
            const n = counts[key][value] || 0;
            const input = <input type={type} name={slice ? key : undefined} value={slice ? value : undefined}
              checked={type === 'radio' ? selected[key] === value : selected[key].includes(value)}
              onChange={(e) => toggle(key, value, e.target.checked)} />;
            return slice ? (
              <label key={value} className="slice-filter-option">
                <span>{input}{' '}{value}</span>
                <span className="slice-filter-count" aria-label={copy(n === 1 ? 'mock.common.productCountOne' : 'mock.common.productsCount', { count: n })}>{n}</span>
              </label>
            ) : (
              <div className="ms-check" key={value}><label>{input}{value}</label><span>{n}</span></div>
            );
          })}
        </fieldset>
      ))}
      {slice && hasSelection && (
        <div className="slice-filter-chips" aria-label={copy('mock.common.appliedFilters')}>
          {appliedValues.map((value) => (
            <button type="button" key={value} className="slice-filter-chip"
              data-filter-chip={value}
              aria-label={copy('mock.common.removeFilter', { value })}
              onClick={() => removeFilter(value)}>{value} <Icon name="close" /></button>
          ))}
        </div>
      )}
      <button type="button" className={slice ? 'slice-filter-clear' : 'btn2'}
        onClick={clearAll} disabled={slice ? !hasSelection : undefined}>
        {copy(slice ? 'mock.common.clearAllFilters' : 'mock.common.clearAll')}</button>
    </Wrap>
  </>);
}

function Listing({ title, items, add, go, onQuote, sort, setSort, initialCategory = '' }) {
  const [sel, setSel] = useState({ category: initialCategory ? [initialCategory] : [], brand: [] });
  const [focusRequest, setFocusRequest] = useState(null);
  const layoutRef = useRef(null);
  const cats = [...new Set(PRODUCTS.map((p) => p.category))];
  const brands = [...new Set(PRODUCTS.map((p) => p.brand))];
  let list = items.filter((p) => (!sel.category.length || sel.category.includes(p.category))
    && (!sel.brand.length || sel.brand.includes(p.brand)));
  if (sort === 'priceAsc') list = [...list].sort((a, b) => (a.price ?? 1e9) - (b.price ?? 1e9));
  if (sort === 'priceDesc') list = [...list].sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
  const appliedChips = ['category', 'brand'].flatMap((key) => sel[key].map((value) => ({ key, value })));
  const clearFilterSelection = () => {
    setSel({ category: [], brand: [] });
    setFocusRequest({ kind: 'input' });
  };
  const removeFilter = (key, value) => {
    const index = appliedChips.findIndex((chip) => chip.key === key && chip.value === value);
    const remaining = appliedChips.filter((chip) => !(chip.key === key && chip.value === value));
    setSel((prev) => ({ ...prev, [key]: prev[key].filter((x) => x !== value) }));
    const nextChip = remaining.length
      ? remaining[Math.max(0, Math.min(index, remaining.length - 1))] : null;
    setFocusRequest(nextChip ? { kind: 'chip', value: nextChip.value } : { kind: 'input' });
  };
  useEffect(() => {
    if (!focusRequest || !layoutRef.current) return undefined;
    const root = layoutRef.current;
    if (focusRequest.kind === 'chip') {
      const chips = [...root.querySelectorAll('[data-ms-chip]')];
      const target = chips.find((chip) => chip.dataset.msChip === focusRequest.value) || chips[chips.length - 1];
      if (target) target.focus();
    } else {
      const first = root.querySelector('input');
      if (first) first.focus();
    }
    setFocusRequest(null);
    return undefined;
  }, [focusRequest]);
  return (<><h1 id="mock-site-page-title" tabIndex={-1}>{title}</h1>
    {/* Facet counts describe the current result set (search/category
        items), not the full catalog (Grok PR28 M4). */}
    <div className="ms-layout" ref={layoutRef}><Filters cats={cats} brands={brands} sel={sel} setSel={setSel} products={items} />
      <section><div className="ms-listing-head">
        <span>{copy(list.length === 1 ? 'mock.common.productCountOne' : 'mock.common.productsCount', { count: list.length })}</span>
        <label><Icon name="sort" /> {copy('mock.common.sortBy')} <select aria-label={copy('mock.common.sortBy')} value={sort} onChange={(e) => setSort(e.target.value)}>
          {searchFx.sortOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select></label></div>
        {(sel.category.length > 0 || sel.brand.length > 0) && (
          <div className="ms-chips" aria-label={copy('mock.common.appliedFilters')}>
            {appliedChips.map(({ key, value }) => (
              <button type="button" key={`${key}-${value}`} className="ms-chip"
                data-ms-chip={value}
                aria-label={copy('mock.common.removeFilter', { value })}
                onClick={() => removeFilter(key, value)}>
                {value} <Icon name="close" /></button>))}
            <button type="button" className="ms-chip-clear" aria-label={copy('mock.common.clearAllFilters')}
              onClick={clearFilterSelection}>{copy('mock.common.clearAll')}</button>
          </div>)}
        {list.length ? <div className="ms-grid2">{list.map((p) => <Card key={p.id} p={p} add={add} go={go} onQuote={onQuote} />)}</div>
          : <div className="ms-panel"><p>{searchFx.noResultsMessage}</p>
            <p>{copy('mock.common.noResultsHelp')}</p>
            <p>{cats.map((c) => <span key={c}><a href={categoryHref(c)}>{c}</a>{' · '}</span>)}
              <a href={routeHref('/category')}>{copy('mock.common.browseCatalog')}</a></p>
            <button className="btn2" onClick={clearFilterSelection}>{copy('mock.common.clearFilters')}</button></div>}
      </section></div></>);
}

function Field({ label, error, ...props }) {
  const id = `f-${label.replace(/\W+/g, '-').toLowerCase()}`;
  return (<div className="ms-field"><label htmlFor={id}>{label}</label>
    <input id={id} aria-invalid={!!error} {...props} />{error && <div className="ms-err">{error}</div>}</div>);
}

function App() {
  const [path, setPath] = useState(() => normalizeHashPath(window.location.hash));
  // Full hash in state so a ?cat=/?q= change on the SAME path still
  // re-renders (category link clicked from the category page itself).
  const [hash, setHash] = useState(() => window.location.hash);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('relevance');
  const [cart, setCart] = useState(slice.cart.lines.map(({ sku, quantity }) => ({ sku, quantity })));
  const [coupon, setCoupon] = useState('');
  const [couponOpen, setCouponOpen] = useState(false); // Baymard: coupon collapsed by default
  const [discount, setDiscount] = useState(false); // coupon applied?
  const cartFlushers = useRef(new Map()); // sku -> flush(apply) for pending typed qty
  const cartRef = useRef(cart);
  cartRef.current = cart;
  const [user, setUser] = useState(null);
  const [notice, setNotice] = useState('');
  const [orders, setOrders] = useState(ordersBff.fixtures[0].orderSummaries);
  const [profile, setProfile] = useState(() => ({ ...profileBff.fixtures[0],
    email: String(profileBff.fixtures[0].email || '').replace(' at ', '@') }));
  const [addresses, setAddresses] = useState(() => {
    const seen = new Map();
    for (const f of addressesBff.fixtures) for (const a of f.items || [])
      if (a.addressId && !seen.has(a.addressId)) seen.set(a.addressId, a);
    return [...seen.values()].slice(0, 4);
  });
  const [lastOrder, setLastOrder] = useState(null);
  const [quote, setQuote] = useState(null); // {items:[{sku,name,quantity}]} — quote request, never checkout
  const [removed, setRemoved] = useState(null); // Baymard Undo: {line,index,name}
  const route = resolveMockSiteRoute(path, cart.reduce((n, l) => n + l.quantity, 0));
  const go = (p) => { window.location.hash = routeHref(p); };
  useEffect(() => {
    const on = () => { setPath(normalizeHashPath(window.location.hash)); setHash(window.location.hash); setQuote(null); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    if (!window.location.hash) window.location.hash = routeHref('/');
    return () => window.removeEventListener('hashchange', on);
  }, []);
  // Site-wide SEO head from seo-metadata.csv register (all screens).
  useEffect(() => applySeoHead(buildSeo({ screenId: route.screenId, stateId: route.stateId,
    products: route.param && bySku(route.param) ? [bySku(route.param), ...PRODUCTS] : PRODUCTS })),
  [route.screenId, route.stateId, route.param]);
  // Every cart mutation goes through updateCart: the updater receives
  // the latest lines (cartRef mirrors cart synchronously), never a
  // render-captured snapshot. A late QtyStepper flush (250ms debounce
  // timer or unmount) therefore maps over the current cart and cannot
  // resurrect a line deleted after the quantity was typed, and
  // sequential mutations in one tick (reorder loop) accumulate.
  const updateCart = (updater) => {
    const next = updater(cartRef.current);
    cartRef.current = next;
    setCart(next);
    return next;
  };
  const add = (p, qty = 1) => {
    // Cumulative add clamps at the quantity-rule maximum (H4); the
    // notice says so instead of claiming the full request was added.
    const rule = p.quantityRule || { min: 1, max: 100, step: 1 };
    const current = cartRef.current.find((l) => l.sku === p.id)?.quantity || 0;
    const resolved = resolveCartAdd(current, qty, rule);
    if (resolved.added > 0) {
      updateCart((prev) => (prev.some((l) => l.sku === p.id)
        ? applyCartQuantity(prev, p.id, resolved.quantity)
        : [...prev, { sku: p.id, quantity: resolved.quantity }]));
    }
    setNotice(resolved.added <= 0
      ? copy('mock.common.cartAtMax', { name: p.name, max: resolved.cap })
      : resolved.clamped
        ? copy('mock.common.addedToCartMax', { name: p.name, max: resolved.cap })
        : copy('mock.common.addedToCart', { name: p.name }));
  };
  const removeLine = (sku, restoreQty) => {
    // Cancel any pending typed quantity for this line first: flushing
    // with apply=false clears the debounce timer and discards the
    // pending value, so neither the timer nor the QtyStepper unmount
    // flush can resurrect the line after removal. The resolved typed
    // quantity is kept as the Undo restore quantity (typed 0 restores
    // the rule minimum, matching the minus/typed-zero path).
    const pendingQty = cartFlushers.current.get(sku)?.(false) ?? null;
    cartFlushers.current.delete(sku);
    const index = cartRef.current.findIndex((x) => x.sku === sku);
    if (index < 0) return;
    const min = (bySku(sku)?.quantityRule || { min: 1 }).min;
    const qty = restoreQty ?? (pendingQty === null ? undefined
      : pendingQty > 0 ? pendingQty : min);
    const line = qty ? { ...cartRef.current[index], quantity: qty } : cartRef.current[index];
    setRemoved({ line, index, name: bySku(sku)?.name || sku });
    updateCart((prev) => removeCartLine(prev, sku));
  };
  const undoRemove = () => {
    if (!removed) return;
    const { line, index } = removed;
    updateCart((prev) => restoreCartLine(prev, line, index));
    setRemoved(null);
  };
  // Flush pending typed cart quantities before checkout/quote so the
  // 250ms debounce window never loses an edit; returns the next cart.
  const flushCartQuantities = () => {
    let next = cartRef.current;
    for (const [sku, flush] of cartFlushers.current) {
      const quantity = flush(false);
      if (quantity === null) continue;
      next = quantity <= 0 ? removeCartLine(next, sku)
        : applyCartQuantity(next, sku, quantity);
    }
    if (next !== cartRef.current) updateCart(() => next);
    return next;
  };
  const totals = useMemo(() => computeCartTotals({
    lines: cart.map((l) => ({ quantity: l.quantity, unitPrice: bySku(l.sku)?.price })),
    couponApplied: discount,
  }), [cart, discount]);
  const count = cart.reduce((n, l) => n + l.quantity, 0);

  let body = null;
  if (route.key === 'home') body = (<>
    <section className="ms-hero"><h1 id="mock-site-page-title" tabIndex={-1}>{home.hero.headline}</h1>
      <p>{home.hero.subcopy}</p>
      <a className="btn" href={routeHref('/category')}>{home.primaryCtaLabel}</a>{' '}
      {home.showQuickOrderLink && <a className="btn2" href={routeHref('/search')}>{copy('mock.common.quickOrder')}</a>}</section>
    <h2>{home.labels.shopByCategory}</h2>
    <div className="ms-grid">{home.productCategories.map((c) => (
      <a key={c.id} className="ms-card ms-category-card" href={categoryHref(c.name)}>
        <span className="ms-title ms-category-name">{c.name}</span>
        <span className="ms-category-count">{copy(c.productCount === 1 ? 'mock.common.productCountOne' : 'mock.common.productsCount', { count: c.productCount })}</span></a>))}</div>
    <h2>{copy('mock.common.featuredProducts')}</h2>
    <div className="ms-grid">{PRODUCTS.slice(0, 4).map((p, i) => <Card key={p.id} p={p} add={add} go={go} onQuote={(items) => setQuote({ items })} priority={i === 0} />)}</div></>);

  else if (route.key === 'category') {
    // ?cat= from home category cards / breadcrumb / no-results links
    // preselects that category facet (Grok PR28 M4); key remounts the
    // listing so a new cat applies even from the category page.
    const cat = new URLSearchParams(hash.split('?')[1] || '').get('cat') || '';
    body = <Listing key={cat} title={cat || copy('mock.common.category')} items={PRODUCTS}
      initialCategory={cat} add={add} go={go} onQuote={(items) => setQuote({ items })} sort={sort} setSort={setSort} />;
  }

  else if (route.key === 'search') {
    const q = (new URLSearchParams(hash.split('?')[1] || '').get('q') || query).toLowerCase();
    const items = PRODUCTS.filter((p) => !q || `${p.name} ${p.brand} ${p.category} ${p.id}`.toLowerCase().includes(q));
    body = <Listing title={q ? copy('mock.common.searchResultsFor', { query: q }) : copy('mock.common.search')} items={items} add={add} go={go} onQuote={(items) => setQuote({ items })} sort={sort} setSort={setSort} />;
  }

  // key by SKU: navigating PDP -> PDP remounts, so gallery index and
  // quantity never carry stale state onto the next product (H3).
  else if (route.key === 'product') body = <ProductPage key={route.param || PRODUCTS[0].id} sku={route.param || PRODUCTS[0].id} add={add} go={go} onQuote={(items) => setQuote({ items })} />;
  else if (route.key === 'cart') body = (<>
    <h1 id="mock-site-page-title" tabIndex={-1}>{copy('mock.common.cart')}</h1>
    {removed && <div className="ms-undo" role="status"><span>{copy('mock.common.removedFromCart', { name: removed.name })}</span>
      <button type="button" className="ms-undo-btn" onClick={undoRemove}>{copy('mock.common.undo')}</button>
      <button type="button" aria-label={copy('mock.common.dismiss')} className="ms-undo-x" onClick={() => setRemoved(null)}><Icon name="close" /></button></div>}
    {!cart.length ? <div className="ms-panel"><p>{copy('mock.common.cartEmpty')}</p>
      <a className="btn" href={routeHref('/category')}>{copy('mock.common.browseCatalog')}</a></div>
    : <div className="ms-cart"><section className="ms-panel">
        {cart.map((l) => { const p = bySku(l.sku); return (
          <div className="ms-line" key={l.sku}><ProductImage product={p} className="" />
            <div className="ms-line-main"><a className="ms-line-title" href={routeHref(`/product/${p.id}`)}>{p.name}</a>
              <div className="ms-line-meta"><span className="ms-sku">{p.id}</span>
                <span className="ms-line-unit">{money(p.price)} / {p.uom}</span></div>
              <div className="ms-qty">
                <QtyStepper p={p} qty={l.quantity} rule={p.quantityRule || { min: 1, max: 100, step: 1 }}
                  allowZero debounceMs={250}
                  registerFlush={(fn) => (fn ? cartFlushers.current.set(l.sku, fn) : cartFlushers.current.delete(l.sku))}
                  setQty={(q) => (Number(q) <= 0 ? removeLine(l.sku, (p.quantityRule || { min: 1 }).min)
                    : updateCart((prev) => applyCartQuantity(prev, l.sku, Number(q))))} />
              </div></div>
            <div className="ms-line-side">
              <button className="ms-remove" title={copy('mock.common.remove')} aria-label={copy('mock.common.removeFromCart', { name: p.name })} onClick={() => removeLine(l.sku)}><Icon name="trash" size={20} /></button>
              <strong className="ms-line-total" aria-label={copy('mock.common.lineTotal', { total: money(p.price * l.quantity) })}>{money(p.price * l.quantity)}</strong>
            </div></div>); })}
      </section>
      <aside className="ms-rail"><section className="ms-panel"><h2>{copy('mock.common.orderSummary')}</h2>
        <OrderSummary rows={[
          { label: copy('mock.common.subtotalCount', { count, unit: copy(count === 1 ? 'mock.common.item' : 'mock.common.items') }), value: totals.subtotal },
          ...(totals.disc > 0 ? [{ label: copy('mock.common.promotionCoupon', { code: totals.couponCode }), value: totals.disc, negative: true }] : []),
          { label: copy('mock.common.shipping'), value: totals.shipping || copy('mock.common.free') },
          { label: copy('mock.common.tax'), value: totals.tax },
          { label: copy('mock.common.total'), value: totals.total, grand: true },
        ]} />
        {!couponOpen && !discount
          ? <button type="button" className="ms-coupon-toggle" aria-expanded="false"
              onClick={() => setCouponOpen(true)}>{copy('mock.common.couponToggle')}</button>
          : <div className="ms-coupon-row">
          <input aria-label={copy('mock.common.couponCode')} placeholder={copy('mock.common.couponCode')} value={coupon}
            onChange={(e) => setCoupon(e.target.value)} className="ms-coupon-input" />
          <button className="btn2" onClick={() => { const ok = couponMatches(coupon); setDiscount(ok);
            setNotice(ok ? copy('mock.common.couponApplied', { percent: commercialRules.coupon.percentOff }) : copy('mock.common.couponNotRecognized')); }}>{copy('mock.common.apply')}</button></div>}
        <button className="btn ms-checkout-btn" onClick={() => { flushCartQuantities(); go('/checkout'); }}>{copy('mock.common.checkout')}</button>
        <button className="btn2 ms-btn-block ms-btn-block--mt8" aria-label={copy('mock.quote.forCart')}
          onClick={() => setQuote({ items: flushCartQuantities().map((l) => ({ sku: l.sku, name: bySku(l.sku)?.name || l.sku, quantity: l.quantity })) })}>{copy('mock.common.requestQuote')}</button>
      </section></aside></div>}</>);

  else if (route.key === 'checkout') body =
    <Checkout cart={cart} totals={totals} go={go} user={user} existingOrders={orders} onPlace={(order) => {
      // Functional orders update: onPlace fires from Checkout's 600ms
      // timer, so a captured orders snapshot could drop an order.
      setOrders((prev) => [order, ...prev]); setLastOrder(order);
      cartFlushers.current.clear(); updateCart(() => []);
      setDiscount(false); go('/confirmation'); }} />;
  else if (route.key === 'confirmation') {
    // Only an order placed in this session is confirmed here. A direct
    // visit must not present a fixture/sample order as the user's.
    const o = lastOrder;
    body = o ? (<section className="ms-panel ms-form"><h1 id="mock-site-page-title" tabIndex={-1}><Icon name="check" size={20} /> {copy('mock.common.orderConfirmed')}</h1>
      <p>{copy('mock.common.orderConfirmedBody')}</p>
      <p><strong>{copy('mock.common.orderNumberLabel')}</strong> {o.orderNumber || o.orderSummaryId}</p>
      <p><strong>{copy('mock.common.totalLabel')}</strong> {money(o.grandTotalAmount)}</p>
      <p>{copy('mock.common.receiptSent', { email: o.receiptEmail || user?.email || copy('mock.common.yourEmail') })}</p>
      <a className="btn" href={routeHref('/orders')}>{copy('mock.common.viewOrders')}</a>{' '}
      <a className="btn2" href={routeHref('/category')}>{copy('mock.common.continueShopping')}</a></section>)
    : (<section className="ms-panel ms-form"><h1 id="mock-site-page-title" tabIndex={-1}>{copy('mock.confirmation.noRecentTitle')}</h1>
      <p>{copy('mock.confirmation.noRecentBody')}</p>
      <a className="btn" href={routeHref('/orders')}>{copy('mock.common.viewOrders')}</a>{' '}
      <a className="btn2" href={routeHref('/category')}>{copy('mock.common.continueShopping')}</a></section>);
  }
  else if (['login', 'register', 'forgot', 'change-password'].includes(route.key))
    body = <AuthPage kind={route.key} go={go} setUser={setUser} setNotice={setNotice} />;
  else if (route.key === 'profile') body =
    <ProfilePage profile={profile} setProfile={setProfile} setNotice={setNotice} />;
  else if (route.key === 'addresses') body =
    <AddressesPage addresses={addresses} setAddresses={setAddresses} go={go} setNotice={setNotice} />;
  else if (route.key === 'address-form') body =
    <AddressForm go={go} onSave={(a) => { setAddresses((prev) => [...prev, a]); setNotice(copy('mock.address.saved')); go('/addresses'); }} />;
  else if (route.key === 'orders') body = (<>
    <h1 id="mock-site-page-title" tabIndex={-1}>{copy('mock.common.orderHistory')}</h1>
    <section className="ms-panel ms-panel--flush-scroll">
      <table className="ms-table"><thead><tr><th>{copy('mock.common.orderHash')}</th><th>{copy('mock.common.orderDate')}</th><th>{copy('mock.common.status')}</th><th>{copy('mock.common.total')}</th><th><span className="ms-sr-only">{copy('mock.common.viewDetails')}</span></th></tr></thead>
      <tbody>{orders.map((o) => (<tr key={o.orderSummaryId}>
        <td><a href={routeHref(`/order/${o.orderSummaryId}`)}>{o.orderNumber}</a></td>
        <td>{o.orderedDate}</td><td>{o.status}</td><td>{money(o.grandTotalAmount)}</td>
        <td><a href={routeHref(`/order/${o.orderSummaryId}`)}>{copy('mock.common.viewDetails')} <Icon name="chevron" /></a></td></tr>))}</tbody></table>
    </section></>);
  else if (route.key === 'order') {
    const d = findOrderDetail(route.param, orderDetailBff.fixtures, orders);
    body = !d ? (<section className="ms-panel ms-form"><h1 id="mock-site-page-title" tabIndex={-1}>{copy('mock.order.notFoundTitle')}</h1>
      <p role="alert">{copy('mock.order.notFoundBody', { id: route.param || '' })}</p>
      <a className="btn" href={routeHref('/orders')}>{copy('mock.common.viewOrders')}</a>{' '}
      <a className="btn2" href={routeHref('/category')}>{copy('mock.common.browseCatalog')}</a></section>)
    : (<><h1 id="mock-site-page-title" tabIndex={-1}>{copy('mock.common.orderTitle', { number: d.orderNumber })}</h1>
      <div className="ms-cols"><section className="ms-panel">
        <p><strong>{copy('mock.common.statusLabel')}</strong> {d.status} · <strong>{copy('mock.common.orderDateLabel')}</strong> {d.orderedDate}</p>
        <p><strong>{copy('mock.common.paymentLabel')}</strong> {d.paymentMethodLabel} · <strong>{copy('mock.common.poNumberLabel')}</strong> {d.poNumber || copy('mock.order.noPo')}</p>
        {d.shipments?.[0]?.trackingNumber && <p><strong>{copy('mock.common.trackingLabel')}</strong> {d.shipments[0].trackingNumber} ({d.shipments[0].carrier})</p>}
        <table className="ms-table"><thead><tr><th>{copy('mock.common.product')}</th><th>{copy('mock.common.qty')}</th><th>{copy('mock.common.unitPrice')}</th><th>{copy('mock.common.total')}</th></tr></thead>
        <tbody>{d.items.map((i) => (<tr key={i.sku}><td>{i.productName}<div className="ms-sku">{i.sku}</div></td>
          <td>{i.quantity}</td><td>{money(i.unitPrice)}</td><td>{money(i.totalPrice)}</td></tr>))}</tbody></table>
        <button className="btn ms-btn--mt16" onClick={() => {
          d.items.forEach((i) => { const p = bySku(i.sku); if (p && p.price != null) add(p, i.quantity); });
          go('/cart'); }}>{copy('mock.common.reorder')}</button></section>
        <aside className="ms-panel"><h2>{copy('mock.common.orderSummary')}</h2>
          <OrderSummary rows={[
            { label: copy('mock.common.subtotal'), value: d.subtotal },
            { label: copy('mock.common.discount'), value: d.discountTotal, negative: true },
            { label: copy('mock.common.shipping'), value: d.shippingTotal },
            { label: copy('mock.common.tax'), value: d.taxTotal },
            { label: copy('mock.common.total'), value: d.grandTotalAmount, grand: true },
          ]} />
        </aside></div></>);
  }

  return (<div data-mock-site data-mock-route={route.key} data-screen={route.screenId} data-cart-count={count}><IconSprite />
    <header className="ms-header"><div className="ms-wrap ms-header-in">
      <a className="ms-logo" href={routeHref('/')}>{copy('mock.brand.part1')}<span>{copy('mock.brand.part2')}</span> {copy('mock.brand.storefront')}</a>
      <form className="ms-search" role="search" onSubmit={(e) => { e.preventDefault();
        window.location.hash = `#/search?q=${encodeURIComponent(query)}`; setPath('/search'); }}>
        <input aria-label={copy('mock.common.searchProducts')} placeholder={copy('mock.common.searchPlaceholder')} value={query}
          onChange={(e) => setQuery(e.target.value)} />
        <button type="submit"><Icon name="search" /> {copy('mock.common.search')}</button></form>
      <nav className="ms-nav" aria-label={copy('mock.common.mainNav')}>
        {buildMockSiteNavItems(route.path, count).map((n) => (
          <a key={n.path} href={n.href} aria-current={n.active ? 'page' : undefined}>{n.path === '/cart' && <Icon name="cart" />}{n.label}</a>))}
        {user ? <a href={routeHref('/profile')}><Icon name="user" /> {user.name}</a>
              : <a href={routeHref('/login')}><Icon name="user" /> {copy('mock.common.signIn')}</a>}
      </nav></div></header>
    <main className="ms-wrap ms-main">
      {notice && <div className="ms-ok" role="status"><Icon name="check" /> {notice}
        <button aria-label={copy('mock.common.dismiss')} className="ms-notice-dismiss"
          onClick={() => setNotice('')}><Icon name="close" /></button></div>}
      {quote ? <QuotePanel items={quote.items} user={user} onClose={() => setQuote(null)} /> : body}
    </main>
    <footer className="ms-footer"><div className="ms-wrap">
      {copy('mock.common.sampleData')}</div></footer>
  </div>);
}

function ProductPage({ sku, add, go, onQuote }) {
  const p = bySku(sku) || PRODUCTS[0];
  const rule = p.quantityRule || { min: 1, max: 100, step: 1 };
  const [qty, setQty] = useState(rule.min);
  const [img, setImg] = useState(0);
  const valid = qty >= rule.min && qty <= rule.max && (qty - rule.min) % rule.step === 0;
  const images = p.detailImageUrl
    ? [p, { ...p, imageUrl: p.detailImageUrl, imageAlt: p.detailImageAlt }] : [p];
  return (<><p className="ms-crumb"><a href={routeHref('/')}>{copy('mock.common.home')}</a> <Icon name="chevron" /> <a href={categoryHref(p.category)}>{p.category}</a> <Icon name="chevron" /> {p.name}</p>
    <div className="ms-pdp"><section>
      <ProductImage product={images[Math.min(img, images.length - 1)]} className="ms-img" priority />
      {images.length > 1 && <div className="ms-thumbs">{images.map((im, i) => (
        <button key={i} aria-pressed={img === i} aria-label={copy('mock.common.viewImage', { number: i + 1 })}
          onClick={() => setImg(i)}><ProductImage product={im} className="" /></button>))}</div>}
    </section>
    <section className="ms-buy"><StockBadge product={p} />
      <h1 id="mock-site-page-title" tabIndex={-1}>{p.name}</h1>
      <div className="ms-sku">{copy('mock.common.skuLabel', { sku: p.id })}</div>
      <p>{p.brand} · {p.rating ? <><Icon name="star" /> {p.rating} {copy('mock.common.reviews', { count: p.reviews })}</> : copy('mock.common.noRatings')}</p>
      <p><span className="ms-price">{money(p.price)}</span> <span className="ms-uom">/ {p.uom}</span>
        {p.listPrice && <span> · {copy('mock.common.listPrice', { price: money(p.listPrice) })}</span>}</p>
      <p>{p.stock > 0 ? copy('mock.common.inStockCount', { count: p.stock }) : copy('mock.common.outOfStock')} · {p.pack || p.uom}</p>
      <table className="ms-table"><tbody>
        {Object.entries(p.attributes || {}).map(([k, v]) => (
          <tr key={k}><th>{k}</th><td>{String(v)}</td></tr>))}
      </tbody></table>
      {p.price != null && p.stock > 0 && (<>
        <div className="ms-buy-label">{copy('mock.common.quantity')} <span className="ms-uom">({p.uom})</span></div>
        <div className="ms-buy-row ms-buy-row--pdp">
          <QtyStepper p={p} qty={qty} setQty={setQty} rule={rule} size="ms-stepper--buy" />
          <button className="btn ms-add" disabled={!valid} onClick={() => { add(p, qty); go('/cart'); }}><Icon name="cart" /> {copy('mock.common.addToCart')}</button>
          <button className="btn2" aria-label={copy('mock.quote.forProduct', { name: p.name })}
            onClick={() => onQuote && onQuote([{ sku: p.id, name: p.name, quantity: qty }])}>{copy('mock.common.requestQuote')}</button>
        </div>
        {!valid && <div className="ms-err">{copy('mock.common.quantityRange', { min: rule.min, max: rule.max, step: rule.step })}</div>}
        {(rule.min > 1 || rule.step > 1) && valid && <div className="ms-uom">{copy('mock.common.quantityRule', { min: rule.min, step: rule.step })}</div>}
      </>)}
      {(p.price == null || p.stock === 0) && <button className="btn2" aria-label={copy('mock.quote.forProduct', { name: p.name })}
        onClick={() => onQuote && onQuote([{ sku: p.id, name: p.name, quantity: qty }])}>{copy('mock.common.requestQuote')}</button>}
    </section></div></>);
}

// Honest quote request: a panel with the product/cart context, then a
// recorded-request confirmation. It never routes to checkout and
// never creates an order. Labels all come from the ui-copy register.
function QuotePanel({ items = [], user, onClose }) {
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '', notes: '' });
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const set = (k) => (e) => setForm((prev) => ({ ...prev, [k]: e.target.value }));
  const itemList = (<><h2>{copy('mock.quote.itemsLabel')}</h2>
    <ul>{items.map((i) => <li key={i.sku}>{copy('mock.quote.itemLine', i)}</li>)}</ul></>);
  if (!items.length) return (<section className="ms-panel ms-form">
    <h1 id="mock-site-page-title" tabIndex={-1}>{copy('mock.quote.title')}</h1>
    <p role="status">{copy('mock.quote.empty')}</p>
    <button type="button" className="btn" onClick={onClose}>{copy('mock.quote.back')}</button></section>);
  if (sent) return (<section className="ms-panel ms-form">
    <h1 id="mock-site-page-title" tabIndex={-1}><Icon name="check" size={20} /> {copy('mock.quote.sentTitle')}</h1>
    <p role="status">{copy('mock.quote.sentBody', { email: form.email })}</p>
    {itemList}
    <button type="button" className="btn" onClick={onClose}>{copy('mock.quote.back')}</button></section>);
  const submit = (e) => {
    e.preventDefault();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) {
      setError(copy('mock.common.validEmail'));
      requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.focus());
      return;
    }
    setError(''); setSent(true);
  };
  return (<section className="ms-panel ms-form">
    <h1 id="mock-site-page-title" tabIndex={-1}>{copy('mock.quote.title')}</h1>
    <p>{copy('mock.quote.intro')}</p>
    {itemList}
    <form onSubmit={submit} noValidate>
      <Field label={copy('mock.common.fullName')} value={form.name} onChange={set('name')} autoComplete="name" />
      <Field label={copy('mock.common.emailAddress')} type="email" value={form.email} onChange={set('email')}
        autoComplete="email" error={error} />
      <div className="ms-field"><label htmlFor="quote-notes">{copy('mock.quote.notes')}</label>
        <textarea id="quote-notes" rows={3} value={form.notes} onChange={set('notes')} /></div>
      <button className="btn">{copy('mock.quote.submit')}</button>{' '}
      <button type="button" className="btn2" onClick={onClose}>{copy('mock.common.cancel')}</button>
    </form></section>);
}

function Checkout({ cart, totals, go, user, existingOrders = [], onPlace }) {
  const [form, setForm] = useState({ name: checkoutFx.deliveryAddress.name, email: user?.email || '',
    street: checkoutFx.deliveryAddress.street, city: checkoutFx.deliveryAddress.city,
    region: checkoutFx.deliveryAddress.region, postalCode: checkoutFx.deliveryAddress.postalCode,
    po: '', method: checkoutFx.deliveryMethodId });
  const [errors, setErrors] = useState({});
  const [focusFirstError, setFocusFirstError] = useState(0);
  // Focus the first invalid field only after React commits the new
  // errors (aria-invalid) — querying in the submit handler runs before
  // that commit and focus stays on the button (H5). Dep is the submit
  // counter only, so later blur validation never steals focus.
  useEffect(() => {
    if (!focusFirstError) return undefined;
    const raf = requestAnimationFrame(() => {
      const first = document.querySelector('[aria-invalid="true"]');
      if (first) { first.scrollIntoView({ block: 'center' }); first.focus(); }
    });
    return () => cancelAnimationFrame(raf);
  }, [focusFirstError]);
  const [billingSame, setBillingSame] = useState(true); // Baymard: billing same as shipping by default
  const [placing, setPlacing] = useState(false);
  // 600ms simulated processing must not fire after leaving checkout:
  // cancel the pending place-order timer on unmount.
  const placeTimer = useRef(null);
  useEffect(() => () => {
    if (placeTimer.current) clearTimeout(placeTimer.current);
    placeTimer.current = null;
  }, []);
  const shipFee = checkoutFx.availableDeliveryMethods.find((m) => m.id === form.method)?.shippingFee || 0;
  const set = (k) => (e) => setForm((prev) => ({ ...prev, [k]: e.target.value }));
  const blurCheck = (k, msg) => (e) => setErrors((er) => ({ ...er,
    [k]: k === 'email' ? (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e.target.value) ? '' : copy('mock.common.validEmail'))
      : (e.target.value ? '' : msg) })); // Baymard: validate on blur
  if (!cart.length) return (<section className="ms-panel ms-form">
    <h1 id="mock-site-page-title" tabIndex={-1}>{copy('mock.common.checkout')}</h1><p>{copy('mock.common.cartEmpty')}</p>
    <a className="btn" href={routeHref('/category')}>{copy('mock.common.browseCatalog')}</a></section>);
  const place = (e) => {
    e.preventDefault();
    const er = {};
    if (!form.name) er.name = copy('mock.common.required');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) er.email = copy('mock.common.validEmail');
    if (!form.street) er.street = copy('mock.common.required');
    if (!form.city) er.city = copy('mock.common.required');
    if (!form.postalCode) er.postalCode = copy('mock.common.required');
    setErrors(er);
    if (Object.keys(er).length) { // Baymard: scroll/focus first error, never clear input
      setFocusFirstError((n) => n + 1); // effect focuses after aria-invalid commits
      return; }
    if (placeTimer.current !== null) return;
    setPlacing(true);
    // Identity must be unused across every fixture group (summaries,
    // detail, checkout) and orders already placed this session, so a
    // second order never duplicates the first newly placed one.
    const identity = nextOrderIdentity([
      ordersBff.fixtures.flatMap((fx) => fx.orderSummaries || []),
      orderDetailBff.fixtures, checkoutBff.fixtures, existingOrders]);
    placeTimer.current = setTimeout(() => {
      placeTimer.current = null;
      onPlace({ ...identity,
        orderedDate: new Date().toISOString().slice(0, 10), status: copy('mock.order.statusProcessing'),
        items: cart.map((l) => { const p = bySku(l.sku); return { sku: l.sku, productName: p.name,
          quantity: l.quantity, unitPrice: p.price, totalPrice: Math.round(p.price * l.quantity * 100) / 100 }; }),
        subtotal: totals.subtotal, discountTotal: totals.disc, shippingTotal: shipFee, taxTotal: totals.tax,
        paymentMethodLabel: checkoutFx.paymentMethodLabel, poNumber: form.po,
        grandTotalAmount: Math.round((totals.total - (totals.shipping || 0) + shipFee) * 100) / 100,
        currencyIsoCode: PRODUCTS[0].currency, receiptEmail: form.email });
    }, 600);
  };
  return (<><h1 id="mock-site-page-title" tabIndex={-1}>{copy('mock.common.checkout')}</h1>
    {!user && <p className="ms-guest-note">{copy('mock.checkout.guestNote')} <a href={routeHref('/login')}>{copy('mock.common.signIn')}</a> {copy('mock.checkout.signInFaster')}</p>}
    <div className="ms-steps">{[copy('mock.checkout.stepShippingAddress'), copy('mock.checkout.stepShippingMethod'), copy('mock.checkout.stepPayment'), copy('mock.checkout.stepReview')]
      .map((s, i) => <span key={s} className={i === 3 ? 'on' : ''}>{s}</span>)}</div>
    <form onSubmit={place}><div className="ms-cols"><section className="ms-panel">
      <h2>{copy('mock.checkout.stepShippingAddress')}</h2>
      <Field label={copy('mock.common.fullName')} value={form.name} onChange={set('name')} onBlur={blurCheck('name', copy('mock.common.required'))} error={errors.name} />
      <Field label={copy('mock.common.emailAddress')} type="email" value={form.email} onChange={set('email')} onBlur={blurCheck('email', copy('mock.common.required'))} error={errors.email} />
      <Field label={copy('mock.common.streetAddress')} value={form.street} onChange={set('street')} onBlur={blurCheck('street', copy('mock.common.required'))} error={errors.street} />
      <Field label={copy('mock.common.city')} value={form.city} onChange={set('city')} onBlur={blurCheck('city', copy('mock.common.required'))} error={errors.city} />
      <Field label={copy('mock.common.stateProvince')} value={form.region} onChange={set('region')} />
      <Field label={copy('mock.common.postalCode')} value={form.postalCode} onChange={set('postalCode')} onBlur={blurCheck('postalCode', copy('mock.common.required'))} error={errors.postalCode} />
      <h2>{copy('mock.checkout.stepShippingMethod')}</h2>
      {checkoutFx.availableDeliveryMethods.map((m) => (
        <div className="ms-check" key={m.id}><label>
          <input type="radio" name="method" checked={form.method === m.id}
            onChange={() => setForm((prev) => ({ ...prev, method: m.id }))} />
          {m.name} {copy('mock.checkout.businessDays', { days: m.estimatedTransitDays })}</label>
          <span>{m.shippingFee ? money(m.shippingFee) : copy('mock.common.free')}</span></div>))}
      <h2>{copy('mock.checkout.billingAddress')}</h2>
      <div className="ms-check"><label>
        <input type="checkbox" checked={billingSame} onChange={(e) => setBillingSame(e.target.checked)} />
        {copy('mock.checkout.billingSame')}</label></div>
      {!billingSame && <Field label={copy('mock.checkout.billingStreet')} value={form.billingStreet || ''}
        onChange={set('billingStreet')} />}
      <h2>{copy('mock.checkout.stepPayment')}</h2><p>{checkoutFx.paymentMethodLabel}</p>
      <Field label={copy('mock.checkout.poOptional')} value={form.po} maxLength={80} onChange={set('po')} />
    </section>
    <aside className="ms-panel"><h2>{copy('mock.checkout.stepReview')}</h2>
      <OrderSummary rows={[
        ...cart.map((l) => { const p = bySku(l.sku); return { label: `${p.name} × ${l.quantity}`, value: p.price * l.quantity }; }),
        { label: copy('mock.common.subtotalCount', { count: cart.reduce((n, l) => n + l.quantity, 0), unit: copy(cart.reduce((n, l) => n + l.quantity, 0) === 1 ? 'mock.common.item' : 'mock.common.items') }), value: totals.subtotal },
        ...(totals.disc > 0 ? [{ label: copy('mock.common.promotion'), value: totals.disc, negative: true }] : []),
        { label: copy('mock.common.shipping'), value: shipFee || copy('mock.common.free') },
        { label: copy('mock.common.tax'), value: totals.tax },
        { label: copy('mock.common.total'), value: totals.total - (totals.shipping || 0) + shipFee, grand: true },
      ]} />
      <button className="btn ms-btn-block ms-btn-block--mt12" disabled={placing}>
        {placing ? checkoutFx.pendingMessage : copy('mock.checkout.placeOrder')}</button>
    </aside></div></form></>);
}

function AuthPage({ kind, go, setUser, setNotice }) {
  // Persona comes from the profile fixture, never literals in code
  // (Grok PR28 M2; REG-HARD-007 guards email literals).
  const persona = profileBff.fixtures[0];
  const [email, setEmail] = useState(String(persona.email || '').replace(' at ', '@'));
  const [pw, setPw] = useState('');
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const titles = { login: copy('mock.common.signIn'), register: copy('mock.auth.createAccount'), forgot: copy('mock.auth.forgotPassword'), 'change-password': copy('mock.auth.changePassword') };
  const submit = (e) => {
    e.preventDefault();
    if (kind !== 'change-password' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return setErr(copy('mock.auth.validEmail'));
    if (kind !== 'forgot' && pw.length < 8) return setErr(copy('mock.auth.passwordMin'));
    if (kind === 'forgot') { setNotice(copy('mock.auth.resetSent')); return go('/login'); }
    if (kind === 'change-password') { setNotice(copy('mock.auth.passwordChanged')); return go('/profile'); }
    setUser({ name: name || `${persona.firstName} ${persona.lastName}`, email });
    setNotice(kind === 'register' ? copy('mock.auth.accountCreated') : copy('mock.auth.welcomeBack'));
    go('/');
  };
  return (<section className="ms-panel ms-form"><h1 id="mock-site-page-title" tabIndex={-1}>{titles[kind]}</h1>
    {err && <div className="ms-alert" role="alert"><Icon name="alert" /> {err}</div>}
    <form onSubmit={submit}>
      {kind === 'register' && <Field label={copy('mock.common.fullName')} value={name} onChange={(e) => setName(e.target.value)} />}
      {kind !== 'change-password' && <Field label={copy('mock.common.emailAddress')} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />}
      {kind !== 'forgot' && <Field label={kind === 'change-password' ? copy('mock.auth.newPassword') : copy('mock.common.password')}
        type="password" value={pw} onChange={(e) => setPw(e.target.value)} />}
      <button className="btn ms-btn-block">
        {{ login: copy('mock.common.signIn'), register: copy('mock.auth.createAccount'), forgot: copy('mock.auth.sendResetLink'), 'change-password': copy('mock.auth.changePassword') }[kind]}</button>
    </form>
    <p>{kind === 'login' && <><a href={routeHref('/forgot-password')}>{copy('mock.auth.forgotPasswordLink')}</a> · <a href={routeHref('/register')}>{copy('mock.auth.createAccount')}</a></>}
       {kind === 'register' && <a href={routeHref('/login')}>{copy('mock.auth.alreadyAccount')}</a>}</p>
    <p>{copy('mock.auth.guestAvailable')}</p></section>);
}

function ProfilePage({ profile, setProfile, setNotice }) {
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState(profile);
  const set = (k) => (e) => setForm((prev) => ({ ...prev, [k]: e.target.value }));
  const blurCheck = (k, msg) => (e) => setErrors((er) => ({ ...er,
    [k]: k === 'email' ? (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e.target.value) ? '' : copy('mock.common.validEmail'))
      : (e.target.value ? '' : msg) })); // Baymard: validate on blur
  return (<section className="ms-panel ms-form"><h1 id="mock-site-page-title" tabIndex={-1}>{copy('mock.common.profile')}</h1>
    <p><strong>{profile.accountName}</strong></p>
    {!edit ? (<><p>{profile.firstName} {profile.lastName}</p><p>{profile.email}</p><p>{profile.phoneNumber}</p>
      <button className="btn" onClick={() => { setForm(profile); setEdit(true); }}><Icon name="user" /> {copy('mock.profile.edit')}</button>{' '}
      <a className="btn2" href={routeHref('/addresses')}>{copy('mock.common.savedAddresses')}</a>{' '}
      <a className="btn2" href={routeHref('/change-password')}>{copy('mock.auth.changePassword')}</a></>)
    : (<form onSubmit={(e) => { e.preventDefault(); setProfile(form); setEdit(false); setNotice(copy('mock.profile.updated')); }}>
        <Field label={copy('mock.common.firstName')} value={form.firstName} onChange={set('firstName')} />
        <Field label={copy('mock.common.lastName')} value={form.lastName} onChange={set('lastName')} />
        <Field label={copy('mock.common.emailAddress')} type="email" value={form.email} onChange={set('email')} />
        <Field label={copy('mock.common.phoneNumber')} value={form.phoneNumber} onChange={set('phoneNumber')} />
        <button className="btn">{copy('mock.common.saveChanges')}</button>{' '}
        <button type="button" className="btn2" onClick={() => setEdit(false)}>{copy('mock.common.cancel')}</button></form>)}
  </section>);
}

function AddressesPage({ addresses, setAddresses, go, setNotice }) {
  const [confirm, setConfirm] = useState(null);
  return (<><h1 id="mock-site-page-title" tabIndex={-1}>{copy('mock.common.savedAddresses')}</h1>
    <p><a className="btn" href={routeHref('/address-form')}>{copy('mock.address.add')}</a></p>
    {!addresses.length && <div className="ms-panel">{copy('mock.address.none')}</div>}
    <div className="ms-grid2">{addresses.map((a) => (
      <article className="ms-card" key={a.addressId}>
        <strong>{a.name}</strong>{a.isDefault && <span className="ms-badge"><Icon name="check" /> {copy('mock.address.defaultType', { type: a.addressType || copy('mock.common.shipping') })}</span>}
        <span>{a.companyName}</span><span>{a.street}</span>
        <span>{a.city}, {a.region} {a.postalCode}, {a.country}</span>
        <div className="ms-foot">
          <button className="btn2" onClick={() => { setAddresses((prev) => prev.map((x) =>
            ({ ...x, isDefault: x.addressId === a.addressId }))); setNotice(copy('mock.address.defaultUpdated')); }}>{copy('mock.address.makeDefault')}</button>
          {confirm === a.addressId
            ? <button className="btn" onClick={() => { setAddresses((prev) => prev.filter((x) => x.addressId !== a.addressId));
                setConfirm(null); setNotice(copy('mock.address.deleted')); }}>{copy('mock.address.confirmDelete')}</button>
            : <button className="btn2" onClick={() => setConfirm(a.addressId)}>{copy('mock.address.delete')}</button>}
        </div></article>))}</div></>);
}

function AddressForm({ go, onSave }) {
  const [f, setF] = useState({ name: '', companyName: '', street: '', city: '', region: '', postalCode: '', country: 'US', addressType: 'Shipping' });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF((prev) => ({ ...prev, [k]: e.target.value }));
  return (<section className="ms-panel ms-form"><h1 id="mock-site-page-title" tabIndex={-1}>{copy('mock.address.add')}</h1>
    {err && <div className="ms-alert" role="alert"><Icon name="alert" /> {err}</div>}
    <form onSubmit={(e) => { e.preventDefault();
      if (!f.name || !f.street || !f.city || !f.postalCode) return setErr(copy('mock.address.completeRequired'));
      onSave({ ...f, addressId: `ADR-${Date.now()}`, isDefault: false }); }}>
      <Field label={copy('mock.address.name')} value={f.name} onChange={set('name')} />
      <Field label={copy('mock.address.companyName')} value={f.companyName} onChange={set('companyName')} />
      <Field label={copy('mock.common.streetAddress')} value={f.street} onChange={set('street')} />
      <Field label={copy('mock.common.city')} value={f.city} onChange={set('city')} />
      <Field label={copy('mock.common.stateProvince')} value={f.region} onChange={set('region')} />
      <Field label={copy('mock.common.postalCode')} value={f.postalCode} onChange={set('postalCode')} />
      <div className="ms-field"><label htmlFor="addr-type">{copy('mock.address.type')}</label>
        <select id="addr-type" value={f.addressType} onChange={set('addressType')}>
          <option value="Shipping">{copy('mock.common.shipping')}</option><option value="Billing">{copy('mock.address.billing')}</option></select></div>
      <button className="btn">{copy('mock.address.save')}</button>{' '}
      <button type="button" className="btn2" onClick={() => go('/addresses')}>{copy('mock.common.cancel')}</button>
    </form></section>);
}

export { Card as ProductCard, Filters, Listing, Field, App as StorefrontJourneyApp,
  ProductPage, Checkout, QuotePanel, AuthPage, ProfilePage, AddressesPage, AddressForm };
export const journeyProducts = PRODUCTS;
export const journeyFixtures = { home, checkoutFx, profile: profileBff.fixtures[0] };
