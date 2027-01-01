import React, { useEffect, useMemo, useState } from 'react';
import { ProductImage } from './ProductImage.jsx';
import { Icon, IconSprite } from './Icon.jsx';
import { StockBadge, stockState } from './StockBadge.jsx';
import { QtyStepper, qtyValid } from './QtyStepper.jsx';
import { normalizeHashPath, routeHref } from '../lib/mock-store-router.js';
import { resolveMockSiteRoute, buildMockSiteNavItems } from '../mock-site-config.js';
import { buildSeo, applySeoHead } from '../lib/seo.js';
import { copy } from '../lib/ui-copy.js';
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
const money = (v) => v == null ? copy('mock.common.priceOnRequest') : `$${Number(v).toFixed(2)}`;
const bySku = (sku) => PRODUCTS.find((p) => p.id === sku);
function Card({ p, add, go, variant = 'journey', priority = false }) {
  const rule = p.quantityRule || { min: 1, max: 100, step: 1 };
  const [qty, setQty] = useState(rule.min);
  if (variant === 'slice') return <SliceCard p={p} add={add} />;
  const available = p.price != null && p.stock > 0;
  return (<article className="ms-card"><StockBadge product={p} />
    <a href={routeHref(`/product/${p.id}`)} aria-label={p.name}><ProductImage product={p} className="ms-img" priority={priority} /></a>
    <div className="ms-sku">{p.id}</div>
    <a className="ms-title" href={routeHref(`/product/${p.id}`)}>{p.name}</a>
    <div>{p.brand} · {p.rating ? <><Icon name="star" /> {p.rating} {copy('mock.common.reviews', { count: p.reviews })}</> : copy('mock.common.noRatings')}</div>
    <div><span className="ms-price">{money(p.price)}</span> <span className="ms-uom">/ {p.uom}</span></div>
    <div className="ms-foot ms-buy-row">
      {p.price == null ? <button className="btn2 ms-add" onClick={() => go('/checkout')}>{copy('mock.common.requestQuote')}</button>
        : !available ? <button className="btn ms-add" disabled>{copy('mock.common.outOfStock')}</button>
        : <><QtyStepper p={p} qty={qty} setQty={setQty} rule={rule} size="ms-stepper--buy" />
            <button className="btn ms-add" disabled={!qtyValid(qty, rule)} onClick={() => add(p, qty)}><Icon name="cart" /> {copy('mock.common.addToCart')}</button></>}
    </div></article>);
}


// Slice presentation of the SAME ProductCard (CMP-137): Storybook slice
// preview classes/data-testid, shared badge/stepper/labels, no second card.
function SliceCard({ p, add }) {
  const state = stockState(p);
  const rule = p.quantityRule || { min: 1, max: 100, step: 1 };
  const [qty, setQty] = useState(rule.min);
  return (
    <article className="slice-product" data-testid="slice-product-card" data-state={state}>
      <div className="slice-product-media">
        <ProductImage product={p} />
        <StockBadge product={p} className="slice-product-badge" />
      </div>
      <p className="slice-product-sku">{p.id}</p>
      <h2 className="slice-product-title">{p.name}</h2>
      <p className="slice-product-meta">{p.brand} · {p.rating ? <><Icon name="star" /> {p.rating} {copy('mock.common.reviews', { count: p.reviews })}</> : copy('storybook.card.noReviews')}</p>
      <p className="slice-product-price"><strong>{money(p.price)}</strong>{p.listPrice ? <> <s>{money(p.listPrice)}</s></> : null} <span>/ {p.uom}</span></p>
      <p className="slice-product-stock">{p.stock > 0 ? copy('storybook.card.inStockCount', { count: p.stock.toLocaleString() }) : copy('mock.common.outOfStock')}</p>
      <div className="slice-product-footer">
        {state === 'available' && <QtyStepper p={p} qty={qty} setQty={setQty} rule={rule} className="slice-stepper" />}
        <button type="button" disabled={state === 'out-of-stock' || (state === 'available' && !qtyValid(qty, rule))}
          onClick={() => add && add(p, qty)}
          className={`btn slice-product-action${state === 'available' ? ' btn-primary' : ' btn-secondary'}`}>
          {state === 'price-on-request' ? copy('mock.common.requestQuote') : state === 'out-of-stock' ? copy('mock.common.outOfStock') : <><Icon name="cart" /> {copy('mock.common.addToCart')}</>}
        </button>
      </div>
    </article>);
}

function Filters({ cats, brands, sel, setSel, variant = 'journey', facets = null, products = PRODUCTS, initialSel = null }) {
  const [open, setOpen] = useState(false);
  if (variant === 'slice') return <FiltersSliceVariant facets={facets} products={products} initialSel={initialSel} />;
  const group = (title, vals, key) => (
    <fieldset><legend>{title}</legend>{vals.map(([v, n]) => (
      <div className="ms-check" key={v}><label>
        <input type="checkbox" checked={sel[key].includes(v)} onChange={(e) =>
          setSel({ ...sel, [key]: e.target.checked ? [...sel[key], v] : sel[key].filter((x) => x !== v) })} />{v}
      </label><span>{n}</span></div>))}</fieldset>);
  const count = (k, v) => products.filter((p) => p[k] === v).length;
  const applied = sel.category.length + sel.brand.length;
  return (<><button type="button" className="btn2 ms-filters-toggle" aria-expanded={open}
      onClick={() => setOpen(!open)}><Icon name="filter" /> {copy('mock.common.filters')}{applied ? ` (${applied})` : ''}</button>
    <aside className={`ms-panel ms-filters${open ? ' ms-filters--open' : ''}`} aria-label={copy('mock.common.filters')}><h2><Icon name="filter" /> {copy('mock.common.filters')}</h2>
    {group(copy('mock.common.category'), cats.map((c) => [c, count('category', c)]), 'category')}
    {group(copy('mock.common.brand'), brands.map((b) => [b, count('brand', b)]), 'brand')}
    <button className="btn2" onClick={() => setSel({ category: [], brand: [] })}>{copy('mock.common.clearAll')}</button></aside></>);
}


// Slice presentation of the SAME Filters (CMP-138) with price facet.
function FiltersSliceVariant({ facets, products, initialSel }) {
  const [selected, setSelected] = useState(initialSel || { category: [facets.category[0]], brand: [], price: facets.price[1] });
  const countBy = (fn) => products.reduce((acc, prod) => { const k = fn(prod); if (k) acc[k] = (acc[k] || 0) + 1; return acc; }, {});
  const counts = {
    category: countBy((prod) => prod.category.split(' /')[0]),
    brand: countBy((prod) => prod.brand),
    price: countBy((prod) => prod.price == null ? null : prod.price < 10 ? facets.price[0] : prod.price <= 25 ? facets.price[1] : facets.price[2]),
  };
  const toggle = (group, value) => setSelected((current) => ({
    ...current,
    [group]: current[group].includes(value) ? current[group].filter((item) => item !== value) : [...current[group], value],
  }));
  const clearAll = () => setSelected({ category: [], brand: [], price: '' });
  const hasSelection = selected.category.length > 0 || selected.brand.length > 0 || selected.price !== '';
  return (
    <form className="slice-filters" data-testid="slice-filters" aria-label={copy('storybook.filters.productFilters')} onSubmit={(event) => event.preventDefault()}>
      {['category', 'brand'].map((group) => (
        <fieldset key={group} className="slice-filter-group">
          <legend>{copy(group === 'category' ? 'mock.common.category' : 'mock.common.brand')}</legend>
          {facets[group].map((value) => (
            <label key={value} className="slice-filter-option">
              <span><input type="checkbox" name={group} value={value} checked={selected[group].includes(value)} onChange={() => toggle(group, value)} />{' '}{value}</span>
              <span className="slice-filter-count" aria-label={copy('mock.common.productsCount', { count: counts[group][value] || 0 })}>{counts[group][value] || 0}</span>
            </label>
          ))}
        </fieldset>
      ))}
      <fieldset className="slice-filter-group">
        <legend>{copy('storybook.filters.price')}</legend>
        {facets.price.map((value) => (
          <label key={value} className="slice-filter-option">
            <span><input type="radio" name="price" value={value} checked={selected.price === value} onChange={() => setSelected((current) => ({ ...current, price: value }))} />{' '}{value}</span>
            <span className="slice-filter-count" aria-label={copy('mock.common.productsCount', { count: counts.price[value] || 0 })}>{counts.price[value] || 0}</span>
          </label>
        ))}
      </fieldset>
      {hasSelection && (
        <div className="slice-filter-chips" aria-label={copy('mock.common.appliedFilters')}>
          {[...selected.category, ...selected.brand, ...(selected.price ? [selected.price] : [])].map((value) => (
            <button type="button" key={value} className="slice-filter-chip" aria-label={copy('mock.common.removeFilter', { value })}
              onClick={() => setSelected((current) => ({
                category: current.category.filter((item) => item !== value),
                brand: current.brand.filter((item) => item !== value),
                price: current.price === value ? '' : current.price,
              }))}>{value} <Icon name="close" /></button>
          ))}
        </div>
      )}
      <button type="button" className="slice-filter-clear" onClick={clearAll} disabled={!hasSelection}>{copy('mock.common.clearAllFilters')}</button>
    </form>
  );
}

function Listing({ title, items, add, go, sort, setSort }) {
  const [sel, setSel] = useState({ category: [], brand: [] });
  const cats = [...new Set(PRODUCTS.map((p) => p.category))];
  const brands = [...new Set(PRODUCTS.map((p) => p.brand))];
  let list = items.filter((p) => (!sel.category.length || sel.category.includes(p.category))
    && (!sel.brand.length || sel.brand.includes(p.brand)));
  if (sort === 'priceAsc') list = [...list].sort((a, b) => (a.price ?? 1e9) - (b.price ?? 1e9));
  if (sort === 'priceDesc') list = [...list].sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
  return (<><h1 id="mock-site-page-title" tabIndex={-1}>{title}</h1>
    <div className="ms-layout"><Filters cats={cats} brands={brands} sel={sel} setSel={setSel} />
      <section><div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
        <span>{copy('mock.common.productsCount', { count: list.length })}</span>
        <label><Icon name="sort" /> {copy('mock.common.sortBy')} <select aria-label={copy('mock.common.sortBy')} value={sort} onChange={(e) => setSort(e.target.value)}>
          {searchFx.sortOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select></label></div>
        {(sel.category.length > 0 || sel.brand.length > 0) && (
          <div className="ms-chips" aria-label={copy('mock.common.appliedFilters')}>
            {['category', 'brand'].flatMap((key) => sel[key].map((v) => (
              <button type="button" key={`${key}-${v}`} className="ms-chip"
                aria-label={copy('mock.common.removeFilter', { value: v })}
                onClick={() => setSel({ ...sel, [key]: sel[key].filter((x) => x !== v) })}>
                {v} <Icon name="close" /></button>)))}
            <button type="button" className="ms-chip-clear" aria-label={copy('mock.common.clearAllFilters')}
              onClick={() => setSel({ category: [], brand: [] })}>{copy('mock.common.clearAll')}</button>
          </div>)}
        {list.length ? <div className="ms-grid2">{list.map((p) => <Card key={p.id} p={p} add={add} go={go} />)}</div>
          : <div className="ms-panel"><p>{searchFx.noResultsMessage}</p>
            <p>{copy('mock.common.noResultsHelp')}</p>
            <p>{cats.map((c) => <span key={c}><a href={routeHref('/category')}>{c}</a>{' · '}</span>)}
              <a href={routeHref('/category')}>{copy('mock.common.browseCatalog')}</a></p>
            <button className="btn2" onClick={() => setSel({ category: [], brand: [] })}>{copy('mock.common.clearFilters')}</button></div>}
      </section></div></>);
}

function Field({ label, error, ...props }) {
  const id = `f-${label.replace(/\W+/g, '-').toLowerCase()}`;
  return (<div className="ms-field"><label htmlFor={id}>{label}</label>
    <input id={id} aria-invalid={!!error} {...props} />{error && <div className="ms-err">{error}</div>}</div>);
}

function App() {
  const [path, setPath] = useState(() => normalizeHashPath(window.location.hash));
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('relevance');
  const [cart, setCart] = useState(slice.cart.lines.map(({ sku, quantity }) => ({ sku, quantity })));
  const [coupon, setCoupon] = useState('');
  const [couponOpen, setCouponOpen] = useState(false); // Baymard: coupon collapsed by default
  const [discount, setDiscount] = useState(0);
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
  const [removed, setRemoved] = useState(null); // Baymard Undo: {line,index,name}
  const route = resolveMockSiteRoute(path, cart.reduce((n, l) => n + l.quantity, 0));
  const go = (p) => { window.location.hash = routeHref(p); };
  useEffect(() => {
    const on = () => { setPath(normalizeHashPath(window.location.hash)); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    if (!window.location.hash) window.location.hash = routeHref('/');
    return () => window.removeEventListener('hashchange', on);
  }, []);
  // Site-wide SEO head from seo-metadata.csv register (all screens).
  useEffect(() => applySeoHead(buildSeo({ screenId: route.screenId, stateId: route.stateId,
    products: route.param && bySku(route.param) ? [bySku(route.param), ...PRODUCTS] : PRODUCTS })),
  [route.screenId, route.stateId, route.param]);
  const add = (p, qty = 1) => {
    setCart((c) => c.some((l) => l.sku === p.id)
      ? c.map((l) => l.sku === p.id ? { ...l, quantity: l.quantity + qty } : l)
      : [...c, { sku: p.id, quantity: qty }]);
    setNotice(copy('mock.common.addedToCart', { name: p.name }));
  };
  const removeLine = (sku, restoreQty) => {
    const index = cart.findIndex((x) => x.sku === sku);
    if (index < 0) return;
    const line = restoreQty ? { ...cart[index], quantity: restoreQty } : cart[index];
    setRemoved({ line, index, name: bySku(sku)?.name || sku });
    setCart(cart.filter((x) => x.sku !== sku));
  };
  const undoRemove = () => {
    if (!removed) return;
    const next = [...cart]; next.splice(Math.min(removed.index, next.length), 0, removed.line);
    setCart(next); setRemoved(null);
  };
  const totals = useMemo(() => {
    const subtotal = cart.reduce((n, l) => n + (bySku(l.sku)?.price || 0) * l.quantity, 0);
    const disc = discount ? subtotal * 0.1 : 0;
    const tax = (subtotal - disc) * 0.08;
    return { subtotal, disc, tax, total: subtotal - disc + tax };
  }, [cart, discount]);
  const count = cart.reduce((n, l) => n + l.quantity, 0);

  let body = null;
  if (route.key === 'home') body = (<>
    <section className="ms-hero"><h1 id="mock-site-page-title" tabIndex={-1}>{home.hero.headline}</h1>
      <p>{home.hero.subcopy}</p>
      <a className="btn" href={routeHref('/category')}>{home.primaryCtaLabel}</a>{' '}
      {home.showQuickOrderLink && <a className="btn2" href={routeHref('/search')}>{copy('mock.common.quickOrder')}</a>}</section>
    <h2>{home.labels.shopByCategory}</h2>
    <div className="ms-grid">{home.productCategories.map((c) => (
      <a key={c.id} className="ms-card ms-category-card" href={routeHref('/category')}>
        <span className="ms-title ms-category-name">{c.name}</span>
        <span className="ms-category-count">{copy('mock.common.productsCount', { count: c.productCount })}</span></a>))}</div>
    <h2>{copy('mock.common.featuredProducts')}</h2>
    <div className="ms-grid">{PRODUCTS.slice(0, 4).map((p, i) => <Card key={p.id} p={p} add={add} go={go} priority={i === 0} />)}</div></>);

  else if (route.key === 'category') body =
    <Listing title={copy('mock.common.category')} items={PRODUCTS} add={add} go={go} sort={sort} setSort={setSort} />;

  else if (route.key === 'search') {
    const q = (new URLSearchParams(window.location.hash.split('?')[1] || '').get('q') || query).toLowerCase();
    const items = PRODUCTS.filter((p) => !q || `${p.name} ${p.brand} ${p.category} ${p.id}`.toLowerCase().includes(q));
    body = <Listing title={q ? copy('mock.common.searchResultsFor', { query: q }) : copy('mock.common.search')} items={items} add={add} go={go} sort={sort} setSort={setSort} />;
  }

  else if (route.key === 'product') body = <ProductPage sku={route.param || PRODUCTS[0].id} add={add} go={go} />;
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
                  setQty={(q) => (Number(q) <= 0 ? removeLine(l.sku, (p.quantityRule || { min: 1 }).min)
                    : setCart(cart.map((x) => x.sku === l.sku ? { ...x, quantity: Number(q) } : x)))} />
              </div></div>
            <div className="ms-line-side">
              <button className="ms-remove" title={copy('mock.common.remove')} aria-label={copy('mock.common.removeFromCart', { name: p.name })} onClick={() => removeLine(l.sku)}><Icon name="trash" size={20} /></button>
              <strong className="ms-line-total" aria-label={copy('mock.common.lineTotal', { total: money(p.price * l.quantity) })}>{money(p.price * l.quantity)}</strong>
            </div></div>); })}
      </section>
      <aside className="ms-rail"><section className="ms-panel"><h2>{copy('mock.common.orderSummary')}</h2>
        <div className="ms-tot"><span>{copy('mock.common.subtotalCount', { count, unit: copy(count === 1 ? 'mock.common.item' : 'mock.common.items') })}</span><span>{money(totals.subtotal)}</span></div>
        {totals.disc > 0 && <div className="ms-tot"><span>{copy('mock.common.promotionCoupon', { code: 'WELCOME10' })}</span><span>−{money(totals.disc)}</span></div>}
        <div className="ms-tot"><span>{copy('mock.common.shipping')}</span><span>{copy('mock.common.free')}</span></div>
        <div className="ms-tot"><span>{copy('mock.common.tax')}</span><span>{money(totals.tax)}</span></div>
        <div className="ms-tot grand"><span>{copy('mock.common.total')}</span><span>{money(totals.total)}</span></div>
        {!couponOpen && !discount
          ? <button type="button" className="ms-coupon-toggle" aria-expanded="false"
              onClick={() => setCouponOpen(true)}>{copy('mock.common.couponToggle')}</button>
          : <div className="ms-coupon-row">
          <input aria-label={copy('mock.common.couponCode')} placeholder={copy('mock.common.couponCode')} value={coupon}
            onChange={(e) => setCoupon(e.target.value)} style={{ flex: 1, padding: 9, border: '1px solid var(--color-line)', borderRadius: 4 }} />
          <button className="btn2" onClick={() => { setDiscount(coupon.trim().toUpperCase() === 'WELCOME10' ? 1 : 0);
            setNotice(coupon.trim().toUpperCase() === 'WELCOME10' ? copy('mock.common.couponApplied') : copy('mock.common.couponNotRecognized')); }}>{copy('mock.common.apply')}</button></div>}
        <button className="btn ms-checkout-btn" onClick={() => go('/checkout')}>{copy('mock.common.checkout')}</button>
        <button className="btn2" style={{ width: '100%', marginTop: 8 }} onClick={() => go('/checkout')}>{copy('mock.common.requestQuote')}</button>
      </section></aside></div>}</>);

  else if (route.key === 'checkout') body =
    <Checkout cart={cart} totals={totals} go={go} user={user} onPlace={(order) => {
      setOrders([order, ...orders]); setLastOrder(order); setCart([]); setDiscount(0); go('/confirmation'); }} />;
  else if (route.key === 'confirmation') {
    const o = lastOrder || checkoutBff.fixtures.find((f) => f.contractState === 'confirmed');
    body = (<section className="ms-panel ms-form"><h1 id="mock-site-page-title" tabIndex={-1}><Icon name="check" size={20} /> {copy('mock.common.orderConfirmed')}</h1>
      <p>{copy('mock.common.orderConfirmedBody')}</p>
      <p><strong>{copy('mock.common.orderNumberLabel')}</strong> {o.orderNumber || o.orderSummaryId}</p>
      <p><strong>{copy('mock.common.totalLabel')}</strong> {money(o.grandTotalAmount)}</p>
      <p>{copy('mock.common.receiptSent', { email: o.receiptEmail || user?.email || copy('mock.common.yourEmail') })}</p>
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
    <AddressForm go={go} onSave={(a) => { setAddresses([...addresses, a]); setNotice(copy('mock.address.saved')); go('/addresses'); }} />;
  else if (route.key === 'orders') body = (<>
    <h1 id="mock-site-page-title" tabIndex={-1}>{copy('mock.common.orderHistory')}</h1>
    <section className="ms-panel" style={{ padding: 0, overflowX: 'auto' }}>
      <table className="ms-table"><thead><tr><th>{copy('mock.common.orderHash')}</th><th>{copy('mock.common.orderDate')}</th><th>{copy('mock.common.status')}</th><th>{copy('mock.common.total')}</th><th></th></tr></thead>
      <tbody>{orders.map((o) => (<tr key={o.orderSummaryId}>
        <td><a href={routeHref(`/order/${o.orderSummaryId}`)}>{o.orderNumber}</a></td>
        <td>{o.orderedDate}</td><td>{o.status}</td><td>{money(o.grandTotalAmount)}</td>
        <td><a href={routeHref(`/order/${o.orderSummaryId}`)}>{copy('mock.common.viewDetails')} <Icon name="chevron" /></a></td></tr>))}</tbody></table>
    </section></>);
  else if (route.key === 'order') {
    const d = orderDetailBff.fixtures.find((f) => f.orderSummaryId === route.param) || orderDetailBff.fixtures[0];
    body = (<><h1 id="mock-site-page-title" tabIndex={-1}>{copy('mock.common.orderTitle', { number: d.orderNumber })}</h1>
      <div className="ms-cols"><section className="ms-panel">
        <p><strong>{copy('mock.common.statusLabel')}</strong> {d.status} · <strong>{copy('mock.common.orderDateLabel')}</strong> {d.orderedDate}</p>
        <p><strong>{copy('mock.common.paymentLabel')}</strong> {d.paymentMethodLabel} · <strong>{copy('mock.common.poNumberLabel')}</strong> {d.poNumber}</p>
        {d.shipments?.[0]?.trackingNumber && <p><strong>{copy('mock.common.trackingLabel')}</strong> {d.shipments[0].trackingNumber} ({d.shipments[0].carrier})</p>}
        <table className="ms-table"><thead><tr><th>{copy('mock.common.product')}</th><th>{copy('mock.common.qty')}</th><th>{copy('mock.common.unitPrice')}</th><th>{copy('mock.common.total')}</th></tr></thead>
        <tbody>{d.items.map((i) => (<tr key={i.sku}><td>{i.productName}<div className="ms-sku">{i.sku}</div></td>
          <td>{i.quantity}</td><td>{money(i.unitPrice)}</td><td>{money(i.totalPrice)}</td></tr>))}</tbody></table>
        <button className="btn" style={{ marginTop: 16 }} onClick={() => {
          d.items.forEach((i) => { const p = bySku(i.sku); if (p && p.price != null) add(p, i.quantity); });
          go('/cart'); }}>{copy('mock.common.reorder')}</button></section>
        <aside className="ms-panel"><h2>{copy('mock.common.orderSummary')}</h2>
          <div className="ms-tot"><span>{copy('mock.common.subtotal')}</span><span>{money(d.subtotal)}</span></div>
          <div className="ms-tot"><span>{copy('mock.common.discount')}</span><span>−{money(d.discountTotal)}</span></div>
          <div className="ms-tot"><span>{copy('mock.common.shipping')}</span><span>{money(d.shippingTotal)}</span></div>
          <div className="ms-tot"><span>{copy('mock.common.tax')}</span><span>{money(d.taxTotal)}</span></div>
          <div className="ms-tot grand"><span>{copy('mock.common.total')}</span><span>{money(d.grandTotalAmount)}</span></div>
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
        <button aria-label={copy('mock.common.dismiss')} style={{ float: 'right', border: 0, background: 'none', cursor: 'pointer' }}
          onClick={() => setNotice('')}><Icon name="close" /></button></div>}
      {body}
    </main>
    <footer className="ms-footer"><div className="ms-wrap">
      {copy('mock.common.sampleData')}</div></footer>
  </div>);
}

function ProductPage({ sku, add, go }) {
  const p = bySku(sku) || PRODUCTS[0];
  const rule = p.quantityRule || { min: 1, max: 100, step: 1 };
  const [qty, setQty] = useState(rule.min);
  const [img, setImg] = useState(0);
  const valid = qty >= rule.min && qty <= rule.max && (qty - rule.min) % rule.step === 0;
  const images = p.detailImageUrl
    ? [p, { ...p, imageUrl: p.detailImageUrl, imageAlt: p.detailImageAlt }] : [p];
  return (<><p className="ms-crumb"><a href={routeHref('/')}>{copy('mock.common.home')}</a> <Icon name="chevron" /> <a href={routeHref('/category')}>{p.category}</a> <Icon name="chevron" /> {p.name}</p>
    <div className="ms-pdp"><section>
      <ProductImage product={images[img]} className="ms-img" priority />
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
          <button className="btn2" onClick={() => go('/checkout')}>{copy('mock.common.requestQuote')}</button>
        </div>
        {!valid && <div className="ms-err">{copy('mock.common.quantityRange', { min: rule.min, max: rule.max, step: rule.step })}</div>}
        {(rule.min > 1 || rule.step > 1) && valid && <div className="ms-uom">{copy('mock.common.quantityRule', { min: rule.min, step: rule.step })}</div>}
      </>)}
      {(p.price == null || p.stock === 0) && <button className="btn2" onClick={() => go('/checkout')}>{copy('mock.common.requestQuote')}</button>}
    </section></div></>);
}

function Checkout({ cart, totals, go, user, onPlace }) {
  const [form, setForm] = useState({ name: checkoutFx.deliveryAddress.name, email: user?.email || '',
    street: checkoutFx.deliveryAddress.street, city: checkoutFx.deliveryAddress.city,
    region: checkoutFx.deliveryAddress.region, postalCode: checkoutFx.deliveryAddress.postalCode,
    po: '', method: checkoutFx.deliveryMethodId });
  const [errors, setErrors] = useState({});
  const [billingSame, setBillingSame] = useState(true); // Baymard: billing same as shipping by default
  const [placing, setPlacing] = useState(false);
  const shipFee = checkoutFx.availableDeliveryMethods.find((m) => m.id === form.method)?.shippingFee || 0;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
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
      const first = document.querySelector('[aria-invalid="true"]');
      if (first) { first.scrollIntoView({ block: 'center' }); first.focus(); }
      return; }
    setPlacing(true);
    const existing = ordersBff.fixtures.flatMap((fx) => fx.orderSummaries || []);
    const next = Math.max(...existing.map((o) => Number(o.orderSummaryId.split('-').pop()) || 0)) + 1;
    setTimeout(() => onPlace({ orderSummaryId: `ORD-${next}`, orderNumber: `ORD-${new Date().getFullYear()}-${next}`,
      orderedDate: new Date().toISOString().slice(0, 10), status: copy('mock.order.statusProcessing'),
      grandTotalAmount: Math.round((totals.total + shipFee) * 100) / 100,
      currencyIsoCode: PRODUCTS[0].currency, receiptEmail: form.email }), 600);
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
            onChange={() => setForm({ ...form, method: m.id })} />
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
      {cart.map((l) => { const p = bySku(l.sku); return (
        <div className="ms-tot" key={l.sku}><span>{p.name} × {l.quantity}</span><span>{money(p.price * l.quantity)}</span></div>); })}
      <div className="ms-tot"><span>{copy('mock.common.subtotalCount', { count: cart.reduce((n, l) => n + l.quantity, 0), unit: copy(cart.reduce((n, l) => n + l.quantity, 0) === 1 ? 'mock.common.item' : 'mock.common.items') })}</span><span>{money(totals.subtotal)}</span></div>
      {totals.disc > 0 && <div className="ms-tot"><span>{copy('mock.common.promotion')}</span><span>−{money(totals.disc)}</span></div>}
      <div className="ms-tot"><span>{copy('mock.common.shipping')}</span><span>{shipFee ? money(shipFee) : copy('mock.common.free')}</span></div>
      <div className="ms-tot"><span>{copy('mock.common.tax')}</span><span>{money(totals.tax)}</span></div>
      <div className="ms-tot grand"><span>{copy('mock.common.total')}</span><span>{money(totals.total + shipFee)}</span></div>
      <button className="btn" style={{ width: '100%', marginTop: 12 }} disabled={placing}>
        {placing ? checkoutFx.pendingMessage : copy('mock.checkout.placeOrder')}</button>
    </aside></div></form></>);
}

function AuthPage({ kind, go, setUser, setNotice }) {
  const [email, setEmail] = useState('jordan.ellis' + '@' + 'example.com');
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
    setUser({ name: name || 'Jordan Ellis', email });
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
      <button className="btn" style={{ width: '100%' }}>
        {{ login: copy('mock.common.signIn'), register: copy('mock.auth.createAccount'), forgot: copy('mock.auth.sendResetLink'), 'change-password': copy('mock.auth.changePassword') }[kind]}</button>
    </form>
    <p>{kind === 'login' && <><a href={routeHref('/forgot-password')}>{copy('mock.auth.forgotPasswordLink')}</a> · <a href={routeHref('/register')}>{copy('mock.auth.createAccount')}</a></>}
       {kind === 'register' && <a href={routeHref('/login')}>{copy('mock.auth.alreadyAccount')}</a>}</p>
    <p>{copy('mock.auth.guestAvailable')}</p></section>);
}

function ProfilePage({ profile, setProfile, setNotice }) {
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState(profile);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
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
          <button className="btn2" onClick={() => { setAddresses(addresses.map((x) =>
            ({ ...x, isDefault: x.addressId === a.addressId }))); setNotice(copy('mock.address.defaultUpdated')); }}>{copy('mock.address.makeDefault')}</button>
          {confirm === a.addressId
            ? <button className="btn" onClick={() => { setAddresses(addresses.filter((x) => x.addressId !== a.addressId));
                setConfirm(null); setNotice(copy('mock.address.deleted')); }}>{copy('mock.address.confirmDelete')}</button>
            : <button className="btn2" onClick={() => setConfirm(a.addressId)}>{copy('mock.address.delete')}</button>}
        </div></article>))}</div></>);
}

function AddressForm({ go, onSave }) {
  const [f, setF] = useState({ name: '', companyName: '', street: '', city: '', region: '', postalCode: '', country: 'US', addressType: 'Shipping' });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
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
  ProductPage, Checkout, AuthPage, ProfilePage, AddressesPage, AddressForm };
export const journeyProducts = PRODUCTS;
export const journeyFixtures = { home, checkoutFx, profile: profileBff.fixtures[0] };
