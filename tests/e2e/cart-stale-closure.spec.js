import { test, expect } from '@playwright/test';

// Stale cart closure regression: a typed quantity still inside the
// 250ms debounce window must never resurrect a line that was deleted
// before the pending QtyStepper flush fired (timer or unmount flush).
// The trash click is dispatched without moving focus on purpose: a
// focus-moving click blurs the quantity input first, and the blur
// flush would commit the quantity and mask the stale-closure path
// (pending flush applying a captured pre-delete cart snapshot).
test('cart: type qty then immediately trash — pending flush does not resurrect, Undo restores typed qty', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/mock-site.html#/cart');
  const qty = page.getByLabel(/Quantity for Nitrile/);
  await expect(qty).toHaveValue('2');

  // Arm the 250ms debounce with a typed quantity, then delete the
  // line immediately, while the flush is still pending.
  await qty.fill('21');
  await page.getByRole('button', { name: /Remove .* from cart/ }).dispatchEvent('click');
  await expect(page.getByText('Your cart is empty.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Undo' })).toBeVisible();

  // Wait well past the debounce window: neither the timer flush nor
  // the QtyStepper unmount flush may bring the deleted line back.
  await page.waitForTimeout(600);
  await expect(page.getByText('Your cart is empty.')).toBeVisible();
  await expect(page.getByLabel(/Quantity for Nitrile/)).toHaveCount(0);
  await expect(page.locator('[data-cart-count="0"]')).toBeVisible();

  // Undo still works and restores the typed quantity, not a stale one.
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByLabel(/Quantity for Nitrile/)).toHaveValue('21');
  await page.waitForTimeout(400);
  await expect(page.getByLabel(/Quantity for Nitrile/)).toHaveValue('21');
});

test('cart: type qty then trash via normal click — line stays gone after debounce, Undo works', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/mock-site.html#/cart');
  const qty = page.getByLabel(/Quantity for Nitrile/);
  await expect(qty).toHaveValue('2');
  await qty.fill('9');
  await page.getByRole('button', { name: /Remove .* from cart/ }).click();
  await expect(page.getByText('Your cart is empty.')).toBeVisible();
  await page.waitForTimeout(600);
  await expect(page.getByText('Your cart is empty.')).toBeVisible();
  await expect(page.getByLabel(/Quantity for Nitrile/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByLabel(/Quantity for Nitrile/)).toHaveValue('9');
});
