import { test, expect } from '@playwright/test';

// Grok PR28 H3/H4/H5 regression tests (journey mock).
// H1 filter debounce is NOT implemented: the 250ms lock is cart
// quantity only, per owner correction.

test('H3 PDP: gallery index and quantity reset across SKU navigation', async ({ page }) => {
  await page.goto('/mock-site.html#/product/SKU-NIT-100');
  const mainImage = page.locator('.ms-pdp img[data-testid="product-image"]').first();
  await expect(mainImage).toHaveAttribute('alt', /Box of powder-free nitrile/);
  await page.getByRole('button', { name: 'View image 2' }).click();
  await expect(mainImage).toHaveAttribute('alt', 'Nitrile exam gloves detail view');
  await page.getByRole('spinbutton', { name: /Quantity for Nitrile/ }).fill('7');
  // SPA navigation to a single-image SKU: no stale detail image or qty.
  await page.evaluate(() => { window.location.hash = '#/product/SKU-MSK-50'; });
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Surgical Face Mask');
  await expect(mainImage).toHaveAttribute('alt', 'Surgical face mask with earloops');
  await expect(page.locator('.ms-thumbs')).toHaveCount(0);
  await expect(page.getByRole('spinbutton', { name: /Quantity for Surgical/ }))
    .toHaveValue('2'); // rule.min for this SKU, not the stale 7
  // And back: first image and rule.min again, not image 2 / qty 7.
  await page.evaluate(() => { window.location.hash = '#/product/SKU-NIT-100'; });
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Nitrile Exam Gloves');
  await expect(mainImage).toHaveAttribute('alt', /Box of powder-free nitrile/);
  await expect(page.getByRole('spinbutton', { name: /Quantity for Nitrile/ })).toHaveValue('1');
});

test('H4 cart add: cumulative quantity clamps at rule maximum with honest notice', async ({ page }) => {
  // SKU-MSK-50 is the in-stock min/step exerciser: min 2, step 2, max 50.
  await page.goto('/mock-site.html#/product/SKU-MSK-50');
  const qty = page.getByRole('spinbutton', { name: /Quantity for Surgical/ });
  await expect(qty).toHaveValue('2');
  await expect(page.getByText('Minimum 2, in steps of 2.')).toBeVisible();
  await qty.fill('3'); // off-step: add disabled with range error
  await expect(page.getByRole('button', { name: 'Add to cart' })).toBeDisabled();
  await expect(page.getByText('Enter 2–50 in steps of 2.')).toBeVisible();
  await qty.fill('40');
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.locator('[data-mock-route="cart"]')).toBeVisible();
  await expect(page.getByLabel(/Quantity for Surgical/)).toHaveValue('40');
  // 40 + 30 would be 70; rule max is 50, so it clamps and says so.
  await page.goto('/mock-site.html#/product/SKU-MSK-50');
  await page.getByRole('spinbutton', { name: /Quantity for Surgical/ }).fill('30');
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.locator('[data-mock-route="cart"]')).toBeVisible();
  await expect(page.getByLabel(/Quantity for Surgical/)).toHaveValue('50');
  await expect(page.getByText(/added to cart up to the maximum of 50/)).toBeVisible();
  // Already at maximum: no increase, honest already-at-max notice.
  await page.goto('/mock-site.html#/product/SKU-MSK-50');
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.locator('[data-mock-route="cart"]')).toBeVisible();
  await expect(page.getByLabel(/Quantity for Surgical/)).toHaveValue('50');
  await expect(page.getByText(/already in your cart at the maximum of 50/)).toBeVisible();
});

test('H5 checkout: validation focuses first error after aria-invalid commits', async ({ page }) => {
  await page.goto('/mock-site.html#/checkout');
  await expect(page.locator('[data-mock-route="checkout"]')).toBeVisible();
  const name = page.getByLabel('Full name');
  const email = page.getByLabel('Email Address');
  await name.fill('');
  await email.fill('');
  await page.getByRole('button', { name: 'Place Order' }).click();
  await expect(name).toHaveAttribute('aria-invalid', 'true');
  await expect(name).toBeFocused(); // first error, not the Place Order button
  await name.fill('Riverside Family Clinic');
  await page.getByRole('button', { name: 'Place Order' }).click();
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await expect(email).toBeFocused();
  await expect(page.locator('[data-mock-route="checkout"]')).toBeVisible(); // no order placed
});
