import { test, expect } from '@playwright/test';

// CRM Orders list page (native ORG-003 frame). The generic BackOffice
// Explorer keeps its toolbar/search/filter/pagination; the CRM page
// renders the native list frame around the same generic DataTable.
for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
  test(`CRM orders native list frame ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/iframe.html?id=crm-orders-list--default&viewMode=story');
    await expect(page.locator('[data-part="SchemaListView.card"]')).toBeVisible();
    await expect(page.locator('[data-part="SchemaListView.headerBar"]')).toBeVisible();
    await expect(page.locator('[data-part="SchemaListView.controlsRow"]')).toBeVisible();
    await expect(page.locator('[data-part="SchemaListView.tableContainer"]')).toBeVisible();
    await expect(page.locator('[data-part="SchemaListView.listTitle"]')).toHaveText('Recently Viewed');
    await expect(page.locator('[data-part="SchemaListView.controlButton"]')).toHaveCount(7);
    await expect(page.getByText('8 records')).toBeVisible();

    // Custom page chrome is off the CRM list page.
    await expect(page.getByPlaceholder('Search order, PO, customer or contact')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Shipped', exact: true })).toHaveCount(0);
    await expect(page.getByText('Rows per page:')).toHaveCount(0);

    // Native search-list box filters through the same data provider.
    const search = page.locator('[data-part="SchemaListView.searchBox"]');
    await expect(search).toHaveAttribute('placeholder', 'Search this list...');
    await search.fill('10471');
    await expect(page.getByText('1 records')).toBeVisible();
    await expect(page.getByText('ORD-2026-10471', { exact: true })).toBeVisible();
    await expect(page.getByText('ORD-2026-10440', { exact: true })).toHaveCount(0);
    await search.fill('');
    await expect(page.getByText('8 records')).toBeVisible();

    // Native table chrome: checkbox column and sort/action carets.
    await expect(page.locator('.schema-datatable--native [role="checkbox"]')).toHaveCount(9);
    await expect(page.locator('.schema-datatable--native thead th .schema-sort-caret')).toHaveCount(6);
    const orderLink = page.getByRole('link', { name: 'ORD-2026-10471', exact: true });
    await expect(orderLink).toHaveAttribute('href', /#\/orders\/ORD-10471\/show/);
    if (viewport.width >= 641) {
      await expect(page.locator('.schema-datatable--native thead th .schema-sort-caret').first()).toBeVisible();
    }

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 1);
  });
}

test('generic BackOffice Explorer still uses its toolbar/search/filter/pagination', async ({ page }) => {
  await page.goto('/admin.html#/orders');
  await expect(page.getByPlaceholder('Search order, PO, customer or contact')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Shipped', exact: true }).first()).toBeVisible();
  await expect(page.getByText('8 records')).toBeVisible();
  await expect(page.locator('[data-part="SchemaListView.card"]')).toHaveCount(0);
});
