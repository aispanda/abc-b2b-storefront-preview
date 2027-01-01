import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { assertRenderable, crmStoryId, stateSlug } from '../scripts/generate-crm-shells.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('CRM story IDs follow the verified Storybook contract', () => {
  assert.equal(stateSlug('Default'), 'default');
  assert.equal(stateSlug('Details'), 'details');
  assert.equal(stateSlug('ActionsOverflow'), 'actions-overflow');
  assert.equal(stateSlug('EmptyRelated'), 'empty-related');
  assert.equal(crmStoryId('orders-list', 'Default'), 'crm-orders-list--default');
  assert.equal(crmStoryId('order-detail', 'Details'), 'crm-order-detail--details');
});

test('generator refuses a state the component cannot render', () => {
  assert.doesNotThrow(() => assertRenderable('SchemaListView', 'Default', 'orders-list'));
  assert.throws(() => assertRenderable('SchemaListView', 'Empty', 'orders-list'), /cannot render state "Empty"/);
});

test('generated CRM catalog and stories cover pages.csv with the required contract', () => {
  const catalog = JSON.parse(fs.readFileSync(path.join(root, 'src/generated/crm-pages.json'), 'utf8'));
  assert.equal(catalog.pages.length, 3);
  for (const page of catalog.pages) {
    assert.equal(page.shell, { list: 'SchemaListView', detail: 'SchemaRecordDetail', modal: 'SchemaRecordModal', dashboard: 'AnalyticsCanvas' }[page.mode]);
    assert.equal(page.storyId, crmStoryId(page.pageId, page.state));
    assert.equal(page.metaTitle, `CRM/${page.pageId}`);
    assert.ok(Array.isArray(page.patternIds) && page.patternIds.length > 0);
    const storyFile = path.join(root, 'src/stories/crm', `${page.pageId}.stories.jsx`);
    const source = fs.readFileSync(storyFile, 'utf8');
    assert.ok(source.includes(`title: "CRM/${page.pageId}"`));
    assert.ok(source.includes(`export const ${page.state} =`));
  }
  const ordersList = catalog.pages.find((p) => p.pageId === 'orders-list');
  assert.equal(ordersList.recordId, null);
  const orderDetail = catalog.pages.find((p) => p.pageId === 'order-detail');
  assert.equal(orderDetail.recordId, 'ORD-10471');
  const accountDetail = catalog.pages.find((p) => p.pageId === 'account-detail');
  assert.equal(accountDetail.recordId, 'ACC-northgate-medical-center');
});
