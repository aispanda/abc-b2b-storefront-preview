import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { pathStates } from '../src/lib/path-state.js';

const paths = JSON.parse(fs.readFileSync(new URL('../fixtures/registers/paths.json', import.meta.url), 'utf8')).paths;
const pathFor = (object) => paths.find((entry) => entry.object === object);

test('Path register drives Account Type complete/current/incomplete states', () => {
  const path = pathFor('accounts');
  assert.equal(path.steps.length, 7);
  assert.deepEqual(path.steps.map((s) => s.value), [
    'Prospect', 'Customer - Direct', 'Customer - Channel',
    'Channel Partner / Reseller', 'Installation Partner', 'Technology Partner', 'Other',
  ]);
  assert.deepEqual(pathStates(path, 'Prospect').map((s) => s.state), [
    'current', 'incomplete', 'incomplete', 'incomplete', 'incomplete', 'incomplete', 'incomplete',
  ]);
  assert.deepEqual(pathStates(path, 'Customer - Direct').map((s) => s.state), [
    'complete', 'current', 'incomplete', 'incomplete', 'incomplete', 'incomplete', 'incomplete',
  ]);
  assert.deepEqual(pathStates(path, 'Other').map((s) => s.state), [
    'complete', 'complete', 'complete', 'complete', 'complete', 'complete', 'current',
  ]);
});

test('Path register drives Opportunity Stage complete/current/incomplete states', () => {
  const path = pathFor('opportunities');
  assert.equal(path.steps.length, 9);
  assert.equal(path.steps[1].value, 'Qualification');
  assert.deepEqual(pathStates(path, 'Qualification').map((s) => s.state), [
    'complete', 'current', 'incomplete', 'incomplete', 'incomplete', 'incomplete', 'incomplete', 'incomplete', 'incomplete',
  ]);
});

test('unknown or missing record value never marks a step current', () => {
  const path = pathFor('accounts');
  assert.deepEqual(pathStates(path, undefined).map((s) => s.state), Array(7).fill('incomplete'));
  assert.deepEqual(pathStates(path, 'Not A Step').map((s) => s.state), Array(7).fill('incomplete'));
});
