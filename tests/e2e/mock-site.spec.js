import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const pagesCatalog = JSON.parse(fs.readFileSync(path.join(root, 'src/generated/storefront-pages.json'), 'utf8')).pages;
const pageInfo = (screenId) => pagesCatalog.find((page) => page.id === screenId);
const messageFor = (screenId, stateId) => pageInfo(screenId).states.find((state) => state.stateId === stateId).message;

async function expectRoute(page, routeKey, screenId, stateId) {
  await expect(page.locator(`[data-mock-route="${routeKey}"]`)).toHaveCount(1);
  const root = page.locator(`[data-page-screen="${screenId}"][data-page-state="${stateId}"]`);
  await expect(root).toBeVisible();
  await expect(root.locator('.storefront-page-title')).toHaveText(pageInfo(screenId).title);
  await expect(root.locator('[data-testid="page-synthetic-notice"]')).toContainText('All preview data is synthetic');
  await expect(root.locator('.preview-header')).toHaveCount(0);
  await expect(root.locator('[data-testid="page-review-disclosure"]')).toHaveCount(0);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
  return root;
}

test('interactive synthetic storefront journey works on desktop and mobile with axe 0', async ({ page }) => {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.goto('/mock-site.html');
    await expect(page.locator('[data-mock-site]')).toBeVisible();

    let root = await expectRoute(page, 'home', 'SCR-012', 'ready');
    await expect(root.locator('.screen-gap-badge')).toHaveCount(3);
    await expect(page.getByText(messageFor('SCR-012', 'ready'), { exact: true })).toHaveCount(1);
    await expect(root.getByRole('link')).toHaveCount(6);

    await page.getByRole('link', { name: 'Catalog' }).click();
    await expect(page).toHaveURL(/#\/catalog$/);
    root = await expectRoute(page, 'catalog', 'SCR-013', 'populated');
    await expect(page.getByText(messageFor('SCR-013', 'populated'), { exact: true })).toHaveCount(1);
    await expect(root.locator('.screen-gap-badge')).toHaveCount(0);

    await page.getByRole('link', { name: 'Product' }).click();
    await expect(page).toHaveURL(/#\/product$/);
    root = await expectRoute(page, 'product', 'SCR-015', 'available');
    await expect(root.locator('[data-testid="pdp-action-note"]')).toContainText('temporary browser-only cart memory');
    const addToCart = root.getByRole('button', { name: 'Add to cart' });
    await expect(addToCart).toBeEnabled();
    await addToCart.click();
    await expect(page.locator('[data-mock-route="product"]')).toHaveAttribute('data-cart-count', '1');
    await expect(page.getByRole('link', { name: 'Cart (1)' })).toBeVisible();

    await page.getByRole('link', { name: 'Cart (1)' }).click();
    await expect(page).toHaveURL(/#\/cart$/);
    root = await expectRoute(page, 'cart', 'SCR-001', 'populated');
    await expect(root.locator('.screen-gap-badge')).toHaveCount(1);
    await expect(page.getByText(messageFor('SCR-001', 'populated'), { exact: true })).toHaveCount(1);
    const checkoutButton = root.getByRole('button', { name: 'Checkout button' });
    await expect(checkoutButton).toBeEnabled();
    await checkoutButton.click();
    await expect(page).toHaveURL(/#\/checkout$/);

    root = await expectRoute(page, 'checkout', 'SCR-002', 'ready');
    await expect(root.locator('.screen-gap-badge')).toHaveCount(3);
    await expect(page.getByRole('button', { name: 'Primary action' })).toHaveCount(0);
    await expect(root.locator('.screen-action-placeholder')).toHaveCount(1);

    await page.getByRole('link', { name: 'Orders' }).click();
    await expect(page).toHaveURL(/#\/orders$/);
    root = await expectRoute(page, 'orders', 'SCR-027', 'populated');
    await expect(page.getByText(messageFor('SCR-027', 'populated'), { exact: true })).toHaveCount(1);

    await page.getByRole('link', { name: 'Cart (1)' }).click();
    root = await expectRoute(page, 'cart', 'SCR-001', 'populated');
    await root.getByRole('button', { name: 'Remove cart line' }).click();
    await expect(page.locator('[data-mock-route="cart"]')).toHaveAttribute('data-cart-count', '0');
    root = await expectRoute(page, 'cart', 'SCR-001', 'empty');
    await expect(page.getByText(messageFor('SCR-001', 'empty'), { exact: true })).toHaveCount(1);
    await expect(root.locator('.screen-gap-badge')).toHaveCount(1);
    await expect(root.getByRole('button', { name: 'Checkout button' })).toBeDisabled();
    await expect(page.getByRole('link', { name: 'Cart', exact: true })).toBeVisible();
  }
});
