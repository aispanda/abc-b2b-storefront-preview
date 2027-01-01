import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Home category card: name left, count right, same line (owner 2026-12-31).
for (const width of [1280, 390]) {
  test(`home category name/count same line at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 1280 ? 800 : 844 });
    await page.goto('/mock-site.html#/home');
    const cards = page.locator('.ms-category-card');
    await expect(cards.first()).toBeVisible();
    const n = await cards.count();
    expect(n).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) {
      const name = await cards.nth(i).locator('.ms-category-name').boundingBox();
      const count = await cards.nth(i).locator('.ms-category-count').boundingBox();
      // Same line: vertical centres aligned; count strictly right of name.
      expect(Math.abs((name.y + name.height / 2) - (count.y + count.height / 2))).toBeLessThan(2);
      expect(count.x).toBeGreaterThan(name.x + name.width);
    }
    await expect(cards.first()).toContainText('PPE / Gloves');
    await expect(cards.first()).toContainText('148 products');
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.screenshot({
      path: width === 1280
        ? '../proof/mock-home.png'
        : '../proof/mock-home-mobile.png',
      fullPage: true,
    });
  });
}
