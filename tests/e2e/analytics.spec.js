import { test, expect } from '@playwright/test';

// Analytics POC: DB-OPS dashboard, KPI-011 Orders by Status column
// chart + summary table, Account shared filter recomputes live.
test('DB-OPS chart, table and Account filter', async ({ page }) => {
  await page.goto('/iframe.html?id=analytics-dashboard--operations-db-ops&viewMode=story');
  await expect(page.getByRole('heading', { name: 'Operations and service' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Orders by Status' })).toBeVisible();
  await expect(page.locator('.chart-bar')).toHaveCount(4);
  await expect(page.locator('.analytics-table tbody tr')).toHaveCount(4);
  // All accounts: Shipped total 397.97 + 333.78 = $731.75
  await expect(page.locator('.analytics-table')).toContainText('$731.75');
  await page.getByLabel('Account', { exact: true }).selectOption({ label: 'Northgate Medical Center' });
  await expect(page.locator('.analytics-table')).toContainText('$397.97');
  await expect(page.locator('.analytics-table')).not.toContainText('$731.75');
});

test('DB-OPS mobile 390 no clipping', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/iframe.html?id=analytics-dashboard--operations-db-ops&viewMode=story');
  await expect(page.locator('.chart-bar')).toHaveCount(4);
  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});
