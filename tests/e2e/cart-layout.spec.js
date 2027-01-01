import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Cart placement/size/color audit: title/meta left, trash top-right
// with line total below it (desktop + mobile), coupon collapsed,
// Checkout 44px primary, subtotal carries item count.
for (const width of [1280, 390]) {
  test(`cart line hierarchy + total right at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.goto('/mock-site.html#/cart');
    const title = page.locator('.ms-line-title').first();
    const total = page.locator('.ms-line-total').first();
    const unit = page.locator('.ms-line-unit').first();
    await expect(title).toBeVisible();
    await expect(total).toHaveText('$36.98');
    await expect(unit).toContainText('$18.49 / box of 100');
    const tBox = await title.boundingBox();
    const totBox = await total.boundingBox();
    // Owner: trash top-right, line total below it, both right-aligned.
    const rBox = await page.locator('.ms-line-side .ms-remove').first().boundingBox();
    expect(totBox.x).toBeGreaterThan(tBox.x + tBox.width);
    expect(rBox.y + rBox.height).toBeLessThanOrEqual(totBox.y + 1);
    expect(Math.abs((rBox.x + rBox.width) - (totBox.x + totBox.width))).toBeLessThan(2);
    const styles = await page.evaluate(() => {
      const cs = (s) => getComputedStyle(document.querySelector(s));
      return {
        title: [cs('.ms-line-title').fontSize, cs('.ms-line-title').color],
        total: [cs('.ms-line-total').fontSize, cs('.ms-line-total').fontWeight, cs('.ms-line-total').color],
        unit: [cs('.ms-line-unit').fontSize, cs('.ms-line-unit').color],
        sku: [cs('.ms-line .ms-sku').fontSize, cs('.ms-line .ms-sku').color],
      };
    });
    expect(styles.title).toEqual([width === 390 ? '15px' : '16px', 'rgb(1, 118, 211)']); // #0176d3
    expect(styles.total).toEqual(['16px', '700', 'rgb(3, 45, 96)']); // navy #032d60
    expect(styles.unit).toEqual(['13px', 'rgb(46, 46, 46)']);
    expect(styles.sku).toEqual(['12px', 'rgb(92, 92, 92)']);
    // Coupon collapsed by default; toggle reveals it.
    await expect(page.getByLabel('Coupon code')).toHaveCount(0);
    await page.getByRole('button', { name: 'Have a coupon code?' }).click();
    await expect(page.getByLabel('Coupon code')).toBeVisible();
    await page.reload();
    await expect(page.getByText('Subtotal (2 items)')).toBeVisible();
    const checkout = page.getByRole('button', { name: 'Checkout', exact: true });
    expect(Math.round((await checkout.boundingBox()).height)).toBeGreaterThanOrEqual(44);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.screenshot({
      path: width === 390 ? '../proof/mock-cart-mobile.png' : '../proof/mock-cart.png',
      fullPage: true,
    });
  });
}
