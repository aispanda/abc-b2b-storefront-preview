import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveEmbedState } from '../src/lib/embed-state.js';
import { QUANTITY_STATE_ORDER, QUANTITY_STORY_NAMES } from '../src/lib/quantity.js';

test('embed state resolves every query and hash state', () => {
  assert.deepEqual(QUANTITY_STATE_ORDER, [
    'loading',
    'available',
    'out-of-stock',
    'invalid-quantity',
    'error',
    'unavailable',
    'price-missing',
  ]);
  for (const stateId of QUANTITY_STATE_ORDER) {
    assert.equal(resolveEmbedState(`?state=${stateId}`, ''), stateId);
    assert.equal(resolveEmbedState('', `#${stateId}`), stateId);
    assert.equal(resolveEmbedState('', `#/${stateId}`), stateId);
    assert.equal(resolveEmbedState(`?state=${QUANTITY_STORY_NAMES[stateId]}`, ''), stateId);
  }
});

test('embed state falls back to available for missing or unknown input', () => {
  assert.equal(resolveEmbedState('', ''), 'available');
  assert.equal(resolveEmbedState('?state=not-a-state', '#also-unknown'), 'available');
  assert.equal(resolveEmbedState('?state=invalid-quantity', '#error'), 'invalid-quantity');
  assert.equal(resolveEmbedState('', '#loading'), 'loading');
});
