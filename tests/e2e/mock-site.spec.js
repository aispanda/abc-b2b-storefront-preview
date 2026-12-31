import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const pagesCatalog = JSON.parse(fs.readFileSync(path.join(root, 'src/generated/storefront-pages.json'), 'utf8')).pages;
const componentFixtures = JSON.parse(fs.readFileSync(path.join(root, 'fixtures/storefront-components.fixtures.json'), 'utf8'));
const pageInfo = (screenId) => pagesCatalog.find((page) => page.id === screenId);
const messageFor = (screenId, stateId) => pageInfo(screenId).states.find((state) => state.stateId === stateId).message;

async function expectRoute(page, routeKey, screenId, stateId) {
  await expect(page.locator(`[data-mock-route="${routeKey}"]`)).toHaveCount(1);
  const pageRoot = page.locator(`[data-page-screen="${screenId}"][data-page-state="${stateId}"]`);
  await expect(pageRoot).toBeVisible();
  await expect(pageRoot.locator('.storefront-page-title')).toHaveText(pageInfo(screenId).title);
  await expect(page.getByTestId('preview-disclaimer')).toBeVisible();
  await expect(page.getByTestId('preview-disclaimer')).toContainText('All preview data is synthetic');
  await expect(pageRoot.locator('.preview-header')).toHaveCount(0);
  await expect(pageRoot.locator('[data-testid="page-review-disclosure"]')).toHaveCount(0);
  await expect(page).toHaveTitle(`${pageInfo(screenId).title} | Synthetic Storefront mock site`);
  await expect(pageRoot.locator('.storefront-nav a[aria-current="page"]')).toHaveCount(1);
  await expect(pageRoot.locator('.storefront-nav a[aria-current="page"]')).toHaveCSS('text-decoration-line', 'underline');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
  return pageRoot;
}

test('interactive synthetic storefront journey works on desktop and mobile with axe 0', async ({ page }) => {
  const requests = [];
  page.on('request', (request) => requests.push({ url: request.url(), method: request.method() }));

  for (const width of [1280, 390]) {
    const height = width === 390 ? 844 : 900;
    await page.setViewportSize({ width, height });
    await page.goto('/mock-site.html');
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    await expect(page.locator('[data-mock-site]')).toBeVisible();
    await expect(page.getByTestId('preview-disclaimer')).toBeInViewport();

    let pageRoot = await expectRoute(page, 'home', 'SCR-012', 'ready');
    await expect(pageRoot.locator('.screen-gap-badge')).toHaveCount(3);
    await expect(pageRoot.locator('.screen-gap-note')).toHaveCount(3);
    await expect(page.getByText(messageFor('SCR-012', 'ready'), { exact: true })).toHaveCount(1);
    await expect(pageRoot.getByTestId('mock-route-notice')).toContainText('gap placeholder in this demo');
    await expect(pageRoot.getByRole('link')).toHaveCount(6);

    const catalogLink = page.getByRole('link', { name: 'Catalog' });
    await catalogLink.focus();
    await catalogLink.press('Enter');
    await expect(page).toHaveURL(/#\/catalog$/);
    pageRoot = await expectRoute(page, 'catalog', 'SCR-013', 'populated');
    await expect(page.locator('#mock-site-page-title')).toBeFocused();
    await expect(page.getByText(messageFor('SCR-013', 'populated'), { exact: true })).toHaveCount(1);
    await expect(pageRoot.locator('.screen-gap-badge')).toHaveCount(0);
    await expect(pageRoot.getByTestId('mock-route-notice')).toContainText('Only one synthetic catalog item');
    await expect(pageRoot.locator('[data-component="CMP-138"]')).toHaveCount(0);
    await expect(pageRoot.locator('[data-dp="DP-147"] dt')).toHaveText('Product');
    await expect(pageRoot.locator('[data-dp="DP-147"] dd')).toHaveText(componentFixtures.product.title);
    await expect(pageRoot.locator('[data-dp="DP-148"] dt')).toHaveText('Price');
    await expect(pageRoot.locator('[data-dp="DP-148"] dd')).toHaveText(componentFixtures.product.price);
    await pageRoot.getByRole('button', { name: `View ${componentFixtures.product.title}` }).click();
    await expect(page).toHaveURL(/#\/product$/);
    pageRoot = await expectRoute(page, 'product', 'SCR-015', 'available');
    await expect(page.locator('#mock-site-page-title')).toBeFocused();
    await expect(pageRoot.locator('[data-testid="pdp-action-note"]')).toContainText('temporary browser-only cart memory');
    await expect(pageRoot.locator('button')).toHaveCount(1);
    await expect(pageRoot.getByRole('button', { name: 'Request quote' })).toHaveCount(0);
    await expect(pageRoot.getByRole('button', { name: 'Add selected products' })).toHaveCount(0);
    await expect(pageRoot.locator('.screen-action-example')).toHaveCount(2);
    await expect(pageRoot.getByLabel('Size')).toHaveCount(0);
    await expect(pageRoot.getByText('Size in this demo: Medium — variation selection is not connected.')).toBeVisible();
    await expect(pageRoot.getByText('Example only — these bundle items are not included in your cart.')).toBeVisible();

    const input = pageRoot.getByLabel('Quantity');
    const addToCart = pageRoot.getByRole('button', { name: 'Add to cart' });
    await input.fill('7');
    await input.press('Tab');
    await expect(addToCart).toBeDisabled();
    await expect(page.locator('[data-mock-route="product"]')).toHaveAttribute('data-cart-count', '0');
    await input.fill('10');
    await input.press('Tab');
    await expect(addToCart).toBeEnabled();
    await addToCart.click();
    await expect(page.locator('[data-mock-route="product"]')).toHaveAttribute('data-cart-count', '10');
    await expect(pageRoot.getByTestId('mock-live-status')).toHaveText('Added 10 units to temporary cart. Cart now holds 10 units.');
    await expect(page.getByRole('link', { name: 'Cart · 10 units' })).toBeVisible();

    await page.getByRole('link', { name: 'Cart · 10 units' }).click();
    await expect(page).toHaveURL(/#\/cart$/);
    pageRoot = await expectRoute(page, 'cart', 'SCR-001', 'populated');
    await expect(page.locator('#mock-site-page-title')).toBeFocused();
    await expect(page.locator('[data-mock-route="cart"]')).toHaveAttribute('data-cart-count', '10');
    await expect(pageRoot.locator('.screen-gap-badge')).toHaveCount(1);
    await expect(page.getByText(messageFor('SCR-001', 'populated'), { exact: true })).toHaveCount(1);
    await expect(pageRoot.getByTestId('mock-route-notice')).toContainText('persists in this browser tab across reloads');
    await expect(pageRoot.locator('[data-component="CMP-121"]')).toHaveCount(0);
    await expect(pageRoot.locator('[data-dp="DP-123"] dt')).toHaveText('Product');
    await expect(pageRoot.locator('[data-dp="DP-123"] dd')).toHaveText(componentFixtures.product.title);
    await expect(pageRoot.locator('[data-dp="DP-124"] dt')).toHaveText('Quantity');
    await expect(pageRoot.locator('[data-dp="DP-124"] dd')).toHaveText('10');
    await expect(pageRoot.locator('[data-dp="DP-125"] dt')).toHaveText('Demo line total');
    await expect(pageRoot.locator('[data-dp="DP-125"] dd')).toHaveText('$240.00');
    await expect(pageRoot.locator('[data-dp="DP-126"] dt')).toHaveText('Demo subtotal');
    await expect(pageRoot.locator('[data-dp="DP-126"] dd')).toHaveText('$240.00');
    const cartOrder = await pageRoot.locator('.screen-page-body > .screen-component').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-component')));
    expect(cartOrder.indexOf('CMP-115')).toBeLessThan(cartOrder.indexOf('CMP-124'));
    expect(cartOrder.indexOf('CMP-124')).toBeLessThan(cartOrder.indexOf('CMP-120'));

    const checkoutButton = pageRoot.getByRole('button', { name: 'Checkout button' });
    await expect(checkoutButton).toBeEnabled();
    await checkoutButton.click();
    await expect(page).toHaveURL(/#\/checkout$/);
    pageRoot = await expectRoute(page, 'checkout', 'SCR-002', 'ready');
    await expect(page.locator('#mock-site-page-title')).toBeFocused();
    await expect(pageRoot.locator('.screen-gap-badge')).toHaveCount(3);
    await expect(pageRoot.locator('.screen-gap-note')).toHaveCount(3);
    await expect(page.getByRole('button', { name: 'Primary action' })).toHaveCount(0);
    await expect(pageRoot.locator('.screen-action-placeholder')).toHaveCount(1);
    await expect(pageRoot.getByTestId('mock-route-notice')).toContainText('Synthetic checkout demo');
    await expect(pageRoot.getByTestId('mock-route-notice')).toContainText('cart currently holds 10 units');
    const checkoutSummary = pageRoot.getByTestId('mock-checkout-summary');
    await expect(checkoutSummary).toBeVisible();
    await expect(checkoutSummary).toContainText(componentFixtures.product.title);
    await expect(checkoutSummary).toContainText('10 units');
    await expect(checkoutSummary).toContainText('$240.00');
    await expect(checkoutSummary).toContainText('No tax, shipping or promotions are calculated');

    await page.evaluate(() => history.back());
    await expect(page).toHaveURL(/#\/cart$/);
    await expectRoute(page, 'cart', 'SCR-001', 'populated');
    await page.evaluate(() => history.forward());
    await expect(page).toHaveURL(/#\/checkout$/);
    pageRoot = await expectRoute(page, 'checkout', 'SCR-002', 'ready');
    await pageRoot.getByTestId('mock-complete-checkout').click();
    await expect(page).toHaveURL(/#\/orders$/);
    pageRoot = await expectRoute(page, 'orders', 'SCR-027', 'populated');
    await expect(page.locator('[data-mock-route="orders"]')).toHaveAttribute('data-order-count', '1');
    await expect(pageRoot.getByTestId('mock-route-notice')).toContainText('Synthetic demo order created');
    const orderSummary = pageRoot.getByTestId('mock-order-summary');
    await expect(orderSummary).toBeVisible();
    await expect(orderSummary).toContainText('DEMO-0001');
    await expect(orderSummary).toContainText(componentFixtures.product.title);
    await expect(orderSummary).toContainText('10 units');
    await expect(orderSummary).toContainText('$240.00');
    await expect(orderSummary).toContainText('No payment, fulfillment, shipping or real transaction was created.');

    await page.getByRole('link', { name: 'Product' }).click();
    pageRoot = await expectRoute(page, 'product', 'SCR-015', 'available');
    await pageRoot.getByLabel('Quantity').fill('4');
    await pageRoot.getByLabel('Quantity').press('Tab');
    await pageRoot.getByRole('button', { name: 'Add to cart' }).click();
    await expect(pageRoot.getByTestId('mock-live-status')).toHaveText('Added 4 units to temporary cart. Cart now holds 4 units.');
    await page.getByRole('link', { name: 'Cart · 4 units' }).click();
    pageRoot = await expectRoute(page, 'cart', 'SCR-001', 'populated');
    await pageRoot.getByRole('button', { name: 'Remove cart line' }).click();
    await expect(page.locator('[data-mock-route="cart"]')).toHaveAttribute('data-cart-count', '0');
    pageRoot = await expectRoute(page, 'cart', 'SCR-001', 'empty');
    await expect(page.locator('#mock-site-page-title')).toBeFocused();
    await expect(page.getByText(messageFor('SCR-001', 'empty'), { exact: true })).toHaveCount(1);
    await expect(pageRoot.getByTestId('mock-live-status')).toHaveText('Removed the cart line. Temporary cart is empty.');
    await expect(pageRoot.locator('.screen-gap-badge')).toHaveCount(1);
    await expect(pageRoot.getByRole('button', { name: 'Checkout button' })).toBeDisabled();
    await expect(page.getByRole('link', { name: 'Cart', exact: true })).toBeVisible();

    const direct = await page.context().newPage();
    await direct.setViewportSize({ width, height });
    await direct.goto('/mock-site.html#/checkout');
    pageRoot = await expectRoute(direct, 'checkout', 'SCR-002', 'ready');
    await expect(direct.locator('[data-mock-route="checkout"]')).toHaveAttribute('data-cart-count', '0');
    await expect(pageRoot.locator('.screen-gap-badge')).toHaveCount(3);
    await expect(pageRoot.locator('.screen-gap-note')).toHaveCount(3);
    await expect(pageRoot.getByTestId('mock-route-notice')).toContainText('your cart is empty');
    await expect(pageRoot.getByTestId('mock-checkout-summary')).toContainText('Your cart is empty');
    await expect(pageRoot.getByTestId('mock-complete-checkout')).toHaveCount(0);
    await expect(direct.getByRole('button', { name: 'Primary action' })).toHaveCount(0);
    await expect(pageRoot.locator('.screen-action-placeholder')).toHaveCount(1);
    await direct.goto('/mock-site.html#/orders');
    pageRoot = await expectRoute(direct, 'orders', 'SCR-027', 'empty');
    await expect(direct.locator('[data-testid="preview-disclaimer"]')).toBeVisible();
    await expect(pageRoot.getByTestId('mock-route-notice')).toContainText('No orders are created or stored');
    await expect(pageRoot.getByTestId('mock-order-summary')).toHaveCount(0);
    await direct.goto('/mock-site.html#/unknown');
    await expectRoute(direct, 'home', 'SCR-012', 'ready');
    await expect(direct).toHaveURL(/#\/$/);
    await expect(direct.getByTestId('mock-route-notice')).toContainText('Page not found — returned to Home.');

    await direct.goto('/mock-site.html#/product');
    pageRoot = await expectRoute(direct, 'product', 'SCR-015', 'available');
    await pageRoot.getByLabel('Quantity').fill('4');
    await pageRoot.getByLabel('Quantity').press('Tab');
    await pageRoot.getByRole('button', { name: 'Add to cart' }).click();
    await expect(pageRoot.getByTestId('mock-live-status')).toHaveText('Added 4 units to temporary cart. Cart now holds 4 units.');
    await expect(direct.locator('[data-mock-route="product"]')).toHaveAttribute('data-cart-count', '4');
    await direct.goto('/mock-site.html#/cart');
    pageRoot = await expectRoute(direct, 'cart', 'SCR-001', 'populated');
    await expect(pageRoot.locator('[data-dp="DP-124"] dd')).toHaveText('4');
    await expect(pageRoot.locator('[data-dp="DP-126"] dd')).toHaveText('$96.00');
    await direct.reload();
    await expectRoute(direct, 'cart', 'SCR-001', 'populated');
    await expect(direct.locator('[data-dp="DP-124"] dd')).toHaveText('4');
    await expect(direct.locator('[data-dp="DP-126"] dd')).toHaveText('$96.00');

    const fresh = await page.context().newPage();
    await fresh.setViewportSize({ width, height });
    await fresh.goto('/mock-site.html#/cart');
    await expectRoute(fresh, 'cart', 'SCR-001', 'empty');
    await fresh.close();
    await direct.close();
  }

  const origin = new URL(page.url()).origin;
  for (const request of requests) {
    expect(request.method).toBe('GET');
    expect(request.url.startsWith(origin)).toBe(true);
    expect(request.url).toMatch(/\/mock-site\.html(#.*)?$|\/assets\/mock-site\./);
  }
  const storage = await page.evaluate(() => ({
    local: localStorage.length,
    sessionKeys: Object.keys(sessionStorage),
    sessionValid: Object.values(sessionStorage).every((value) => {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed);
    }),
    cookie: document.cookie,
  }));
  expect(storage.local).toBe(0);
  expect(storage.cookie).toBe('');
  expect(storage.sessionKeys.every((key) => key.startsWith('synthetic-store-'))).toBe(true);
  expect(storage.sessionValid).toBe(true);
});
