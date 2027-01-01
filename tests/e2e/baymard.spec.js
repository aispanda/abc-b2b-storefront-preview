import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Baymard micro-interactions: cart debounce/select/minus-to-zero/undo/
// 44px mobile targets; PLP counts, chips, mobile Filters drawer.
test('cart: debounce typing, focus select, minus to zero, undo', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/mock-site.html#/cart');
  const qty = page.getByLabel(/Quantity for Nitrile/);
  await expect(qty).toHaveValue('2');
  await expect(page.getByText('$36.98').first()).toBeVisible();
  // Focus auto-selects: typing replaces "2" (would become 221 if not).
  await qty.click();
  // Typing "21": no commit on "2" inside the 250ms debounce window.
  await qty.pressSequentially('21', { delay: 30 });
  await page.waitForTimeout(40);
  // Instant (non-retrying) count inside the 250ms window: not yet committed.
  expect(await page.getByText('$388.29').count()).toBe(0);
  await expect(qty).toHaveValue('21');
  await expect(page.getByText('$388.29').first()).toBeVisible({ timeout: 2000 }); // auto-updated, no Update button
  await expect(page.getByRole('button', { name: 'Update', exact: true })).toHaveCount(0);
  // Minus at quantity 1 removes the line; Undo restores it.
  await qty.fill('1');
  await page.waitForTimeout(400); // debounce commits qty=1, totals auto-update
  await page.getByRole('button', { name: /Decrease quantity/ }).click();
  await expect(page.getByText(/was removed from your cart/)).toBeVisible();
  await expect(page.getByText('Your cart is empty.')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByLabel(/Quantity for Nitrile/)).toHaveValue('1');
  // Trash removal also offers Undo.
  await page.getByRole('button', { name: /Remove .* from cart/ }).click();
  await expect(page.getByRole('button', { name: 'Undo' })).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByLabel(/Quantity for Nitrile/)).toHaveValue('1');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('cart: blur/checkout flush pending qty; invalid reverts, max snaps, zero undoes', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/mock-site.html#/cart');
  const qty = page.getByLabel(/Quantity for Nitrile/);
  // Type then click Checkout inside the 250ms debounce window: the
  // pending quantity must flush, not be lost on navigation.
  await qty.fill('3');
  await page.getByRole('button', { name: 'Checkout', exact: true }).click();
  await expect(page.locator('[data-mock-route="checkout"]')).toBeVisible();
  await expect(page.getByText(/Nitrile Exam Gloves.*× 3/)).toBeVisible();
  await expect(page.getByText('Subtotal (3 items)')).toBeVisible();
  await page.goto('/mock-site.html#/cart');
  await expect(qty).toHaveValue('3');
  // Invalid typed value reverts on blur instead of committing.
  await qty.fill('2.5');
  await qty.press('Tab');
  await expect(qty).toHaveValue('3');
  await expect(page.getByText('Subtotal (3 items)')).toBeVisible();
  // Empty reverts; above-max snaps visibly to the rule maximum.
  await qty.fill('');
  await qty.press('Tab');
  await expect(qty).toHaveValue('3');
  await qty.fill('999');
  await qty.press('Tab');
  await expect(qty).toHaveValue('100');
  await expect(page.getByText('Subtotal (100 items)')).toBeVisible();
  // Typed zero removes with Undo (Baymard minus-to-zero preserved).
  await qty.fill('0');
  await qty.press('Tab');
  await expect(page.getByText(/was removed from your cart/)).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByLabel(/Quantity for Nitrile/)).toHaveValue('1');
});

test('cart mobile 390: quantity tap targets >=44px, spacing >=8px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/mock-site.html#/cart');
  const boxes = await page.evaluate(() => {
    const q = (s) => document.querySelector(s).getBoundingClientRect();
    const minus = q('.ms-qty .ms-stepper button');
    const input = q('.ms-qty .ms-stepper input');
    const remove = q('.ms-line-side .ms-remove');
    return { minus: [minus.width, minus.height], input: [input.width, input.height],
      remove: [remove.width, remove.height], gap: remove.x - q('.ms-qty .ms-stepper').right };
  });
  for (const [w, h] of [boxes.minus, boxes.input, boxes.remove]) {
    expect(w).toBeGreaterThanOrEqual(44); expect(h).toBeGreaterThanOrEqual(44);
  }
  expect(boxes.gap).toBeGreaterThanOrEqual(8);
});

test('PLP: facet counts, multi-select, removable chips, Clear all', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/mock-site.html#/category');
  await expect(page.locator('.ms-filters')).toBeVisible();
  await expect(page.locator('.ms-filters-toggle')).toBeHidden();
  // Counts beside every facet option.
  const counts = page.locator('.ms-filters .ms-check > span');
  expect(await counts.count()).toBeGreaterThanOrEqual(6);
  for (const t of await counts.allInnerTexts()) expect(t.trim()).toMatch(/^\d+$/);
  await page.getByLabel(/PPE \/ Gloves/).check();
  await page.getByLabel(/PPE \/ Respiratory/).check(); // multi-select same group
  await expect(page.getByText('2 products')).toBeVisible();
  const chips = page.locator('.ms-chip');
  await expect(chips).toHaveCount(2);
  await page.getByRole('button', { name: 'Remove filter PPE / Gloves' }).click();
  await expect(chips).toHaveCount(1);
  await expect(page.getByText('1 products')).toBeVisible();
  await page.getByRole('button', { name: 'Clear all filters' }).click();
  await expect(chips).toHaveCount(0);
  await expect(page.getByText('6 products')).toBeVisible();
  // Uniform card anatomy across the row.
  const anatomy = await page.locator('.ms-card').evaluateAll((cards) => cards.map((c) =>
    ['.ms-badge', '.ms-sku', '.ms-title', '.ms-price', '.ms-foot'].every((s) => c.querySelector(s))));
  expect(anatomy.every(Boolean)).toBe(true);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('PLP mobile 390: sticky Filters drawer toggle', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/mock-site.html#/category');
  const toggle = page.getByRole('button', { name: /^Filters/ });
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('.ms-filters')).toBeHidden();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.ms-filters')).toBeVisible();
  await page.getByLabel(/PPE \/ Gloves/).check();
  await expect(page.getByRole('button', { name: 'Remove filter PPE / Gloves' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
});

test('checkout: billing same as shipping checked by default', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/mock-site.html#/checkout');
  const billing = page.getByLabel(/Billing address same as shipping/);
  await expect(billing).toBeChecked();
  await billing.uncheck();
  await expect(page.getByLabel(/Billing Street/)).toBeVisible();
});
