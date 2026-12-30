import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { QUANTITY_STATE_ORDER, QUANTITY_STORY_NAMES, validateQuantity } from '../src/lib/quantity.js';
import { validateFixtureData } from '../scripts/lib/fixture-validator.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (relativePath) => JSON.parse(fs.readFileSync(path.join(root, relativePath), 'utf8'));

test('generator captures CMP-107 on SCR-015 from the pinned upstream', () => {
  const data = readJson('src/generated/quantity-selector.json');
  assert.equal(data.upstream.repo, 'aispanda/B2B-Commerce');
  assert.equal(data.upstream.commit, 'dc23b17fda7fa473f10635e45146e3b7f0bac2bf');
  assert.equal(data.component.id, 'CMP-107');
  assert.equal(data.component.name, 'Quantity selector');
  assert.deepEqual(data.parentChain, ['CMP-108']);
  assert.deepEqual(data.dataPoints.map((point) => point.id), ['DP-110', 'DP-111', 'DP-112', 'DP-113']);
  assert.deepEqual(data.screenStates.map((state) => state.stateId), QUANTITY_STATE_ORDER);
  for (const state of data.screenStates) {
    assert.ok(data.uiCopy[state.messageKey], `copy exists for ${state.messageKey}`);
  }
  assert.equal(data.uiCopy['storefront.pdp.quantity.help'], 'Enter a quantity allowed by the purchase rule');
});

test('generator emits six deterministic fixture states with correct action flags', () => {
  const data = readJson('fixtures/quantity-selector.fixtures.json');
  assert.equal(data.synthetic, true);
  assert.deepEqual(data.states.map((state) => state.storyName), [
    QUANTITY_STORY_NAMES.loading,
    QUANTITY_STORY_NAMES.available,
    QUANTITY_STORY_NAMES['out-of-stock'],
    QUANTITY_STORY_NAMES['invalid-quantity'],
    QUANTITY_STORY_NAMES.error,
    QUANTITY_STORY_NAMES.unavailable,
  ]);
  const byState = Object.fromEntries(data.states.map((state) => [state.stateId, state]));
  assert.equal(validateQuantity(byState.available.initialQuantity, data.rule), true);
  assert.equal(validateQuantity(byState['invalid-quantity'].initialQuantity, data.rule), false);
  assert.deepEqual(byState.available.actions, { addToCartDisabled: false, requestQuoteDisabled: false });
  assert.deepEqual(byState['out-of-stock'].actions, { addToCartDisabled: true, requestQuoteDisabled: true });
  assert.deepEqual(byState['invalid-quantity'].actions, { addToCartDisabled: true, requestQuoteDisabled: false });
  assert.deepEqual(validateFixtureData(data), []);
});

test('seeded negative fixture fails validation with invalid quantity error', () => {
  const data = readJson('fixtures/negative/quantity-selector.invalid.fixture.json');
  const problems = validateFixtureData(data);
  assert.ok(problems.some((line) => line.startsWith('ERROR fixture_invalid_quantity state Available:')));
});

test('candidate tokens exist and body ink is not bright blue', () => {
  const css = fs.readFileSync(path.join(root, 'src/styles/tokens.generated.css'), 'utf8');
  const tokens = readJson('src/generated/tokens.json');
  assert.equal(tokens.status, 'candidate');
  assert.match(css, /CANDIDATE TOKENS/);
  assert.match(css, /--color-ink: #153532; \/\* candidate token \*\//);
  assert.doesNotMatch(css, /--color-ink: #(?:0000ff|1e90ff|0066ff)/i);
});
