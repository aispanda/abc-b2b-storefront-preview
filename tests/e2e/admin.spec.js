import { test, expect } from '@playwright/test';

// View-only Back-Office Explorer: Orders list -> search/filter ->
// Order detail (collapsible section) -> Product via Order Items
// related list -> back to Order via Order History related list.
test('back-office explorer cross-object navigation', async ({ page }) => {
  await page.goto('/admin.html#/orders');
  await expect(page.getByText('ORD-2026-10471')).toBeVisible();
  await expect(page.getByText('8 records')).toBeVisible();

  // Search narrows the list.
  const search = page.getByPlaceholder(/search/i).first();
  await search.fill('10471');
  await expect(page.getByText('ORD-2026-10471')).toBeVisible();
  await expect(page.getByText('ORD-2026-10496')).toHaveCount(0);
  await search.fill('');

  // Filter pill by status.
  await page.getByRole('button', { name: 'Shipped', exact: true }).first().click();
  await expect(page.getByText('ORD-2026-10471')).toBeVisible();
  await expect(page.getByText('ORD-2026-10496')).toHaveCount(0);
  await expect(page.getByText('2 records')).toBeVisible();

  // Row click -> Order detail with related Order Items.
  await page.locator('tr', { hasText: 'ORD-2026-10471' }).first().click();
  await expect(page).toHaveURL(/#\/orders\/ORD-10471\/show/);
  await expect(page.getByRole('heading', { name: 'Order Items' })).toBeVisible();
  await expect(page.getByText('Nitrile Exam Gloves, Powder-Free, Medium')).toBeVisible();

  // Collapsible Totals section toggles.
  const totals = page.locator('details', { hasText: 'Totals' });
  await expect(totals).not.toHaveAttribute('open', '');
  await totals.locator('summary').click();
  await expect(totals).toHaveAttribute('open', '');
  await expect(totals.getByText('Grand Total', { exact: true })).toBeVisible();

  // Product link in related list -> Product detail.
  await page.getByRole('link', { name: /Nitrile Exam Gloves/ }).first().click();
  await expect(page).toHaveURL(/#\/products\/SKU-NIT-100\/show/);
  await expect(page.getByRole('heading', { name: 'Order History' })).toBeVisible();
  await expect(page.getByText('Product Information')).toBeVisible();

  // Order link in Order History -> back to Order detail.
  await page.getByRole('link', { name: /ORD-2026-10471/ }).first().click();
  await expect(page).toHaveURL(/#\/orders\/ORD-10471\/show/);
  await expect(page.getByRole('heading', { name: 'Order Items' })).toBeVisible();

  // View-only: no create/edit/delete affordances.
  await expect(page.getByRole('button', { name: /create|edit|delete/i })).toHaveCount(0);
});

test('back-office account to contact related list', async ({ page }) => {
  await page.goto('/admin.html#/accounts');
  await expect(page.getByText('6 records')).toBeVisible();
  await page.locator('tr', { hasText: 'Northgate Medical Center' }).first().click();
  await expect(page.getByRole('heading', { name: 'Contacts' })).toBeVisible();
  await expect(page.getByText('Jordan Ellis')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Addresses' })).toBeVisible();
});
