import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { test, expect } from '@playwright/test';
import { ROOT, measureSettled } from '../../tools/org-extract/lib.mjs';

// Named failures: reading a hidden duplicate, reading while a spinner shows,
// missing a nested shadow root, and losing ::before shapes such as Path chevrons.
test('measure reads visible parts through nested shadow roots after loading ends', async ({ page }) => {
  await page.goto(pathToFileURL(path.join(ROOT, 'tests/fixtures/mock-lightning.html')).href);
  const part = (partId, orgSelector, props, action = '') => ({ partId, orgSelector, props, action });
  const { rows, missing } = await measureSettled(page, page, [
    part('PageHeader', '.slds-page-header', 'padding-left;background-color;border-top-color'),
    part('PathBar.current', '.slds-path__item.slds-is-current', 'height;color'),
    part('PathBar.chevron', '.slds-path__item.slds-is-current::before', 'background-color;height'),
    part('Row.hover', 'table.slds-table td', 'background-color', 'hover'),
  ], (p) => p.orgSelector);
  expect(missing).toEqual([]);
  expect(Object.fromEntries(rows.map((r) => [`${r.partId} ${r.prop}`, r.value]))).toEqual({
    'PageHeader padding-left': '16px', 'PageHeader background-color': '#f3f3f3', 'PageHeader border-top-color': 'none',
    'PathBar.current height': '32px', 'PathBar.current color': '#ffffff',
    'PathBar.chevron background-color': '#014486', 'PathBar.chevron height': '16px',
    'Row.hover background-color': '#eeeeee',
  });
  await expect(page.locator('.slds-spinner')).toHaveCount(0);
  const gone = await measureSettled(page, page, [part('Gone', '.not-there', 'height')], (p) => p.orgSelector, 1000);
  expect(gone.missing).toEqual(['Gone']);
});
