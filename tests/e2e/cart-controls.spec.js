import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Salesforce cart line: compact segmented stepper inline, Remove is
// trash icon only (aria-label carries the word), desktop + mobile.
for (const width of [1280, 390]) {
  test(`cart qty stepper compact inline, Remove icon only at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/mock-site.html#/cart');
    const stepper = page.locator('.ms-stepper').first();
    const remove = page.getByRole('button', { name: /Remove .* from cart/ }).first();
    await expect(stepper).toBeVisible();
    await expect(remove).toBeVisible();
    // No visible "Remove" word; trash icon only.
    expect((await remove.innerText()).trim()).toBe('');
    expect(await remove.locator('svg').count()).toBe(1);
    const sBox = await stepper.boundingBox();
    const rBox = await remove.boundingBox();
    // Desktop compact 32px; mobile Baymard tap targets >=44px.
    const target = width === 390 ? 46 : 32;
    expect(Math.round(sBox.height)).toBe(target);
    expect(sBox.width).toBeLessThan(width === 390 ? 160 : 130);
    expect(Math.round(rBox.width)).toBe(width === 390 ? 44 : 32);
    expect(Math.round(rBox.height)).toBe(width === 390 ? 44 : 32);
    // Same row, inline: vertical centres align, remove right of stepper.
    expect(Math.abs((sBox.y + sBox.height / 2) - (rBox.y + rBox.height / 2))).toBeLessThan(2);
    expect(rBox.x).toBeGreaterThan(sBox.x + sBox.width);
    // Stepper still works.
    const qty = stepper.locator('input');
    await expect(qty).toHaveValue('2');
    await page.getByRole('button', { name: /Increase quantity/ }).first().click();
    await expect(qty).toHaveValue('3');
    await page.getByRole('button', { name: /Decrease quantity/ }).first().click();
    await expect(qty).toHaveValue('2');
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}
