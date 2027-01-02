import { test, expect } from '@playwright/test';

const firstOrder = async (page) => {
  const text = await page.locator('.schema-datatable--native tbody tr').first().innerText();
  return (text.match(/ORD-\d{4}-\d{5}/) || [])[0];
};

const openStory = async (page) => {
  await page.goto('/iframe.html?id=crm-orders-list--default&viewMode=story');
};

// CRM Orders list page (native ORG-003 frame). The generic BackOffice
// Explorer keeps its toolbar/search/filter/pagination; the CRM page
// renders the native list frame around the same generic DataTable.
for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
  test(`CRM orders native list frame ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await openStory(page);
    await expect(page.locator('[data-part="SchemaListView.card"]')).toBeVisible();
    await expect(page.locator('[data-part="SchemaListView.headerBar"]')).toBeVisible();
    await expect(page.locator('[data-part="SchemaListView.controlsRow"]')).toBeVisible();
    await expect(page.locator('[data-part="SchemaListView.tableContainer"]')).toBeVisible();
    await expect(page.locator('[data-part="SchemaListView.listTitle"]')).toHaveText('Recently Viewed');
    await expect(page.locator('[data-part="SchemaListView.controlButton"]')).toHaveCount(3);
    await expect(page.getByText('8 records')).toBeVisible();

    // Custom page chrome is off the CRM list page.
    await expect(page.getByPlaceholder('Search order, PO, customer or contact')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Shipped', exact: true })).toHaveCount(0);
    await expect(page.getByText('Rows per page:')).toHaveCount(0);

    // Native table chrome: checkbox column and sort/action carets.
    await expect(page.locator('.schema-datatable--native [role="checkbox"]')).toHaveCount(9);
    await expect(page.locator('.schema-datatable--native thead th .schema-sort-caret')).toHaveCount(6);
    const orderLink = page.getByRole('link', { name: 'ORD-2026-10471', exact: true });
    await expect(orderLink).toHaveAttribute('href', /#\/orders\/ORD-10471\/show/);
    if (viewport.width >= 641) {
      await expect(page.locator('.schema-datatable--native thead th .schema-sort-caret').first()).toBeVisible();
    }

    // QA view-only checklist: no action/editing affordances.
    for (const label of ['New Order', 'Edit List', 'New', 'Edit', 'Delete']) {
      await expect(page.getByRole('button', { name: label, exact: true })).toHaveCount(0);
    }
    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 1);
  });
}

test('CRM VIEW search filters and clears rows', async ({ page }) => {
  await openStory(page);
  const search = page.locator('[data-part="SchemaListView.searchBox"]');
  await expect(search).toHaveAttribute('placeholder', 'Search this list...');
  await search.fill('10471');
  await expect(page.getByText('1 records')).toBeVisible();
  await expect(page.getByText('ORD-2026-10471', { exact: true })).toBeVisible();
  await expect(page.getByText('ORD-2026-10440', { exact: true })).toHaveCount(0);
  await search.fill('');
  await expect(page.getByText('8 records')).toBeVisible();
  await expect(page.getByText('ORD-2026-10440', { exact: true })).toBeVisible();
});

test('CRM VIEW column headers sort both directions with caret state', async ({ page }) => {
  await openStory(page);
  const columns = [
    { label: 'Order #', expected: 'orderNumber' },
    { label: 'Account', expected: 'accountId' },
    { label: 'Order Date', expected: 'orderedDate' },
    { label: 'Status', expected: 'status' },
    { label: 'Grand Total', expected: 'grandTotalAmount' },
    { label: 'Purchase Order Number', expected: 'poNumber' },
  ];
  for (const { label } of columns) {
    const header = page.locator('.schema-datatable--native thead th').filter({ hasText: label }).first();
    const button = header.locator('button');
    const caret = header.locator('.schema-sort-caret');
    await button.click();
    await expect(caret).toHaveClass(/--(asc|desc)/);
    await page.waitForTimeout(120);
    const firstClass = await caret.getAttribute('class');
    const firstState = /--(asc|desc)/.exec(firstClass)?.[1];
    expect(['asc', 'desc']).toContain(firstState);
    const firstRow = await firstOrder(page);
    await button.click();
    await expect.poll(() => caret.getAttribute('class')).not.toBe(firstClass);
    await expect.poll(() => firstOrder(page)).not.toBe(firstRow);
    const secondClass = await caret.getAttribute('class');
    const secondState = /--(asc|desc)/.exec(secondClass)?.[1];
    expect(secondState).not.toBe(firstState);
    expect(secondClass).toContain(`schema-sort-caret--${secondState}`);
    const secondRow = await firstOrder(page);
    expect(secondRow).not.toBe(firstRow);
  }
});

test('CRM VIEW refresh updates the visible status and re-renders rows', async ({ page }) => {
  await openStory(page);
  await expect(page.getByText('8 records')).toBeVisible();
  await expect(page.getByText('Updated just now')).toHaveCount(0);
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(page.getByText('Updated just now')).toBeVisible();
  await expect(page.getByText('8 records')).toBeVisible();
  await expect(page.getByText('ORD-2026-10440', { exact: true })).toBeVisible();
});

test('CRM VIEW list view control opens and selects a view', async ({ page }) => {
  await openStory(page);
  const control = page.getByRole('button', { name: 'List View Controls', exact: true });
  await control.click();
  await expect(control).toHaveAttribute('aria-expanded', 'true');
  const menu = page.getByRole('menu', { name: 'List View Controls' });
  await expect(menu).toBeVisible();
  const item = menu.getByRole('menuitemradio', { name: 'Recently Viewed' });
  await expect(item).toHaveAttribute('aria-checked', 'true');
  await item.click();
  await expect(menu).toHaveCount(0);
  await expect(control).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('[data-part="SchemaListView.listTitle"]')).toHaveText('Recently Viewed');
});

test('CRM VIEW title switcher opens the view menu', async ({ page }) => {
  await openStory(page);
  const switcher = page.getByRole('button', { name: 'Select a list view' });
  await switcher.click();
  const menu = page.getByRole('menu', { name: 'List View Controls' });
  await expect(menu).toBeVisible();
  await menu.getByRole('menuitemradio', { name: 'Recently Viewed' }).click();
  await expect(menu).toHaveCount(0);
  await expect(switcher).toHaveAttribute('aria-expanded', 'false');
});

test('CRM VIEW column sort control opens and sorts', async ({ page }) => {
  await openStory(page);
  const control = page.getByRole('button', { name: 'Column sort', exact: true });
  await control.click();
  const menu = page.getByRole('menu', { name: 'Column sort' });
  await expect(menu).toBeVisible();
  await menu.getByRole('menuitemradio', { name: 'Order Date' }).click();
  await expect(menu).toHaveCount(0);
  await expect(page.locator('.schema-datatable--native thead th .schema-sort-caret--asc')).toHaveCount(1);
  expect(await firstOrder(page)).toBe('ORD-2026-10440');
  await control.click();
  await menu.getByRole('menuitemradio', { name: 'Order Date' }).click();
  await expect(page.locator('.schema-datatable--native thead th .schema-sort-caret--desc')).toHaveCount(1);
  expect(await firstOrder(page)).toBe('ORD-2026-10499');
});

test('CRM VIEW header select-all and row checkbox select rows', async ({ page }) => {
  await openStory(page);
  const head = page.locator('.schema-datatable--native thead [role="checkbox"]');
  const rows = page.locator('.schema-datatable--native tbody [role="checkbox"]');
  await expect(rows).toHaveCount(8);
  await head.click();
  await expect(head).toHaveAttribute('aria-checked', 'true');
  for (let i = 0; i < 8; i += 1) await expect(rows.nth(i)).toHaveAttribute('aria-checked', 'true');
  await head.click();
  await expect(head).toHaveAttribute('aria-checked', 'false');
  for (let i = 0; i < 8; i += 1) await expect(rows.nth(i)).toHaveAttribute('aria-checked', 'false');
  await rows.first().click();
  await expect(rows.first()).toHaveAttribute('aria-checked', 'true');
  await expect(rows.nth(1)).toHaveAttribute('aria-checked', 'false');
});

test('generic BackOffice Explorer still uses its toolbar/search/filter/pagination', async ({ page }) => {
  await page.goto('/admin.html#/orders');
  await expect(page.getByPlaceholder('Search order, PO, customer or contact')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Shipped', exact: true }).first()).toBeVisible();
  await expect(page.getByText('8 records')).toBeVisible();
  await expect(page.locator('[data-part="SchemaListView.card"]')).toHaveCount(0);
});

test('previous Orders list controls work: search, status chips, pagination', async ({ page }) => {
  await page.goto('/admin.html#/orders');
  const search = page.getByPlaceholder('Search order, PO, customer or contact');
  await search.fill('10471');
  await expect(page.getByText('1 records')).toBeVisible();
  await expect(page.getByText('ORD-2026-10471', { exact: true })).toBeVisible();
  await search.fill('');
  await expect(page.getByText('8 records')).toBeVisible();

  await page.getByRole('button', { name: 'Shipped', exact: true }).first().click();
  await expect(page.getByText('2 records')).toBeVisible();
  await page.getByRole('button', { name: 'Shipped', exact: true }).first().click();
  await expect(page.getByText('8 records')).toBeVisible();

  await page.getByRole('combobox').first().click();
  await page.getByRole('option', { name: '5', exact: true }).click();
  await expect(page.getByText('1-5 of 8')).toBeVisible();
  await expect(page.locator('.schema-datatable tbody tr')).toHaveCount(5);
  await page.locator('[data-slot="pagination-link"]').filter({ hasText: '2' }).click();
  await expect(page.getByText('6-8 of 8')).toBeVisible();
  await expect(page.locator('.schema-datatable tbody tr')).toHaveCount(3);
});
