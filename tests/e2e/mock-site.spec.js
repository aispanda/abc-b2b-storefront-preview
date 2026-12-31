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
  await expect(pageRoot.locator('[data-testid="page-synthetic-notice"]')).toContainText('All preview data is synthetic');
  await expect(pageRoot.locator('.preview-header')).toHaveCount(0);
  await expect(pageRoot.locator('[data-testid="page-review-disclosure"]')).toHaveCount(0);
  await expect(page.getByTestId('preview-disclaimer')).toBeVisible();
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
    await expect(page.locator('[data-mock-site]')).toBeVisible();
    await expect(page.getByTestId('preview-disclaimer')).toBeInViewport();

    let pageRoot = await expectRoute(page, 'home', 'SCR-012', 'ready');
    await expect(pageRoot.locator('.screen-gap-badge')).toHaveCount(3);
    await expect(pageRoot.locator('.screen-gap-note')).toHaveCount(3);
    await expect(page.getByText(messageFor('SCR-012', 'ready'), { exact: true })).toHaveCount(1);
    await expect(pageRoot.getByRole('link')).toHaveCount(6);

    const catalogLink = page.getByRole('link', { name: 'Catalog' });
    await catalogLink.focus();
    await catalogLink.press('Enter');
    await expect(page).toHaveURL(/#\/catalog$/);
    pageRoot = await expectRoute(page, 'catalog', 'SCR-013', 'populated');
    await expect(page.locator('#mock-site-page-title')).toBeFocused();
    await expect(page.getByText(messageFor('SCR-013', 'populated'), { exact: true })).toHaveCount(1);
    await expect(pageRoot.locator('.screen-gap-badge')).toHaveCount(0);

    await page.getByRole('link', { name: 'Product' }).click();
    await expect(page).toHaveURL(/#\/product$/);
    pageRoot = await expectRoute(page, 'product', 'SCR-015', 'available');
    await expect(page.locator('#mock-site-page-title')).toBeFocused();
    await expect(pageRoot.locator('[data-testid="pdp-action-note"]')).toContainText('temporary browser-only cart memory');
    await expect(pageRoot.locator('button')).toHaveCount(1);
    await expect(pageRoot.getByRole('button', { name: 'Request quote' })).toHaveCount(0);
    await expect(pageRoot.getByRole('button', { name: 'Add selected products' })).toHaveCount(0);
    await expect(pageRoot.locator('.screen-action-example')).toHaveCount(2);
    await expect(pageRoot.getByLabel('Size')).toBeDisabled();
    await expect(pageRoot.getByText('Illustrative only — variation selection is not connected in this mock.')).toBeVisible();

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
    await expect(page.getByRole('link', { name: 'Cart (10)' })).toBeVisible();

    await page.getByRole('link', { name: 'Cart (10)' }).click();
    await expect(page).toHaveURL(/#\/cart$/);
    pageRoot = await expectRoute(page, 'cart', 'SCR-001', 'populated');
    await expect(page.locator('#mock-site-page-title')).toBeFocused();
    await expect(page.locator('[data-mock-route="cart"]')).toHaveAttribute('data-cart-count', '10');
    await expect(pageRoot.locator('.screen-gap-badge')).toHaveCount(1);
    await expect(page.getByText(messageFor('SCR-001', 'populated'), { exact: true })).toHaveCount(1);
    await expect(pageRoot.locator('[data-dp="DP-123"] dd')).toHaveText(componentFixtures.product.title);
    await expect(pageRoot.locator('[data-dp="DP-124"] dd')).toHaveText('10');
    await expect(pageRoot.locator('[data-dp="DP-126"] dd')).toHaveText('Fixture example — not calculated');
    await expect(pageRoot.locator('[data-dp="DP-128"] dd')).toHaveText('Fixture example — not calculated');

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

    await page.evaluate(() => history.back());
    await expect(page).toHaveURL(/#\/cart$/);
    await expectRoute(page, 'cart', 'SCR-001', 'populated');
    await page.evaluate(() => history.forward());
    await expect(page).toHaveURL(/#\/checkout$/);
    await expectRoute(page, 'checkout', 'SCR-002', 'ready');

    await page.getByRole('link', { name: 'Orders' }).click();
    await expect(page).toHaveURL(/#\/orders$/);
    pageRoot = await expectRoute(page, 'orders', 'SCR-027', 'populated');
    await expect(page.getByText(messageFor('SCR-027', 'populated'), { exact: true })).toHaveCount(1);

    await page.getByRole('link', { name: 'Cart (10)' }).click();
    pageRoot = await expectRoute(page, 'cart', 'SCR-001', 'populated');
    await pageRoot.getByRole('button', { name: 'Remove cart line' }).click();
    await expect(page.locator('[data-mock-route="cart"]')).toHaveAttribute('data-cart-count', '0');
    pageRoot = await expectRoute(page, 'cart', 'SCR-001', 'empty');
    await expect(page.locator('#mock-site-page-title')).toBeFocused();
    await expect(page.getByText(messageFor('SCR-001', 'empty'), { exact: true })).toHaveCount(1);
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
    await expect(direct.getByRole('button', { name: 'Primary action' })).toHaveCount(0);
    await expect(pageRoot.locator('.screen-action-placeholder')).toHaveCount(1);
    await direct.goto('/mock-site.html#/orders');
    pageRoot = await expectRoute(direct, 'orders', 'SCR-027', 'populated');
    await expect(pageRoot.locator('[data-testid="page-synthetic-notice"]')).toBeVisible();
    await direct.goto('/mock-site.html#/unknown');
    await expectRoute(direct, 'home', 'SCR-012', 'ready');
    await expect(direct).toHaveURL(/#\/$/);
    await direct.goto('/mock-site.html#/product');
    pageRoot = await expectRoute(direct, 'product', 'SCR-015', 'available');
    await pageRoot.getByLabel('Quantity').fill('4');
    await pageRoot.getByLabel('Quantity').press('Tab');
    await pageRoot.getByRole('button', { name: 'Add to cart' }).click();
    await expect(direct.locator('[data-mock-route="product"]')).toHaveAttribute('data-cart-count', '4');
    await direct.goto('/mock-site.html#/cart');
    await expectRoute(direct, 'cart', 'SCR-001', 'populated');
    await direct.reload();
    await expectRoute(direct, 'cart', 'SCR-001', 'empty');
    await direct.goto('/mock-site.html#/cart');
    await expectRoute(direct, 'cart', 'SCR-001', 'empty');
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
    session: sessionStorage.length,
    cookie: document.cookie,
  }));
  expect(storage).toEqual({ local: 0, session: 0, cookie: '' });
});
