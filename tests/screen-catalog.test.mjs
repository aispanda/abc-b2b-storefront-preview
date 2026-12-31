import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (relative) => JSON.parse(fs.readFileSync(path.join(root, relative), 'utf8'));

test('screen catalog covers all 29 non-PDP screens deterministically', () => {
  const catalog = readJson('src/generated/storefront-screens.json');
  const fixtures = readJson('fixtures/storefront-screens.fixtures.json');
  assert.equal(catalog.synthetic, true);
  assert.equal(fixtures.synthetic, true);
  const expectedScreens = [
    'SCR-001', 'SCR-002', 'SCR-003', 'SCR-004', 'SCR-005', 'SCR-006', 'SCR-007', 'SCR-008', 'SCR-009', 'SCR-010',
    'SCR-011', 'SCR-012', 'SCR-013', 'SCR-014', 'SCR-016', 'SCR-017', 'SCR-018', 'SCR-019', 'SCR-020', 'SCR-021',
    'SCR-022', 'SCR-023', 'SCR-024', 'SCR-025', 'SCR-026', 'SCR-027', 'SCR-028', 'SCR-030', 'SCR-031',
  ];
  assert.deepEqual(catalog.screens.map((screen) => screen.id), expectedScreens);
  assert.equal(catalog.screens.length, 29);
  assert.equal(catalog.screens.reduce((sum, screen) => sum + screen.components.length, 0), 96);
  assert.equal(catalog.screens.reduce((sum, screen) => sum + screen.states.length, 0), 129);
  assert.equal(catalog.screens.reduce((sum, screen) => sum + screen.components.length * screen.states.length, 0), 432);
  assert.equal(catalog.components === undefined, true);
  assert.equal(Object.keys(fixtures.screens).length, 29);
  assert.match(catalog.upstream.commit, /^[0-9a-f]{40}$/);
  assert.ok(catalog.screens.find((screen) => screen.id === 'SCR-020').states.some((state) => state.stateId === 'placeholder'));
  for (const screen of catalog.screens) {
    const fixture = fixtures.screens[screen.id];
    assert.equal(fixture.states.length, screen.states.length);
    for (const state of screen.states) {
      assert.ok(state.message, `${screen.id}/${state.stateId} has a state message`);
      assert.ok(screen.dataPoints.some((point) => point.kind === 'message' && point.shownInStateIds.includes(state.stateId)), `${screen.id}/${state.stateId} has a message data point`);
    }
    for (const component of screen.components) {
      assert.equal(component.childIds.length === 0, component.leaf);
      for (const childId of component.childIds) assert.ok(screen.components.some((item) => item.id === childId));
    }
    for (const point of screen.dataPoints) {
      assert.ok(typeof fixture.dataPoints[point.id].value === 'string' && fixture.dataPoints[point.id].value.length > 0);
      assert.ok(point.componentIds.every((id) => screen.components.some((component) => component.id === id)));
      assert.ok(point.shownInStateIds.every((stateId) => screen.states.some((state) => state.stateId === stateId)));
    }
  }
});
