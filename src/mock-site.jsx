import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ProductImage } from './components/ProductImage.jsx';
import { Icon, IconSprite } from './components/Icon.jsx';
import { normalizeHashPath, routeHref } from './lib/mock-store-router.js';
import { resolveMockSiteRoute, buildMockSiteNavItems } from './mock-site-config.js';
import { buildSeo, applySeoHead } from './lib/seo.js';
import slice from '../fixtures/slice-products.json';
import homeBff from './data/mock-bff/home.json';
import searchBff from './data/mock-bff/search.json';
import checkoutBff from './data/mock-bff/checkout.json';
import ordersBff from './data/mock-bff/order-summaries.json';
import orderDetailBff from './data/mock-bff/order-detail.json';
import profileBff from './data/mock-bff/profile.json';
import addressesBff from './data/mock-bff/addresses.json';
import './styles/tokens.generated.css';
import './styles/spec-tokens.css';
import './styles/mock-site.css';

// Clickable mock: JSON in GitHub (src/data/mock-bff) mimics Salesforce
// Commerce Connect responses. No Salesforce backend, no security —
// swap the JSON adapter for the real API later, screens unchanged.
const PRODUCTS = slice.products;
const home = homeBff.fixtures[0];
const searchFx = searchBff.fixtures[0];
const checkoutFx = checkoutBff.fixtures[0];
const money = (v) => v == null ? 'Price on request' : `$${Number(v).toFixed(2)}`;
const bySku = (sku) => PRODUCTS.find((p) => p.id === sku);
const badge = (p) => p.price == null ? <span className="ms-badge req">Price on request</span>
  : p.stock === 0 ? <span className="ms-badge out">Out of stock</span>
  : <span className="ms-badge"><Icon name="check" /> In stock</span>;

// One elegant quantity control everywhere: segmented [-][editable qty][+],
// single border, same height as Add. No pill card, no shadow, no Remove
// here — Remove (trash) exists on the cart line only.
// Baymard cart rules: typing commits after 250ms debounce (typing "21"
// must not fire on "2"), focus auto-selects, "-" at minimum goes to 0
// (cart only, allowZero) which removes the line with Undo.
function QtyStepper({ p, qty, setQty, rule, size = '', allowZero = false, debounceMs = 0 }) {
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
  return (<span className={`ms-stepper ${size}`}>
    <button type="button" aria-label={`Decrease quantity for ${p.name}`} disabled={!allowZero && draft <= rule.min} onClick={() => stepBy(-1)}>−</button>
    <input aria-label={`Quantity for ${p.name}`} type="number" inputMode="numeric"
      min={allowZero ? 0 : rule.min} max={rule.max} step={rule.step} value={draft}
      onFocus={(e) => e.target.select()} onChange={onType}
      onBlur={() => { if (draft === '') setDraft(qty); }} />
    <button type="button" aria-label={`Increase quantity for ${p.name}`} disabled={draft >= rule.max} onClick={() => stepBy(1)}>+</button>
  </span>);
}
const qtyValid = (qty, rule) => Number.isFinite(qty) && qty >= rule.min && qty <= rule.max && (qty - rule.min) % rule.step === 0;

function Card({ p, add, go }) {
  const rule = p.quantityRule || { min: 1, max: 100, step: 1 };
  const [qty, setQty] = useState(rule.min);
  const available = p.price != null && p.stock > 0;
  return (<article className="ms-card">{badge(p)}
    <a href={routeHref(`/product/${p.id}`)} aria-label={p.name}><ProductImage product={p} className="ms-img" /></a>
    <div className="ms-sku">{p.id}</div>
    <a className="ms-title" href={routeHref(`/product/${p.id}`)}>{p.name}</a>
    <div>{p.brand} · {p.rating ? <><Icon name="star" /> {p.rating} ({p.reviews} reviews)</> : 'No ratings yet'}</div>
    <div><span className="ms-price">{money(p.price)}</span> <span className="ms-uom">/ {p.uom}</span></div>
    <div className="ms-foot ms-buy-row">
      {p.price == null ? <button className="btn2 ms-add" onClick={() => go('/checkout')}>Request quote</button>
        : !available ? <button className="btn ms-add" disabled>Out of stock</button>
        : <><QtyStepper p={p} qty={qty} setQty={setQty} rule={rule} size="ms-stepper--buy" />
            <button className="btn ms-add" disabled={!qtyValid(qty, rule)} onClick={() => add(p, qty)}><Icon name="cart" /> Add to cart</button></>}
    </div></article>);
}

function Filters({ cats, brands, sel, setSel }) {
  const group = (title, vals, key) => (
    <fieldset><legend>{title}</legend>{vals.map(([v, n]) => (
      <div className="ms-check" key={v}><label>
        <input type="checkbox" checked={sel[key].includes(v)} onChange={(e) =>
          setSel({ ...sel, [key]: e.target.checked ? [...sel[key], v] : sel[key].filter((x) => x !== v) })} />{v}
      </label><span>{n}</span></div>))}</fieldset>);
  const count = (k, v) => PRODUCTS.filter((p) => p[k] === v).length;
  const [open, setOpen] = useState(false);
  const applied = sel.category.length + sel.brand.length;
  return (<><button type="button" className="btn2 ms-filters-toggle" aria-expanded={open}
      onClick={() => setOpen(!open)}><Icon name="filter" /> Filters{applied ? ` (${applied})` : ''}</button>
    <aside className={`ms-panel ms-filters${open ? ' ms-filters--open' : ''}`} aria-label="Filters"><h2><Icon name="filter" /> Filters</h2>
    {group('Category', cats.map((c) => [c, count('category', c)]), 'category')}
    {group('Brand', brands.map((b) => [b, count('brand', b)]), 'brand')}
    <button className="btn2" onClick={() => setSel({ category: [], brand: [] })}>Clear all</button></aside></>);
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
        <span>{list.length} products</span>
        <label><Icon name="sort" /> Sort by <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}>
          {searchFx.sortOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select></label></div>
        {(sel.category.length > 0 || sel.brand.length > 0) && (
          <div className="ms-chips" aria-label="Applied filters">
            {['category', 'brand'].flatMap((key) => sel[key].map((v) => (
              <button type="button" key={`${key}-${v}`} className="ms-chip"
                aria-label={`Remove filter ${v}`}
                onClick={() => setSel({ ...sel, [key]: sel[key].filter((x) => x !== v) })}>
                {v} <Icon name="close" /></button>)))}
            <button type="button" className="ms-chip-clear" aria-label="Clear all filters"
              onClick={() => setSel({ category: [], brand: [] })}>Clear all</button>
          </div>)}
        {list.length ? <div className="ms-grid2">{list.map((p) => <Card key={p.id} p={p} add={add} go={go} />)}</div>
          : <div className="ms-panel"><p>{searchFx.noResultsMessage}</p>
            <p>Try a different search term, check the SKU, or browse a category:</p>
            <p>{cats.map((c) => <span key={c}><a href={routeHref('/category')}>{c}</a>{' · '}</span>)}
              <a href={routeHref('/category')}>Browse Catalog</a></p>
            <button className="btn2" onClick={() => setSel({ category: [], brand: [] })}>Clear filters</button></div>}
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
  const [cart, setCart] = useState([{ sku: 'SKU-NIT-100', quantity: 2 }]);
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
    setNotice(`${p.name} added to cart.`);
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
      {home.showQuickOrderLink && <a className="btn2" href={routeHref('/search')}>Quick Order</a>}</section>
    <h2>{home.labels.shopByCategory}</h2>
    <div className="ms-grid">{home.productCategories.map((c) => (
      <a key={c.id} className="ms-card ms-category-card" href={routeHref('/category')}>
        <span className="ms-title ms-category-name">{c.name}</span>
        <span className="ms-category-count">{c.productCount} products</span></a>))}</div>
    <h2>Featured products</h2>
    <div className="ms-grid">{PRODUCTS.slice(0, 4).map((p) => <Card key={p.id} p={p} add={add} go={go} />)}</div></>);

  else if (route.key === 'category') body =
    <Listing title="Category" items={PRODUCTS} add={add} go={go} sort={sort} setSort={setSort} />;

  else if (route.key === 'search') {
    const q = (new URLSearchParams(window.location.hash.split('?')[1] || '').get('q') || query).toLowerCase();
    const items = PRODUCTS.filter((p) => !q || `${p.name} ${p.brand} ${p.category} ${p.id}`.toLowerCase().includes(q));
    body = <Listing title={q ? `Search Results for "${q}"` : 'Search'} items={items} add={add} go={go} sort={sort} setSort={setSort} />;
  }

  else if (route.key === 'product') body = <ProductPage sku={route.param || 'SKU-NIT-100'} add={add} go={go} />;
  else if (route.key === 'cart') body = (<>
    <h1 id="mock-site-page-title" tabIndex={-1}>Cart</h1>
    {removed && <div className="ms-undo" role="status"><span>{removed.name} was removed from your cart.</span>
      <button type="button" className="ms-undo-btn" onClick={undoRemove}>Undo</button>
      <button type="button" aria-label="Dismiss" className="ms-undo-x" onClick={() => setRemoved(null)}><Icon name="close" /></button></div>}
    {!cart.length ? <div className="ms-panel"><p>Your cart is empty.</p>
      <a className="btn" href={routeHref('/category')}>Browse Catalog</a></div>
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
              <button className="ms-remove" title="Remove" aria-label={`Remove ${p.name} from cart`} onClick={() => removeLine(l.sku)}><Icon name="trash" size={20} /></button>
              <strong className="ms-line-total" aria-label={`Line total ${money(p.price * l.quantity)}`}>{money(p.price * l.quantity)}</strong>
            </div></div>); })}
      </section>
      <aside className="ms-rail"><section className="ms-panel"><h2>Order Summary</h2>
        <div className="ms-tot"><span>Subtotal ({count} {count === 1 ? 'item' : 'items'})</span><span>{money(totals.subtotal)}</span></div>
        {totals.disc > 0 && <div className="ms-tot"><span>Promotion (WELCOME10)</span><span>−{money(totals.disc)}</span></div>}
        <div className="ms-tot"><span>Shipping</span><span>Free</span></div>
        <div className="ms-tot"><span>Tax</span><span>{money(totals.tax)}</span></div>
        <div className="ms-tot grand"><span>Total</span><span>{money(totals.total)}</span></div>
        {!couponOpen && !discount
          ? <button type="button" className="ms-coupon-toggle" aria-expanded="false"
              onClick={() => setCouponOpen(true)}>Have a coupon code?</button>
          : <div className="ms-coupon-row">
          <input aria-label="Coupon code" placeholder="Coupon code" value={coupon}
            onChange={(e) => setCoupon(e.target.value)} style={{ flex: 1, padding: 9, border: '1px solid #747474', borderRadius: 4 }} />
          <button className="btn2" onClick={() => { setDiscount(coupon.trim().toUpperCase() === 'WELCOME10' ? 1 : 0);
            setNotice(coupon.trim().toUpperCase() === 'WELCOME10' ? 'Coupon applied: 10% off.' : 'Coupon not recognized.'); }}>Apply</button></div>}
        <button className="btn ms-checkout-btn" onClick={() => go('/checkout')}>Checkout</button>
        <button className="btn2" style={{ width: '100%', marginTop: 8 }} onClick={() => go('/checkout')}>Request quote</button>
      </section></aside></div>}</>);

  else if (route.key === 'checkout') body =
    <Checkout cart={cart} totals={totals} go={go} user={user} onPlace={(order) => {
      setOrders([order, ...orders]); setLastOrder(order); setCart([]); setDiscount(0); go('/confirmation'); }} />;
  else if (route.key === 'confirmation') {
    const o = lastOrder || checkoutBff.fixtures.find((f) => f.contractState === 'confirmed');
    body = (<section className="ms-panel ms-form"><h1 id="mock-site-page-title" tabIndex={-1}><Icon name="check" size={20} /> Order Confirmed</h1>
      <p>Thank you. Your order is confirmed.</p>
      <p><strong>Order Number:</strong> {o.orderNumber || o.orderSummaryId}</p>
      <p><strong>Total:</strong> {money(o.grandTotalAmount)}</p>
      <p>Receipt sent to {o.receiptEmail || user?.email || 'your email'}.</p>
      <a className="btn" href={routeHref('/orders')}>View orders</a>{' '}
      <a className="btn2" href={routeHref('/category')}>Continue shopping</a></section>);
  }
  else if (['login', 'register', 'forgot', 'change-password'].includes(route.key))
    body = <AuthPage kind={route.key} go={go} setUser={setUser} setNotice={setNotice} />;
  else if (route.key === 'profile') body =
    <ProfilePage profile={profile} setProfile={setProfile} setNotice={setNotice} />;
  else if (route.key === 'addresses') body =
    <AddressesPage addresses={addresses} setAddresses={setAddresses} go={go} setNotice={setNotice} />;
  else if (route.key === 'address-form') body =
    <AddressForm go={go} onSave={(a) => { setAddresses([...addresses, a]); setNotice('Address saved'); go('/addresses'); }} />;
  else if (route.key === 'orders') body = (<>
    <h1 id="mock-site-page-title" tabIndex={-1}>Order History</h1>
    <section className="ms-panel" style={{ padding: 0, overflowX: 'auto' }}>
      <table className="ms-table"><thead><tr><th>Order #</th><th>Order Date</th><th>Status</th><th>Total</th><th></th></tr></thead>
      <tbody>{orders.map((o) => (<tr key={o.orderSummaryId}>
        <td><a href={routeHref(`/order/${o.orderSummaryId}`)}>{o.orderNumber}</a></td>
        <td>{o.orderedDate}</td><td>{o.status}</td><td>{money(o.grandTotalAmount)}</td>
        <td><a href={routeHref(`/order/${o.orderSummaryId}`)}>View Details <Icon name="chevron" /></a></td></tr>))}</tbody></table>
    </section></>);
  else if (route.key === 'order') {
    const d = orderDetailBff.fixtures.find((f) => f.orderSummaryId === route.param) || orderDetailBff.fixtures[0];
    body = (<><h1 id="mock-site-page-title" tabIndex={-1}>Order {d.orderNumber}</h1>
      <div className="ms-cols"><section className="ms-panel">
        <p><strong>Status:</strong> {d.status} · <strong>Order Date:</strong> {d.orderedDate}</p>
        <p><strong>Payment:</strong> {d.paymentMethodLabel} · <strong>Purchase Order Number:</strong> {d.poNumber}</p>
        {d.shipments?.[0]?.trackingNumber && <p><strong>Tracking Number:</strong> {d.shipments[0].trackingNumber} ({d.shipments[0].carrier})</p>}
        <table className="ms-table"><thead><tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead>
        <tbody>{d.items.map((i) => (<tr key={i.sku}><td>{i.productName}<div className="ms-sku">{i.sku}</div></td>
          <td>{i.quantity}</td><td>{money(i.unitPrice)}</td><td>{money(i.totalPrice)}</td></tr>))}</tbody></table>
        <button className="btn" style={{ marginTop: 16 }} onClick={() => {
          d.items.forEach((i) => { const p = bySku(i.sku); if (p && p.price != null) add(p, i.quantity); });
          go('/cart'); }}>Reorder</button></section>
        <aside className="ms-panel"><h2>Order Summary</h2>
          <div className="ms-tot"><span>Subtotal</span><span>{money(d.subtotal)}</span></div>
          <div className="ms-tot"><span>Discount</span><span>−{money(d.discountTotal)}</span></div>
          <div className="ms-tot"><span>Shipping</span><span>{money(d.shippingTotal)}</span></div>
          <div className="ms-tot"><span>Tax</span><span>{money(d.taxTotal)}</span></div>
          <div className="ms-tot grand"><span>Total</span><span>{money(d.grandTotalAmount)}</span></div>
        </aside></div></>);
  }

  return (<div data-mock-site data-mock-route={route.key} data-screen={route.screenId} data-cart-count={count}><IconSprite />
    <header className="ms-header"><div className="ms-wrap ms-header-in">
      <a className="ms-logo" href={routeHref('/')}>Med<span>Supply</span> Storefront</a>
      <form className="ms-search" role="search" onSubmit={(e) => { e.preventDefault();
        window.location.hash = `#/search?q=${encodeURIComponent(query)}`; setPath('/search'); }}>
        <input aria-label="Search products" placeholder="Search by product, SKU or brand" value={query}
          onChange={(e) => setQuery(e.target.value)} />
        <button type="submit"><Icon name="search" /> Search</button></form>
      <nav className="ms-nav" aria-label="Main">
        {buildMockSiteNavItems(route.path, count).map((n) => (
          <a key={n.path} href={n.href} aria-current={n.active ? 'page' : undefined}>{n.path === '/cart' && <Icon name="cart" />}{n.label}</a>))}
        {user ? <a href={routeHref('/profile')}><Icon name="user" /> {user.name}</a>
              : <a href={routeHref('/login')}><Icon name="user" /> Sign in</a>}
      </nav></div></header>
    <main className="ms-wrap ms-main">
      {notice && <div className="ms-ok" role="status"><Icon name="check" /> {notice}
        <button aria-label="Dismiss" style={{ float: 'right', border: 0, background: 'none', cursor: 'pointer' }}
          onClick={() => setNotice('')}><Icon name="close" /></button></div>}
      {body}
    </main>
    <footer className="ms-footer"><div className="ms-wrap">
      Prices and availability are sample data.</div></footer>
  </div>);
}

function ProductPage({ sku, add, go }) {
  const p = bySku(sku) || PRODUCTS[0];
  const rule = p.quantityRule || { min: 1, max: 100, step: 1 };
  const [qty, setQty] = useState(rule.min);
  const [img, setImg] = useState(0);
  const valid = qty >= rule.min && qty <= rule.max && (qty - rule.min) % rule.step === 0;
  const images = p.id === 'SKU-NIT-100'
    ? [p, { ...p, imageUrl: 'assets/products/sku-nit-100-detail.png', imageAlt: 'Nitrile gloves detail view' }] : [p];
  return (<><p className="ms-crumb"><a href={routeHref('/')}>Home</a> <Icon name="chevron" /> <a href={routeHref('/category')}>{p.category}</a> <Icon name="chevron" /> {p.name}</p>
    <div className="ms-pdp"><section>
      <ProductImage product={images[img]} className="ms-img" />
      {images.length > 1 && <div className="ms-thumbs">{images.map((im, i) => (
        <button key={i} aria-pressed={img === i} aria-label={`View image ${i + 1}`}
          onClick={() => setImg(i)}><ProductImage product={im} className="" /></button>))}</div>}
    </section>
    <section className="ms-buy">{badge(p)}
      <h1 id="mock-site-page-title" tabIndex={-1}>{p.name}</h1>
      <div className="ms-sku">SKU: {p.id}</div>
      <p>{p.brand} · {p.rating ? <><Icon name="star" /> {p.rating} ({p.reviews} reviews)</> : 'No ratings yet'}</p>
      <p><span className="ms-price">{money(p.price)}</span> <span className="ms-uom">/ {p.uom}</span>
        {p.listPrice && <span> · List {money(p.listPrice)}</span>}</p>
      <p>{p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'} · {p.pack || p.uom}</p>
      <table className="ms-table"><tbody>
        {Object.entries(p.attributes || {}).map(([k, v]) => (
          <tr key={k}><th>{k}</th><td>{String(v)}</td></tr>))}
      </tbody></table>
      {p.price != null && p.stock > 0 && (<>
        <div className="ms-buy-label">Quantity <span className="ms-uom">({p.uom})</span></div>
        <div className="ms-buy-row ms-buy-row--pdp">
          <QtyStepper p={p} qty={qty} setQty={setQty} rule={rule} size="ms-stepper--buy" />
          <button className="btn ms-add" disabled={!valid} onClick={() => { add(p, qty); go('/cart'); }}><Icon name="cart" /> Add to cart</button>
          <button className="btn2" onClick={() => go('/checkout')}>Request quote</button>
        </div>
        {!valid && <div className="ms-err">Enter {rule.min}–{rule.max} in steps of {rule.step}.</div>}
        {(rule.min > 1 || rule.step > 1) && valid && <div className="ms-uom">Minimum {rule.min}, in steps of {rule.step}.</div>}
      </>)}
      {(p.price == null || p.stock === 0) && <button className="btn2" onClick={() => go('/checkout')}>Request quote</button>}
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
    [k]: k === 'email' ? (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e.target.value) ? '' : 'Enter a valid email')
      : (e.target.value ? '' : msg) })); // Baymard: validate on blur
  if (!cart.length) return (<section className="ms-panel ms-form">
    <h1 id="mock-site-page-title" tabIndex={-1}>Checkout</h1><p>Your cart is empty.</p>
    <a className="btn" href={routeHref('/category')}>Browse Catalog</a></section>);
  const place = (e) => {
    e.preventDefault();
    const er = {};
    if (!form.name) er.name = 'Required';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) er.email = 'Enter a valid email';
    if (!form.street) er.street = 'Required';
    if (!form.city) er.city = 'Required';
    if (!form.postalCode) er.postalCode = 'Required';
    setErrors(er);
    if (Object.keys(er).length) { // Baymard: scroll/focus first error, never clear input
      const first = document.querySelector('[aria-invalid="true"]');
      if (first) { first.scrollIntoView({ block: 'center' }); first.focus(); }
      return; }
    setPlacing(true);
    setTimeout(() => onPlace({ orderSummaryId: 'ORD-10501', orderNumber: 'ORD-2026-10501',
      orderedDate: '2026-12-31', status: 'Processing',
      grandTotalAmount: Math.round((totals.total + shipFee) * 100) / 100,
      currencyIsoCode: 'USD', receiptEmail: form.email }), 600);
  };
  return (<><h1 id="mock-site-page-title" tabIndex={-1}>Checkout</h1>
    {!user && <p className="ms-guest-note">Guest checkout — no account needed. <a href={routeHref('/login')}>Sign in</a> for faster checkout.</p>}
    <div className="ms-steps">{['Shipping Address', 'Shipping Method', 'Payment', 'Review & Place Order']
      .map((s, i) => <span key={s} className={i === 3 ? 'on' : ''}>{s}</span>)}</div>
    <form onSubmit={place}><div className="ms-cols"><section className="ms-panel">
      <h2>Shipping Address</h2>
      <Field label="Full name" value={form.name} onChange={set('name')} onBlur={blurCheck('name', 'Required')} error={errors.name} />
      <Field label="Email Address" type="email" value={form.email} onChange={set('email')} onBlur={blurCheck('email', 'Required')} error={errors.email} />
      <Field label="Street Address" value={form.street} onChange={set('street')} onBlur={blurCheck('street', 'Required')} error={errors.street} />
      <Field label="City" value={form.city} onChange={set('city')} onBlur={blurCheck('city', 'Required')} error={errors.city} />
      <Field label="State / Province" value={form.region} onChange={set('region')} />
      <Field label="Postal Code" value={form.postalCode} onChange={set('postalCode')} onBlur={blurCheck('postalCode', 'Required')} error={errors.postalCode} />
      <h2>Shipping Method</h2>
      {checkoutFx.availableDeliveryMethods.map((m) => (
        <div className="ms-check" key={m.id}><label>
          <input type="radio" name="method" checked={form.method === m.id}
            onChange={() => setForm({ ...form, method: m.id })} />
          {m.name} ({m.estimatedTransitDays} business days)</label>
          <span>{m.shippingFee ? money(m.shippingFee) : 'Free'}</span></div>))}
      <h2>Billing Address</h2>
      <div className="ms-check"><label>
        <input type="checkbox" checked={billingSame} onChange={(e) => setBillingSame(e.target.checked)} />
        Billing address same as shipping</label></div>
      {!billingSame && <Field label="Billing Street Address" value={form.billingStreet || ''}
        onChange={set('billingStreet')} />}
      <h2>Payment</h2><p>{checkoutFx.paymentMethodLabel}</p>
      <Field label="Purchase Order Number (optional)" value={form.po} maxLength={80} onChange={set('po')} />
    </section>
    <aside className="ms-panel"><h2>Review &amp; Place Order</h2>
      {cart.map((l) => { const p = bySku(l.sku); return (
        <div className="ms-tot" key={l.sku}><span>{p.name} × {l.quantity}</span><span>{money(p.price * l.quantity)}</span></div>); })}
      <div className="ms-tot"><span>Subtotal ({cart.reduce((n, l) => n + l.quantity, 0)} {cart.reduce((n, l) => n + l.quantity, 0) === 1 ? 'item' : 'items'})</span><span>{money(totals.subtotal)}</span></div>
      {totals.disc > 0 && <div className="ms-tot"><span>Promotion</span><span>−{money(totals.disc)}</span></div>}
      <div className="ms-tot"><span>Shipping</span><span>{shipFee ? money(shipFee) : 'Free'}</span></div>
      <div className="ms-tot"><span>Tax</span><span>{money(totals.tax)}</span></div>
      <div className="ms-tot grand"><span>Total</span><span>{money(totals.total + shipFee)}</span></div>
      <button className="btn" style={{ width: '100%', marginTop: 12 }} disabled={placing}>
        {placing ? checkoutFx.pendingMessage : 'Place Order'}</button>
    </aside></div></form></>);
}

function AuthPage({ kind, go, setUser, setNotice }) {
  const [email, setEmail] = useState('jordan.ellis' + '@' + 'example.com');
  const [pw, setPw] = useState('');
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const titles = { login: 'Sign in', register: 'Create account', forgot: 'Forgot password', 'change-password': 'Change password' };
  const submit = (e) => {
    e.preventDefault();
    if (kind !== 'change-password' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return setErr('Enter a valid email address.');
    if (kind !== 'forgot' && pw.length < 8) return setErr('Password must be at least 8 characters.');
    if (kind === 'forgot') { setNotice('Password reset link sent to your email.'); return go('/login'); }
    if (kind === 'change-password') { setNotice('Password changed.'); return go('/profile'); }
    setUser({ name: name || 'Jordan Ellis', email });
    setNotice(kind === 'register' ? 'Account created. Welcome!' : 'Welcome back!');
    go('/');
  };
  return (<section className="ms-panel ms-form"><h1 id="mock-site-page-title" tabIndex={-1}>{titles[kind]}</h1>
    {err && <div className="ms-alert" role="alert"><Icon name="alert" /> {err}</div>}
    <form onSubmit={submit}>
      {kind === 'register' && <Field label="Full name" value={name} onChange={(e) => setName(e.target.value)} />}
      {kind !== 'change-password' && <Field label="Email Address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />}
      {kind !== 'forgot' && <Field label={kind === 'change-password' ? 'New password' : 'Password'}
        type="password" value={pw} onChange={(e) => setPw(e.target.value)} />}
      <button className="btn" style={{ width: '100%' }}>
        {{ login: 'Sign in', register: 'Create account', forgot: 'Send reset link', 'change-password': 'Change password' }[kind]}</button>
    </form>
    <p>{kind === 'login' && <><a href={routeHref('/forgot-password')}>Forgot password?</a> · <a href={routeHref('/register')}>Create account</a></>}
       {kind === 'register' && <a href={routeHref('/login')}>Already have an account? Sign in</a>}</p>
    <p>Guest checkout is available — no account needed to order.</p></section>);
}

function ProfilePage({ profile, setProfile, setNotice }) {
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState(profile);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const blurCheck = (k, msg) => (e) => setErrors((er) => ({ ...er,
    [k]: k === 'email' ? (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e.target.value) ? '' : 'Enter a valid email')
      : (e.target.value ? '' : msg) })); // Baymard: validate on blur
  return (<section className="ms-panel ms-form"><h1 id="mock-site-page-title" tabIndex={-1}>Profile</h1>
    <p><strong>{profile.accountName}</strong></p>
    {!edit ? (<><p>{profile.firstName} {profile.lastName}</p><p>{profile.email}</p><p>{profile.phoneNumber}</p>
      <button className="btn" onClick={() => { setForm(profile); setEdit(true); }}><Icon name="user" /> Edit Profile</button>{' '}
      <a className="btn2" href={routeHref('/addresses')}>Saved Addresses</a>{' '}
      <a className="btn2" href={routeHref('/change-password')}>Change password</a></>)
    : (<form onSubmit={(e) => { e.preventDefault(); setProfile(form); setEdit(false); setNotice('Profile updated'); }}>
        <Field label="First Name" value={form.firstName} onChange={set('firstName')} />
        <Field label="Last Name" value={form.lastName} onChange={set('lastName')} />
        <Field label="Email Address" type="email" value={form.email} onChange={set('email')} />
        <Field label="Phone Number" value={form.phoneNumber} onChange={set('phoneNumber')} />
        <button className="btn">Save Changes</button>{' '}
        <button type="button" className="btn2" onClick={() => setEdit(false)}>Cancel</button></form>)}
  </section>);
}

function AddressesPage({ addresses, setAddresses, go, setNotice }) {
  const [confirm, setConfirm] = useState(null);
  return (<><h1 id="mock-site-page-title" tabIndex={-1}>Saved Addresses</h1>
    <p><a className="btn" href={routeHref('/address-form')}>Add Address</a></p>
    {!addresses.length && <div className="ms-panel">No saved addresses yet</div>}
    <div className="ms-grid2">{addresses.map((a) => (
      <article className="ms-card" key={a.addressId}>
        <strong>{a.name}</strong>{a.isDefault && <span className="ms-badge"><Icon name="check" /> Default {a.addressType || 'Shipping'}</span>}
        <span>{a.companyName}</span><span>{a.street}</span>
        <span>{a.city}, {a.region} {a.postalCode}, {a.country}</span>
        <div className="ms-foot">
          <button className="btn2" onClick={() => { setAddresses(addresses.map((x) =>
            ({ ...x, isDefault: x.addressId === a.addressId }))); setNotice('Default address updated'); }}>Make default</button>
          {confirm === a.addressId
            ? <button className="btn" onClick={() => { setAddresses(addresses.filter((x) => x.addressId !== a.addressId));
                setConfirm(null); setNotice('Address deleted'); }}>Confirm Delete</button>
            : <button className="btn2" onClick={() => setConfirm(a.addressId)}>Delete</button>}
        </div></article>))}</div></>);
}

function AddressForm({ go, onSave }) {
  const [f, setF] = useState({ name: '', companyName: '', street: '', city: '', region: '', postalCode: '', country: 'US', addressType: 'Shipping' });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (<section className="ms-panel ms-form"><h1 id="mock-site-page-title" tabIndex={-1}>Add Address</h1>
    {err && <div className="ms-alert" role="alert"><Icon name="alert" /> {err}</div>}
    <form onSubmit={(e) => { e.preventDefault();
      if (!f.name || !f.street || !f.city || !f.postalCode) return setErr('Complete the required address fields.');
      onSave({ ...f, addressId: `ADR-${Date.now()}`, isDefault: false }); }}>
      <Field label="Address Name" value={f.name} onChange={set('name')} />
      <Field label="Company Name" value={f.companyName} onChange={set('companyName')} />
      <Field label="Street Address" value={f.street} onChange={set('street')} />
      <Field label="City" value={f.city} onChange={set('city')} />
      <Field label="State / Province" value={f.region} onChange={set('region')} />
      <Field label="Postal Code" value={f.postalCode} onChange={set('postalCode')} />
      <div className="ms-field"><label htmlFor="addr-type">Address Type</label>
        <select id="addr-type" value={f.addressType} onChange={set('addressType')}>
          <option>Shipping</option><option>Billing</option></select></div>
      <button className="btn">Save Address</button>{' '}
      <button type="button" className="btn2" onClick={() => go('/addresses')}>Cancel</button>
    </form></section>);
}

createRoot(document.getElementById('root')).render(<App />);
