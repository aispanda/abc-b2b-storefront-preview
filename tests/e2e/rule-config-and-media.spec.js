import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Shared quantity rule profiles and PDP product image', () => {
  test('embed switches between step-2 and step-5 rules from shared config with axe 0', async ({ page }) => {
    await page.goto('/embed.html?state=available&rule=step-2');
    await expect(page.getByTestId('quantity-rule')).toHaveText('Order 2 to 10, in steps of 2');
    await page.getByTestId('quantity-input').fill('7');
    await expect(page.getByTestId('add-to-cart')).toBeDisabled();
    await page.getByTestId('quantity-input').fill('10');
    await expect(page.getByTestId('add-to-cart')).toBeEnabled();

    await page.goto('/embed.html?state=available&rule=step-5');
    await expect(page.getByTestId('quantity-rule')).toHaveText('Order 5 to 25, in steps of 5');
    await expect(page.getByTestId('quantity-input')).toHaveValue('5');
    await page.getByTestId('quantity-input').fill('7');
    await expect(page.getByTestId('add-to-cart')).toBeDisabled();
    await page.getByTestId('quantity-input').fill('15');
    await expect(page.getByTestId('add-to-cart')).toBeEnabled();

    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
  });

  test('PDP story renders real product WebP image and respects shared rule=step-5 with axe 0', async ({ page }) => {
    await page.goto('/iframe.html?id=pages-scr-015-product-detail-page-pdp--page-available&viewMode=story&rule=step-5');
    const img = page.locator('[data-component="CMP-101"] img.product-media-image');
    await expect(img).toBeVisible();
    const loaded = await img.evaluate((el) => el.complete && el.naturalWidth > 0);
    expect(loaded).toBe(true);

    await expect(page.getByTestId('quantity-rule')).toHaveText('Order 5 to 25, in steps of 5');
    await page.getByTestId('quantity-input').fill('7');
    await expect(page.locator('[data-component="CMP-109"] button')).toBeDisabled();
    await page.getByTestId('quantity-input').fill('15');
    await expect(page.locator('[data-component="CMP-109"] button')).toBeEnabled();

    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
  });
});
