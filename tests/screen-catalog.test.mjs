import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (relative) => JSON.parse(fs.readFileSync(path.join(root, relative), 'utf8'));

test('screen catalog covers the five registered non-PDP screens deterministically', () => {
  const catalog = readJson('src/generated/storefront-screens.json');
  const fixtures = readJson('fixtures/storefront-screens.fixtures.json');
  assert.equal(catalog.synthetic, true);
  assert.equal(fixtures.synthetic, true);
  assert.deepEqual(catalog.screens.map((screen) => screen.id), ['SCR-001', 'SCR-013', 'SCR-014', 'SCR-027', 'SCR-028']);
  assert.deepEqual(
    catalog.screens.map((screen) => [screen.id, screen.components.length, screen.states.length]),
    [['SCR-001', 12, 5], ['SCR-013', 3, 5], ['SCR-014', 5, 4], ['SCR-027', 2, 4], ['SCR-028', 2, 4]],
  );
  assert.equal(catalog.components === undefined, true);
  assert.equal(Object.keys(fixtures.screens).length, 5);
  const expectedStories = catalog.screens.reduce((sum, screen) => sum + screen.components.length * screen.states.length, 0);
  assert.equal(expectedStories, 111);
  assert.match(catalog.upstream.commit, /^[0-9a-f]{40}$/);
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
