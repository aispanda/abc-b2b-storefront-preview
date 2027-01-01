import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Elegant simple buy row: segmented [-][qty][+] beside Add, same height,
// one row, editable qty. Remove/trash on cart only — never PLP/PDP.
for (const width of [1280, 390]) {
  test(`PLP qty+Add one row, no Remove at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/mock-site.html#/category');
    const card = page.locator('.ms-card').first();
    const stepper = card.locator('.ms-stepper--buy');
    const add = card.getByRole('button', { name: 'Add to cart' });
    await expect(stepper).toBeVisible();
    const s = await stepper.boundingBox(); const a = await add.boundingBox();
    expect(Math.round(s.height)).toBe(40);
    expect(Math.round(a.height)).toBe(40);
    expect(Math.abs((s.y + s.height / 2) - (a.y + a.height / 2))).toBeLessThan(2);
    expect(a.x).toBeGreaterThan(s.x + s.width);
    // Editable + stepper, then Add uses chosen qty (cart badge/notice).
    const qty = stepper.locator('input');
    await qty.fill('3');
    await card.getByRole('button', { name: /Increase quantity/ }).click();
    await expect(qty).toHaveValue('4');
    await add.click();
    await expect(page.getByText(/added to cart/)).toBeVisible();
    // No Remove anywhere on PLP.
    await expect(page.getByRole('button', { name: /Remove/ })).toHaveCount(0);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });

  test(`PDP qty+Add one row, no Remove at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/mock-site.html#/product/SKU-NIT-100');
    const stepper = page.locator('.ms-stepper--buy');
    const add = page.getByRole('button', { name: 'Add to cart' });
    const s = await stepper.boundingBox(); const a = await add.boundingBox();
    expect(Math.round(s.height)).toBe(40);
    expect(Math.round(a.height)).toBe(40);
    expect(Math.abs((s.y + s.height / 2) - (a.y + a.height / 2))).toBeLessThan(2);
    await stepper.locator('input').fill('5');
    await page.getByRole('button', { name: /Decrease quantity/ }).click();
    await expect(stepper.locator('input')).toHaveValue('4');
    await expect(page.getByRole('button', { name: /Remove/ })).toHaveCount(0);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    // Cart is the only place Remove lives.
    await add.click();
    await expect(page.getByRole('button', { name: /Remove .* from cart/ }).first()).toBeVisible();
  });
}
