import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import ordersBff from '../../src/data/mock-bff/order-summaries.json' with { type: 'json' };
import orderDetailBff from '../../src/data/mock-bff/order-detail.json' with { type: 'json' };
import checkoutBff from '../../src/data/mock-bff/checkout.json' with { type: 'json' };
// New order id is derived from ALL fixture groups (summaries, detail,
// checkout; max existing suffix + 1), not hardcoded.
const FIXTURE_ORDER_SUFFIXES = [
  ...ordersBff.fixtures.flatMap((f) => f.orderSummaries || []),
  ...orderDetailBff.fixtures, ...checkoutBff.fixtures,
].flatMap((o) => [o.orderSummaryId, o.orderNumber]).filter(Boolean)
  .map((v) => Number(v.split('-').pop())).filter(Number.isFinite);
const NEXT_ORDER = `ORD-${new Date().getFullYear()}-${Math.max(...FIXTURE_ORDER_SUFFIXES) + 1}`;

// Clickable Phase 1 mock: JSON in GitHub mimics Salesforce responses.
const ROUTES = [
  ['#/', 'home', 'SCR-012'], ['#/category', 'category', 'SCR-013'],
  ['#/search?q=gloves', 'search', 'SCR-014'], ['#/product/SKU-NIT-100', 'product', 'SCR-015'],
  ['#/cart', 'cart', 'SCR-001'], ['#/checkout', 'checkout', 'SCR-002'],
  ['#/confirmation', 'confirmation', 'SCR-003'], ['#/login', 'login', 'SCR-004'],
  ['#/register', 'register', 'SCR-005'], ['#/forgot-password', 'forgot', 'SCR-006'],
  ['#/change-password', 'change-password', 'SCR-007'], ['#/profile', 'profile', 'SCR-009'],
  ['#/addresses', 'addresses', 'SCR-010'], ['#/address-form', 'address-form', 'SCR-011'],
  ['#/orders', 'orders', 'SCR-027'], ['#/order/ORD-10471', 'order', 'SCR-028'],
];

test('all 16 Phase 1 screens render, no overflow, axe 0, buyer labels only', async ({ page }) => {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    for (const [hash, key, screen] of ROUTES) {
      await page.goto(`/mock-site.html${hash}`);
      await expect(page.locator(`[data-mock-route="${key}"][data-screen="${screen}"]`)).toBeVisible();
      await expect(page.locator('h1')).toHaveCount(1);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(overflow, `${hash} overflow at ${width}`).toBe(false);
      const text = await page.locator('main').innerText();
      expect(text).not.toMatch(/\b(CMP-\d+|DP-\d+|SCR-\d+|TBD|Lorem|Product field)\b/);
      // Axe on every route at every width — previously this ran once,
      // after the loop, on unfiltered category only, which missed the
      // filtered Clear all and checkout Sign in contrast failures.
      const axe = await new AxeBuilder({ page }).analyze();
      expect(axe.violations.map(v=>v.id+':'+v.nodes.map(n=>n.target).join(',')),
        `${hash} axe at ${width}`).toEqual([]);
    }
  }
});

test('filtered PLP and guest checkout: axe 0 (Clear all / Sign in on panel)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/mock-site.html#/category');
  await page.getByRole('checkbox', { name: /PPE \/ Gloves/ }).check();
  await expect(page.getByRole('button', { name: 'Clear all', exact: true })).toBeVisible();
  let axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.map(v=>v.id+':'+v.nodes.map(n=>n.target).join(','))).toEqual([]);
  await page.goto('/mock-site.html#/checkout');
  const signIn = page.locator('.ms-guest-note a');
  await expect(signIn).toBeVisible();
  await expect(signIn).toHaveCSS('text-decoration-line', 'underline');
  axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.map(v=>v.id+':'+v.nodes.map(n=>n.target).join(','))).toEqual([]);
});

test('journey category -> product -> cart -> checkout -> confirmation -> orders', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/mock-site.html#/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Respiratory season');
  await page.getByRole('link', { name: 'Category' }).click();
  await expect(page.locator('[data-mock-route="category"]')).toBeVisible();
  // filter narrows, clear restores
  await page.getByLabel(/PPE \/ Gloves/).check();
  await expect(page.getByText('1 product')).toBeVisible();
  await page.getByRole('button', { name: 'Clear all', exact: true }).click();
  await expect(page.getByText('6 products')).toBeVisible();
  // product page, quantity, add
  await page.getByRole('link', { name: /Nitrile Exam Gloves/ }).first().click();
  await expect(page.locator('[data-mock-route="product"]')).toBeVisible();
  await page.getByRole('spinbutton', { name: /Quantity for Nitrile/ }).fill('3');
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.locator('[data-mock-route="cart"]')).toBeVisible();
  await expect(page.getByLabel(/Quantity for Nitrile/)).toHaveValue('5'); // 2 seeded + 3
  // coupon (collapsed by default, Baymard) + checkout
  await page.getByRole('button', { name: 'Have a coupon code?' }).click();
  await page.getByLabel('Coupon code').fill('WELCOME10');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByText(/Coupon applied/)).toBeVisible();
  await page.getByRole('button', { name: 'Checkout', exact: true }).click();
  await expect(page.locator('[data-mock-route="checkout"]')).toBeVisible();
  await page.getByLabel('Email Address').fill('buyer' + '@' + 'example.com');
  await page.getByLabel('Purchase Order Number').fill('PO-TEST-1');
  await page.getByRole('button', { name: 'Place Order' }).click();
  await expect(page.locator('[data-mock-route="confirmation"]')).toBeVisible();
  await expect(page.getByText(NEXT_ORDER)).toBeVisible();
  await page.getByRole('link', { name: 'View orders' }).click();
  await expect(page.locator('[data-mock-route="orders"]')).toBeVisible();
  await expect(page.getByText(NEXT_ORDER)).toBeVisible();
  await page.getByRole('link', { name: 'ORD-2026-10471' }).click();
  await expect(page.locator('[data-mock-route="order"]')).toBeVisible();
  await expect(page.getByText(/Tracking Number/)).toBeVisible();
  await page.getByRole('button', { name: 'Reorder' }).click();
  await expect(page.locator('[data-mock-route="cart"]')).toBeVisible();
});

test('auth, profile and address interactions', async ({ page }) => {
  await page.goto('/mock-site.html#/login');
  await page.getByLabel('Password').fill('short');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toContainText('at least 8');
  await page.getByLabel('Password').fill('longenough1');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.locator('[data-mock-route="home"]')).toBeVisible();
  await page.goto('/mock-site.html#/profile');
  await page.getByRole('button', { name: 'Edit Profile' }).click();
  await page.getByLabel('First Name').fill('Jordan');
  await page.getByRole('button', { name: 'Save Changes' }).click();
  await expect(page.getByText('Profile updated')).toBeVisible();
  await page.goto('/mock-site.html#/address-form');
  await page.getByLabel('Address Name').fill('Warehouse');
  await page.getByLabel('Street Address').fill('1 Main St');
  await page.getByLabel('City').fill('Austin');
  await page.getByLabel('Postal Code').fill('78701');
  await page.getByRole('button', { name: 'Save Address' }).click();
  await expect(page.locator('[data-mock-route="addresses"]')).toBeVisible();
  await expect(page.getByText('Warehouse', { exact: true })).toBeVisible();
  await page.goto('/mock-site.html#/forgot-password');
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await expect(page.locator('[data-mock-route="login"]')).toBeVisible();
});

test('product images flush: no inner panel on home/category/search/product/cart', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const hash of ['#/', '#/category', '#/search?q=gloves', '#/product/SKU-NIT-100', '#/cart']) {
    await page.goto(`/mock-site.html${hash}`);
    const imgs = page.locator('main img[data-testid="product-image"]');
    expect(await imgs.count(), hash).toBeGreaterThan(0);
    const styles = await imgs.evaluateAll((nodes) => nodes.map((n) => {
      const s = getComputedStyle(n); const r = n.getBoundingClientRect();
      return { padding: s.paddingTop, background: s.backgroundColor,
        border: s.borderTopWidth, ratio: r.width / r.height, inThumb: !!n.closest('.ms-thumbs') };
    }));
    for (const st of styles) {
      expect(st.padding, hash).toBe('0px');
      expect(st.background, hash).toBe('rgba(0, 0, 0, 0)');
      expect(st.border, hash).toBe('0px');
      expect(Math.abs(st.ratio - 4 / 3), hash).toBeLessThan(0.03);
    }
  }
});

test('no button label overflow on any screen; cart Remove trash icon only', async ({ page }) => {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [hash] of ROUTES) {
      await page.goto(`/mock-site.html${hash}`);
      const bad = await page.evaluate(() => [...document.querySelectorAll('button, a.btn, a.btn2')]
        .filter((n) => n.offsetParent !== null)
        .map((n) => ({ t: (n.innerText || '').trim().slice(0, 40), sw: n.scrollWidth, cw: n.clientWidth, sh: n.scrollHeight, ch: n.clientHeight }))
        .filter((x) => x.sw > x.cw + 1 || x.sh > x.ch + 1));
      expect(bad, `${hash} at ${width}`).toEqual([]);
    }
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/mock-site.html#/cart');
  const remove = page.getByRole('button', { name: /Remove .* from cart/ });
  expect((await remove.innerText()).trim()).toBe(''); // icon only, word in aria-label
  expect(await remove.locator('svg').count()).toBe(1);
  const box = await remove.boundingBox();
  expect(Math.round(box.width)).toBe(40); // owner: bigger trash, top-right
  expect(Math.round(box.height)).toBe(40);
});

test('no top banner or mock disclaimer; single footer note only', async ({ page }) => {
  for (const [hash] of ROUTES) {
    await page.goto(`/mock-site.html${hash}`);
    await expect(page.locator('.ms-top')).toHaveCount(0);
    const text = await page.locator('body').innerText();
    expect(text).not.toContain('Mock storefront');
    expect(text).not.toContain('no live backend');
    await expect(page.locator('footer')).toHaveText('Prices and availability are sample data.');
  }
});

test('VQA-NEST: no nested card/panel on any mock screen', async ({ page }) => {
  for (const [hash] of ROUTES) {
    await page.goto(`/mock-site.html${hash}`);
    const bad = await page.evaluate(() => {
      const sel = '.ms-card,.ms-panel,.ms-hero';
      const bordered = (n) => { const s = getComputedStyle(n); return parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none'; };
      return [...document.querySelectorAll(sel)].filter(bordered)
        .filter((n) => n.parentElement?.closest(sel) && bordered(n.parentElement.closest(sel)))
        .map((n) => `${n.className} inside ${n.parentElement.closest(sel).className}`);
    });
    expect(bad, hash).toEqual([]);
  }
});

test('VQA-SEO site-wide head: indexable catalog, noindex private, sitemap/robots', async ({ page, request }) => {
  const head = () => page.evaluate(() => ({
    title: document.title,
    canonical: document.querySelector('link[rel="canonical"][data-seo]')?.href || null,
    robots: document.querySelector('meta[name="robots"][data-seo]')?.content || null,
    jsonLd: [...document.querySelectorAll('script[type="application/ld+json"][data-seo]')]
      .map((n) => JSON.parse(n.textContent)['@type']),
  }));
  await page.goto('/mock-site.html#/'); let h = await head();
  expect(h.robots).toBe('index, follow'); expect(h.jsonLd).toEqual(expect.arrayContaining(['Organization', 'WebSite']));
  await page.goto('/mock-site.html#/product/SKU-NIT-100'); h = await head();
  expect(h.canonical).toContain('/product/SKU-NIT-100'); expect(h.jsonLd).toContain('Product');
  await page.goto('/mock-site.html#/search?q=gloves'); h = await head();
  expect(h.robots).toContain('noindex'); expect(h.canonical).not.toContain('?');
  for (const hash of ['#/cart', '#/checkout', '#/login', '#/orders', '#/profile']) {
    await page.goto(`/mock-site.html${hash}`); h = await head();
    expect(h.robots, hash).toBe('noindex, nofollow'); expect(h.canonical, hash).toBeNull();
  }
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('/product/SKU-NIT-100'); expect(sitemap).not.toContain('/cart');
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('Disallow: /cart'); expect(robots).toContain('Sitemap:');
});

test('honest states: direct confirmation and unknown order show no fixture order', async ({ page }) => {
  await page.goto('/mock-site.html#/confirmation');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('No recent order to confirm');
  const confirmationText = await page.locator('main').innerText();
  expect(confirmationText).not.toMatch(/ORD-\d{4}-\d+/); // no sample order presented as the user's
  await page.goto('/mock-site.html#/order/ORD-99999');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Order not found');
  await expect(page.getByText(/could not find an order with ID ORD-99999/)).toBeVisible();
  const detailText = await page.locator('main').innerText();
  expect(detailText).not.toContain(orderDetailBff.fixtures[0].orderNumber);
});

test('request quote is an honest panel flow, never checkout or an order', async ({ page }) => {
  // Product context (price-on-request PDP).
  await page.goto('/mock-site.html#/product/SKU-MSK-N95');
  await page.getByRole('button', { name: /Request quote for N95 Respirator/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Request a quote');
  await expect(page.locator('[data-mock-route="product"]')).toBeVisible(); // still on PDP, not checkout
  await expect(page.getByText(/N95 Respirator.*SKU-MSK-N95.*× 1/)).toBeVisible();
  await expect(page.getByText(/does not place an order or start checkout/)).toBeVisible();
  await page.getByRole('button', { name: 'Send quote request' }).click();
  await expect(page.getByText('Enter a valid email')).toBeVisible();
  await page.getByLabel('Email Address').fill('buyer' + '@' + 'example.com');
  await page.getByRole('button', { name: 'Send quote request' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Quote request sent');
  await expect(page.getByText(/No order was placed and no checkout was started/)).toBeVisible();
  await page.getByRole('button', { name: 'Back to shopping' }).click();
  await expect(page.getByRole('button', { name: /Request quote for N95 Respirator/ })).toBeVisible();
  // Cart context.
  await page.goto('/mock-site.html#/cart');
  await page.getByRole('button', { name: 'Request quote for your cart' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Request a quote');
  await expect(page.locator('[data-mock-route="cart"]')).toBeVisible();
  await expect(page.getByText(/Nitrile Exam Gloves.*SKU-NIT-100.*× 2/)).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('button', { name: 'Checkout', exact: true })).toBeVisible();
});

test('two placed orders get distinct identities; new order detail is its own', async ({ page }) => {
  const placeOrder = async () => {
    await page.getByRole('button', { name: 'Checkout', exact: true }).click();
    await expect(page.locator('[data-mock-route="checkout"]')).toBeVisible();
    await page.getByLabel('Email Address').fill('buyer' + '@' + 'example.com');
    await page.getByRole('button', { name: 'Place Order' }).click();
    await expect(page.locator('[data-mock-route="confirmation"]')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Order Confirmed');
    return (await page.locator('main').innerText()).match(/ORD-\d{4}-\d+/)[0];
  };
  await page.goto('/mock-site.html#/cart');
  const first = await placeOrder();
  expect(first).toBe(NEXT_ORDER);
  // Refill the cart and place a second order in the same session.
  await page.getByRole('link', { name: 'Continue shopping' }).click();
  await page.getByRole('button', { name: 'Add to cart' }).first().click();
  await page.getByRole('link', { name: /Cart/ }).click();
  const second = await placeOrder();
  expect(second).not.toBe(first);
  expect(Number(second.split('-').pop())).toBe(Number(first.split('-').pop()) + 1);
  await page.getByRole('link', { name: 'View orders' }).click();
  await expect(page.getByRole('link', { name: first })).toHaveCount(1);
  await expect(page.getByRole('link', { name: second })).toHaveCount(1);
  await page.getByRole('link', { name: second }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Order ${second}`);
  await expect(page.locator('main')).not.toContainText('Tracking Number'); // not a fixture order
});

test('checkout timer cancellation: cart, Back and double-click do not place stale orders', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/mock-site.html#/cart');
  await expect(page.locator('[data-mock-route="cart"]')).toBeVisible();
  const cartCount = () => page.locator('[data-mock-site]').getAttribute('data-cart-count');
  const go = async (hash) => {
    await page.evaluate((h) => { window.location.hash = h; }, hash);
    await expect(page.locator('[data-mock-route]')).toBeVisible();
  };
  const orderCount = async () => {
    await go('#/orders');
    await expect(page.locator('[data-mock-route="orders"]')).toBeVisible();
    return page.locator('[data-mock-route="orders"] tbody tr').count();
  };
  const startCheckout = async () => {
    await go('#/cart');
    await expect(page.locator('[data-mock-route="cart"]')).toBeVisible();
    await page.getByRole('button', { name: 'Checkout', exact: true }).click();
    await expect(page.locator('[data-mock-route="checkout"]')).toBeVisible();
    await page.getByLabel('Email Address').fill('buyer' + '@' + 'example.com');
  };

  const baselineOrders = await orderCount();
  const baselineCart = await cartCount();

  // Submit, navigate to cart within the 600 ms window, wait past it: no order.
  await startCheckout();
  await page.getByRole('button', { name: 'Place Order' }).click();
  await go('#/cart');
  await page.waitForTimeout(1000);
  await expect(page.locator('[data-mock-route="cart"]')).toBeVisible();
  await expect(page.locator('[data-mock-site]')).toHaveAttribute('data-cart-count', baselineCart);
  expect(await orderCount()).toBe(baselineOrders);

  // Submit then browser Back to cart within the window: no order.
  await startCheckout();
  await page.getByRole('button', { name: 'Place Order' }).click();
  await page.goBack();
  await expect(page.locator('[data-mock-route="cart"]')).toBeVisible();
  await page.waitForTimeout(1000);
  await expect(page.locator('[data-mock-route="cart"]')).toBeVisible();
  await expect(page.locator('[data-mock-site]')).toHaveAttribute('data-cart-count', baselineCart);
  expect(await orderCount()).toBe(baselineOrders);

  // Double-click Place Order: one order only, not two or a stale one.
  await startCheckout();
  await page.getByRole('button', { name: 'Place Order' }).dblclick();
  await expect(page.locator('[data-mock-route="confirmation"]')).toBeVisible();
  await page.waitForTimeout(1000);
  expect(await orderCount()).toBe(baselineOrders + 1);
});
