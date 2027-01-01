import fs from 'node:fs';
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
  await page.getByRole('link', { name: 'ORD-2026-10471', exact: true }).first().click();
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

test('back-office record titles are keyboard links; order account/contact/address and shipment groups', async ({ page }) => {
  await page.goto('/admin.html#/orders');
  const orderLink = page.getByRole('link', { name: 'ORD-2026-10471', exact: true });
  await expect(orderLink).toHaveAttribute('href', /#\/orders\/ORD-10471\/show/);
  await orderLink.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/orders\/ORD-10471\/show/);
  await expect(page.getByRole('link', { name: 'Northgate Medical Center', exact: true }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'Jordan Ellis', exact: true }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'Main Receiving Dock', exact: true }).first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Shipment Groups' })).toBeVisible();
  await expect(page.getByText('UPS', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('1Z884W120391746205', { exact: true }).first()).toBeVisible();
});

test('back-office search honors schema searchFields/lookup labels and shipmentGroups list', async ({ page }) => {
  await page.goto('/admin.html#/orderItems');
  const search = page.getByPlaceholder(/Order Item Number/);
  await search.fill('ORD-2026-10471');
  await expect(page.getByText('3 records')).toBeVisible();
  await expect(page.getByRole('link', { name: 'ORD-2026-10471-01', exact: true })).toBeVisible();
  await search.fill('syringe');
  await expect(page.getByText('2 records')).toBeVisible();
  await expect(page.getByText('Luer-Lock Syringe 10 mL, Sterile').first()).toBeVisible();

  await page.goto('/admin.html#/orders');
  const orderSearch = page.getByPlaceholder(/Search order, PO/);
  await orderSearch.fill('Northgate');
  await expect(page.getByText('4 records')).toBeVisible();
  await orderSearch.fill('Lakeside');
  await expect(page.getByText('4 records')).toBeVisible();

  await page.goto('/admin.html#/shipmentGroups');
  await page.reload();
  await expect(page).toHaveURL(/#\/shipmentGroups/);
  await expect(page.getByText('8 records')).toBeVisible();
  await page.getByPlaceholder(/Shipment Number/).fill('784512096633');
  await expect(page.getByText('1 records')).toBeVisible();
  await expect(page.getByRole('link', { name: 'ORD-2026-10488-SG1', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'ORD-2026-10488-SG1', exact: true }).click();
  await expect(page).toHaveURL(/#\/shipmentGroups\/ORD-10488-SG-1\/show/);
  await expect(page.getByText('FedEx', { exact: true }).first()).toBeVisible();
});

test('Phase 2 realistic fixtures render for all six CRM objects and quote lines relate', async ({ page }) => {
  const objects = [
    ['wishlists', '3 records'],
    ['savedCarts', '4 records'],
    ['orderTemplates', '3 records'],
    ['quotes', '4 records'],
    ['quoteLines', '10 records'],
    ['subscriptions', '4 records'],
  ];
  for (const [resource, count] of objects) {
    await page.goto(`/admin.html#/${resource}`);
    await page.reload();
    await expect(page.getByText(count)).toBeVisible();
  }

  await page.goto('/admin.html#/quotes');
  await page.reload();
  await page.getByRole('link', { name: 'Q-2026-0102', exact: true }).click();
  await expect(page).toHaveURL(/#\/quotes\/Q-2026-0102\/show/);
  await expect(page.getByRole('heading', { name: 'Quote Lines' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Q-2026-0102-01', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Q-2026-0102-02', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Q-2026-0102-03', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Luer-Lock Syringe 10 mL, Sterile', exact: true }).first()).toBeVisible();

  await page.goto('/admin.html#/quoteLines');
  await page.reload();
  await page.getByPlaceholder(/Line Number/).fill('Q-2026-0102');
  await expect(page.getByText('3 records')).toBeVisible();
  await page.getByPlaceholder(/Line Number/).fill('gauze');
  await expect(page.getByText('1 records')).toBeVisible();

  await page.goto('/admin.html#/subscriptions');
  await page.reload();
  await page.getByPlaceholder(/Name/).fill('Lakeside Surgical Gauze');
  await expect(page.getByText('1 records')).toBeVisible();
  await expect(page.getByText('$284.00', { exact: true }).first()).toBeVisible();
});

test('SCR-031 Account Switcher copy is not quote copy', () => {
  const fixtures = JSON.parse(fs.readFileSync(
    new URL('../../fixtures/storefront-screens.fixtures.json', import.meta.url), 'utf8'));
  const open = fixtures.screens['SCR-031'].states.find((state) => state.stateId === 'open');
  expect(open.trigger).not.toMatch(/quote/i);
  expect(open.nextAction).not.toMatch(/quote/i);
  expect(open.nextAction).toMatch(/account/i);
});
