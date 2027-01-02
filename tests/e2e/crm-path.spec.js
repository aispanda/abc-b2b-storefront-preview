import { test, expect } from '@playwright/test';

// CRM Account record page Path chevron bar: display-only, driven by the
// record's Account Type value and the paths register; no guidance panel,
// no stage-field duplication, and no Activity rail.
for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
  test(`CRM account Path chevron bar ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/iframe.html?id=crm-account-detail--details&viewMode=story');
    const bar = page.locator('[data-part="PathBar"]');
    await expect(bar).toBeVisible();
    await expect(bar.locator('.schema-path__item')).toHaveCount(7);
    await expect(bar.locator('[data-part="PathBar.complete"]')).toHaveCount(1);
    await expect(bar.locator('[data-part="PathBar.current"]')).toHaveCount(1);
    await expect(bar.locator('[data-part="PathBar.incomplete"]')).toHaveCount(5);
    await expect(bar.locator('[data-part="PathBar.current"]')).toContainText('Customer - Direct');
    await expect(bar.locator('[data-part="PathBar.complete"] .schema-path__label')).toHaveText('Prospect');
    await expect(page.getByText('Mark Account Type as Complete')).toHaveCount(0);
    await expect(page.getByText('Account Type:')).toHaveCount(0);

    // Steps are display-only buttons (disabled), with no click handler.
    await expect(bar.locator('.schema-path__link').first()).toBeDisabled();

    // Same component, different record field value: state recomputes.
    await page.goto('/iframe.html?id=crm-account-detail--details&viewMode=story#/accounts/ACC-lakeside-surgical-center/show');
    await expect(bar.locator('[data-part="PathBar.current"]')).toContainText('Prospect');
    await expect(bar.locator('[data-part="PathBar.complete"]')).toHaveCount(0);
    await expect(bar.locator('[data-part="PathBar.incomplete"]')).toHaveCount(6);
  });
}
