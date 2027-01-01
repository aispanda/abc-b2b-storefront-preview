import fs from 'node:fs';
import { test, expect } from '@playwright/test';

// REG-MOB runtime gate: at 390px every list table and every related
// list (all schema objects) must show every column with no clipping
// and no hidden sideways scroll. Tables reflow to stacked labelled
// cards at <=640px (admin-theme.css); a column that only exists
// off-screen to the right fails here, affordance or not.
const schema = JSON.parse(fs.readFileSync(
  new URL('../../fixtures/registers/objects-schema.json', import.meta.url), 'utf8'));
const records = JSON.parse(fs.readFileSync(
  new URL('../../fixtures/registers/admin-records.json', import.meta.url), 'utf8'));

async function auditTables(page, route) {
  await page.goto(`/admin.html#${route}`);
  // Detail pages for objects without related lists have no table at
  // all; wait for the record/list shell, then a beat for related data.
  await page.waitForSelector('main h1, main h2, .schema-datatable table', { timeout: 10000 });
  await page.waitForTimeout(250);
  return page.evaluate(() => {
    const vw = window.innerWidth;
    const problems = [];
    if (document.documentElement.scrollWidth > vw + 1)
      problems.push(`page scrollWidth ${document.documentElement.scrollWidth} > viewport ${vw}`);
    const tables = [...document.querySelectorAll('.schema-datatable table')];
    for (const table of tables) {
      const container = table.closest('[data-slot="table-container"]');
      if (container && container.scrollWidth > container.clientWidth + 1)
        problems.push(`table hides columns sideways: scrollWidth ${container.scrollWidth} > clientWidth ${container.clientWidth}`);
      for (const td of table.querySelectorAll('tbody td')) {
        const r = td.getBoundingClientRect();
        if (r.left < -1 || r.right > vw + 1)
          problems.push(`cell clipped horizontally: "${td.textContent.trim().slice(0, 40)}" right=${Math.round(r.right)}`);
        const cell = td.querySelector('.schema-cell');
        if (!cell?.dataset.label)
          problems.push(`cell without data-label: "${td.textContent.trim().slice(0, 40)}"`);
        else {
          const before = getComputedStyle(cell, '::before').content;
          if (!before.includes(cell.dataset.label))
            problems.push(`cell label not rendered: ${cell.dataset.label} (::before=${before})`);
        }
      }
    }
    return { problems, tableCount: tables.length };
  });
}

test('REG-MOB 390px: all list + related tables fully visible, none clipped', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let listTables = 0;
  let relatedTables = 0;
  for (const [objectName, obj] of Object.entries(schema.objects)) {
    const list = await auditTables(page, `/${objectName}`);
    expect(list.problems, `${objectName} list`).toEqual([]);
    expect(list.tableCount, `${objectName} list table`).toBeGreaterThan(0);
    listTables += list.tableCount;

    const first = records[objectName]?.[0];
    if (!first) continue;
    const id = first[obj.idField || 'id'] ?? first.id;
    const detail = await auditTables(page, `/${objectName}/${id}/show`);
    expect(detail.problems, `${objectName} detail related lists`).toEqual([]);
    relatedTables += detail.tableCount;
  }
  // Coverage proof: every object's list, and related lists actually ran.
  expect(listTables).toBe(Object.keys(schema.objects).length);
  expect(relatedTables).toBeGreaterThanOrEqual(5);
});

test('REG-MOB 390px: order detail Product and Carrier fully readable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/admin.html#/orders/ORD-10471/show');
  await expect(page.getByRole('heading', { name: 'Order Items' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Shipment Groups' })).toBeVisible();
  for (const text of ['Nitrile Exam Gloves, Powder-Free, Medium', 'UPS', '1Z884W120391746205']) {
    const box = await page.getByText(text, { exact: false }).first().boundingBox();
    expect(box, text).not.toBeNull();
    expect(box.x, text).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, text).toBeLessThanOrEqual(391);
  }
});
