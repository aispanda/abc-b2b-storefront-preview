import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (relative) => JSON.parse(fs.readFileSync(path.join(root, relative), 'utf8'));

test('page catalog covers all 30 screens and 136 page states deterministically', () => {
  const catalog = readJson('src/generated/storefront-pages.json');
  const screens = readJson('src/generated/storefront-screens.json');
  assert.equal(catalog.synthetic, true);
  assert.equal(catalog.pages.length, 30);
  assert.deepEqual(
    catalog.pages.map((page) => page.id),
    [
      'SCR-001', 'SCR-002', 'SCR-003', 'SCR-004', 'SCR-005', 'SCR-006', 'SCR-007', 'SCR-008', 'SCR-009', 'SCR-010',
      'SCR-011', 'SCR-012', 'SCR-013', 'SCR-014', 'SCR-015', 'SCR-016', 'SCR-017', 'SCR-018', 'SCR-019', 'SCR-020',
      'SCR-021', 'SCR-022', 'SCR-023', 'SCR-024', 'SCR-025', 'SCR-026', 'SCR-027', 'SCR-028', 'SCR-030', 'SCR-031',
    ],
  );
  assert.equal(catalog.pages.reduce((sum, page) => sum + page.states.length, 0), 136);
  assert.equal(catalog.pages.reduce((sum, page) => sum + page.componentIds.length, 0), 110);
  assert.equal(catalog.pages.filter((page) => page.layout === 'standard').length, 29);
  const productPage = catalog.pages.find((page) => page.id === 'SCR-015');
  assert.equal(productPage.layout, 'product');
  assert.equal(productPage.states.length, 7);
  assert.deepEqual(productPage.componentIds, [
    'CMP-101', 'CMP-102', 'CMP-103', 'CMP-104', 'CMP-105', 'CMP-106', 'CMP-107',
    'CMP-108', 'CMP-109', 'CMP-110', 'CMP-111', 'CMP-112', 'CMP-113', 'CMP-114',
  ]);
  assert.deepEqual(productPage.topLevelComponentIds, ['CMP-101', 'CMP-102', 'CMP-108', 'CMP-111', 'CMP-114']);
  for (const page of catalog.pages) {
    assert.ok(page.componentIds.length > 0);
    assert.ok(page.topLevelComponentIds.length > 0);
    for (const id of page.topLevelComponentIds) assert.ok(page.componentIds.includes(id));
    for (const id of page.gapComponentIds) assert.ok(page.componentIds.includes(id));
    assert.deepEqual([...page.componentOrder].sort(), [...page.componentIds].sort());
    assert.deepEqual(Object.keys(page.topLevelByState), page.states.map((state) => state.stateId));
    if (page.layout === 'standard') {
      assert.deepEqual(Object.keys(page.visibleComponentIdsByState), page.states.map((state) => state.stateId));
      for (const state of page.states) {
        const visible = page.visibleComponentIdsByState[state.stateId];
        assert.ok(Array.isArray(visible));
        assert.ok(visible.every((id) => page.componentIds.includes(id)));
        for (const id of page.topLevelByState[state.stateId]) {
          assert.ok(page.componentIds.includes(id));
        }
      }
    }
    for (const state of page.states) {
      assert.ok(state.message, `${page.id}/${state.stateId} has a message`);
      assert.ok(state.trigger, `${page.id}/${state.stateId} has a trigger`);
      assert.ok(state.noticeTone, `${page.id}/${state.stateId} has a tone`);
      assert.ok(Array.isArray(state.disabledComponentIds));
      assert.ok(Array.isArray(page.topLevelByState[state.stateId]));
      assert.ok(page.topLevelByState[state.stateId].every((id) => page.componentIds.includes(id)));
    }
    assert.ok(fs.existsSync(path.join(root, 'src/stories/pages', `${page.id}.stories.jsx`)));
  }
  const screenById = new Map(screens.screens.map((screen) => [screen.id, screen]));
  for (const page of catalog.pages.filter((item) => item.layout === 'standard')) {
    const source = screenById.get(page.id);
    assert.deepEqual(page.states.map((state) => state.stateId), source.states.map((state) => state.stateId));
    assert.deepEqual(page.componentIds, source.components.map((component) => component.id).sort());
    assert.equal(page.gapComponentIds.length, source.components.filter((component) => component.disposition === 'gap').length);
  }
  const cart = catalog.pages.find((page) => page.id === 'SCR-001');
  assert.equal(cart.topLevelComponentIds[0], 'CMP-126');
  assert.deepEqual(cart.visibleComponentIdsByState.empty, ['CMP-126', 'CMP-124', 'CMP-125']);
  for (const hiddenId of ['CMP-115', 'CMP-116', 'CMP-117', 'CMP-118', 'CMP-119', 'CMP-120', 'CMP-121', 'CMP-122', 'CMP-123']) {
    assert.equal(cart.visibleComponentIdsByState.empty.includes(hiddenId), false, `${hiddenId} hidden in empty cart`);
  }
  for (const visibleId of ['CMP-115', 'CMP-116', 'CMP-117', 'CMP-118', 'CMP-119', 'CMP-120', 'CMP-121', 'CMP-122', 'CMP-123']) {
    assert.ok(cart.visibleComponentIdsByState.populated.includes(visibleId), `${visibleId} visible in populated cart`);
  }
  const search = catalog.pages.find((page) => page.id === 'SCR-014');
  assert.ok(search.topLevelByState['no-results'].includes('CMP-143'));
  assert.equal(search.topLevelByState['no-results'].includes('CMP-139'), false);
  assert.ok(search.topLevelByState.results.includes('CMP-139'));
  assert.equal(search.topLevelByState.results.includes('CMP-143'), false);
  assert.equal(fs.readdirSync(path.join(root, 'src/stories/pages')).filter((file) => file.endsWith('.stories.jsx')).length, 30);
});
