import assert from 'node:assert/strict';
import test from 'node:test';
import { checkPages, PAGES_HEADER } from '../scripts/check-pages.mjs';

const storyStates = new Map([
  ['CRM/SchemaListView', new Set(['BulkPlaceholder', 'Default', 'Empty', 'Error', 'Filtered', 'Loading'])],
  ['CRM/SchemaRecordDetail', new Set(['Activity', 'Details', 'EmptyRelated', 'Error', 'Loading', 'Related'])],
  ['CRM/SchemaRecordModal', new Set(['Create', 'EditPlaceholder', 'LookupOpen', 'PicklistOpen', 'ValidationError'])],
  ['CRM/AnalyticsCanvas', new Set(['Dashboard', 'DrillDown', 'Empty', 'Error', 'Filtered', 'Loading', 'Report'])],
]);

const base = () => ({
  header: PAGES_HEADER,
  rows: [{
    pageId: 'orders-list',
    object: 'orders',
    mode: 'list',
    recordSelector: 'none',
    patternIds: 'PAT-HDR-001',
    state: 'Default',
    density: 'comfy',
    viewports: '1280x800;390x844',
  }],
  patternIds: new Set(['PAT-HDR-001']),
  storyStates,
  recordIds: new Set(['ACC-northgate-medical-center']),
});

const run = (patch = {}, over = {}) => checkPages({
  ...base(),
  ...over,
  rows: [{ ...base().rows[0], ...patch }],
});

test('checkPages passes a valid page row', () => {
  assert.deepEqual(checkPages(base()), []);
});

test('REG-PAGE-001 rejects header drift', () => {
  assert.ok(run({}, { header: 'pageId,object,mode' }).some((f) => f.startsWith('REG-PAGE-001')));
});

test('REG-PAGE-002 rejects duplicate (pageId, state)', () => {
  const input = base();
  input.rows.push({ ...input.rows[0] });
  assert.ok(checkPages(input).some((f) => f.startsWith('REG-PAGE-002')));
});

test('REG-PAGE-003 rejects unknown mode', () => {
  assert.ok(run({ mode: 'grid' }).some((f) => f.startsWith('REG-PAGE-003')));
});

test('REG-PAGE-004 rejects bad recordSelector and missing recordId', () => {
  assert.ok(run({ recordSelector: 'firstRecord' }).some((f) => f.startsWith('REG-PAGE-004')));
  assert.ok(run({ recordSelector: 'id:missing' }).some((f) => f.startsWith('REG-PAGE-004')));
  assert.deepEqual(run({ recordSelector: 'id:ACC-northgate-medical-center' }), []);
});

test('REG-PAGE-005 rejects unresolved patternId', () => {
  assert.ok(run({ patternIds: 'PAT-HDR-001;PAT-MISSING' }).some((f) => f.startsWith('REG-PAGE-005')));
});

test('REG-PAGE-006 rejects a state outside the shell fixed by mode', () => {
  assert.ok(run({ state: 'Details' }).some((f) => f.startsWith('REG-PAGE-006')));
  assert.deepEqual(run({ mode: 'detail', state: 'Details' }), []);
});

test('REG-PAGE-007 rejects bad density or viewport values', () => {
  assert.ok(run({ density: 'roomy' }).some((f) => f.startsWith('REG-PAGE-007')));
  assert.ok(run({ viewports: '1280x800;1024x768' }).some((f) => f.startsWith('REG-PAGE-007')));
});
