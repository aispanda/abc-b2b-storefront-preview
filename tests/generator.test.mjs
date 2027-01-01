import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { QUANTITY_COPY_KEYS, QUANTITY_STATE_ORDER, QUANTITY_STORY_NAMES, validateQuantity } from '../src/lib/quantity.js';
import { validateFixtureData } from '../scripts/lib/fixture-validator.mjs';
import { legacyPaletteHits } from '../scripts/lib/palette-guard.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (relativePath) => JSON.parse(fs.readFileSync(path.join(root, relativePath), 'utf8'));

test('generator captures CMP-107 on SCR-015 from the pinned upstream', () => {
  const upstream = readJson('upstream.json');
  const data = readJson('src/generated/quantity-selector.json');
  assert.equal(data.upstream.repo, 'aispanda/B2B-Commerce');
  assert.equal(data.upstream.commit, upstream.commit);
  assert.equal(data.component.id, 'CMP-107');
  assert.equal(data.component.name, 'Quantity selector');
  assert.deepEqual(data.parentChain, ['CMP-108']);
  assert.deepEqual(data.dataPoints.map((point) => point.id), ['DP-110', 'DP-111', 'DP-112', 'DP-113']);
  assert.deepEqual(data.screenStates.map((state) => state.stateId), QUANTITY_STATE_ORDER);
  for (const state of data.screenStates) {
    assert.ok(data.uiCopy[state.messageKey], `copy exists for ${state.messageKey}`);
  }
  for (const key of Object.values(QUANTITY_COPY_KEYS)) {
    assert.ok(data.uiCopy[key], `copy exists for ${key}`);
  }
  assert.equal(data.uiCopy[QUANTITY_COPY_KEYS.quantityLabel], 'Quantity');
  assert.equal(data.uiCopy[QUANTITY_COPY_KEYS.addToCartLabel], 'Add to cart');
  assert.equal(data.uiCopy[QUANTITY_COPY_KEYS.requestQuoteLabel], 'Request quote');
  assert.equal(data.uiCopy['storefront.pdp.price.missing'], 'Price unavailable for this product');
});

test('generator emits seven deterministic fixture states with correct copy, action flags and rule', () => {
  const data = readJson('fixtures/quantity-selector.fixtures.json');
  assert.equal(data.synthetic, true);
  assert.deepEqual(data.states.map((state) => state.storyName), [
    QUANTITY_STORY_NAMES.loading,
    QUANTITY_STORY_NAMES.available,
    QUANTITY_STORY_NAMES['out-of-stock'],
    QUANTITY_STORY_NAMES['invalid-quantity'],
    QUANTITY_STORY_NAMES.error,
    QUANTITY_STORY_NAMES.unavailable,
    QUANTITY_STORY_NAMES['price-missing'],
  ]);
  assert.equal(data.rule.minimum, 2);
  assert.equal(data.rule.maximum, 10);
  assert.equal(data.rule.increment, 2);
  assert.equal(data.rule.copyKey, QUANTITY_COPY_KEYS.quantityRule);
  assert.equal(data.rule.text, 'Order 2 to 10, in steps of 2');
  const byState = Object.fromEntries(data.states.map((state) => [state.stateId, state]));
  assert.equal(validateQuantity(byState.available.initialQuantity, data.rule), true);
  assert.equal(validateQuantity(byState['invalid-quantity'].initialQuantity, data.rule), false);
  assert.deepEqual(byState.available.actions, { addToCartDisabled: false, requestQuoteDisabled: false });
  assert.deepEqual(byState['out-of-stock'].actions, { addToCartDisabled: true, requestQuoteDisabled: true });
  assert.deepEqual(byState['invalid-quantity'].actions, { addToCartDisabled: true, requestQuoteDisabled: false });
  assert.deepEqual(byState.unavailable.actions, { addToCartDisabled: true, requestQuoteDisabled: true });
  assert.deepEqual(byState['price-missing'].actions, { addToCartDisabled: true, requestQuoteDisabled: true });
  assert.equal(byState['price-missing'].message, 'Price unavailable for this product');
  assert.deepEqual(byState['price-missing'].acIds, []);
  assert.match(byState['price-missing'].gap, /no acceptance criterion covers this state/);
  assert.deepEqual(validateFixtureData(data), []);
});

test('seeded negative fixture fails validation with invalid quantity error', () => {
  const data = readJson('fixtures/negative/quantity-selector.invalid.fixture.json');
  const problems = validateFixtureData(data);
  assert.ok(problems.some((line) => line.startsWith('ERROR fixture_invalid_quantity state Available:')));
});

test('dxp hooks stay verified and preview fallback uses labelled SLDS 2.264.3 values', () => {
  const css = fs.readFileSync(path.join(root, 'src/styles/tokens.generated.css'), 'utf8');
  const tokens = readJson('src/generated/tokens.json');
  const upstream = readJson('upstream.json');
  assert.equal(tokens.status, 'slds-preview');
  assert.equal(tokens.source.commit, upstream.commit);
  assert.equal(tokens.layers.preview_fallback.source.name, 'Salesforce Lightning Design System');
  assert.equal(tokens.layers.preview_fallback.source.version, '2.264.3');
  assert.equal(tokens.dxpHooks.summary.hooks, 37);
  assert.equal(tokens.dxpHooks.summary.T2_literal_fallbacks, 6);
  assert.equal(tokens.dxpHooks.summary.T3_variable_dependencies, 7);
  assert.equal(tokens.dxpHooks.summary.U_unknown, 24);
  assert.match(css, /GENERATED — SINGLE TOKEN FILE/);
  assert.match(css, /preview_fallback: verified Salesforce Lightning Design System 2\.264\.3 preview values/);
  assert.match(css, /--dxp-c-number-input-width: 5\.5rem; \/\* T2 literal fallback \*\//);
  assert.match(css, /--dxp-s-button-color: var\(--dxp-g-brand\); \/\* T3 dependency \*\//);
  assert.match(css, /--color-bg: #f3f3f3; \/\* SLDS 2\.264\.3 — color-neutral-base-95 \*\//);
  assert.match(css, /--color-ink: #032d60; \/\* SLDS 2\.264\.3 — color-brand-base-20 \*\//);
  assert.match(css, /--color-accent: #0176d3; \/\* SLDS 2\.264\.3 — color-brand-base-50 \/ button brand background \*\//);
  assert.match(css, /--color-accent-ink: #014486; \/\* SLDS 2\.264\.3 — color-brand-base-30 \/ button brand hover \*\//);
  assert.match(css, /--color-focus: #0b5cab; \/\* SLDS 2\.264\.3 — color-brand-base-40 \/ shadow-outline-focus-1 \*\//);
  assert.match(css, /--color-disabled-bg: #f3f3f3;/);
  assert.match(css, /--color-amber-bg: #fedfd0;/);
  assert.match(css, /--color-positive-bg: #cdefc4;/);
  assert.match(css, /--color-negative-bg: #feded8;/);
  assert.doesNotMatch(css, /--dxp-g-brand:/);
  assert.doesNotMatch(css, /--color-ink: #(?:0000ff|1e90ff|0066ff)/i);
  for (const hook of Object.values(tokens.dxpHooks.hooks)) {
    if (hook.tier === 'U') {
      assert.equal(hook.standardValue, null);
      assert.equal(hook.cssValue, null);
      assert.equal(hook.fallback, null);
    }
  }
});

test('seeded green palette fixture is caught and generated or preview CSS contains no legacy palette', () => {
  const seeded = fs.readFileSync(path.join(root, 'fixtures/negative/tokens.green-palette.css'), 'utf8');
  const hits = legacyPaletteHits(seeded);
  assert.ok(hits.includes('#3b4d61'));
  assert.ok(hits.includes('#f6f5ed'));
  assert.ok(hits.includes('#153532'));
  assert.ok(hits.includes('rgba(21, 53, 50'));
  for (const relative of ['src/styles/tokens.generated.css', 'src/styles/preview.css', 'src/styles/embed.css', 'src/styles/components.css']) {
    const text = fs.readFileSync(path.join(root, relative), 'utf8');
    assert.deepEqual(legacyPaletteHits(text), [], `${relative} still contains retired green palette values`);
  }
});
