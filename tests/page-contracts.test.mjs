import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { buildPageContract } from '../scripts/check-page-contracts.mjs';
import { checkPageContract } from '../scripts/lib/page-contract-checker.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('page contract checker passes canonical facts and catches every seeded regression category', () => {
  const canonical = buildPageContract();
  assert.deepEqual(checkPageContract(canonical), []);

  const seeded = JSON.parse(fs.readFileSync(path.join(root, 'fixtures/negative/page-contracts.invalid.json'), 'utf8'));
  const errors = checkPageContract(seeded);
  for (const code of [
    'contract_page_count',
    'contract_page_state_count',
    'contract_component_story_count',
    'contract_total_story_count',
    'contract_gap_count',
    'contract_empty_cart_visible',
    'contract_populated_cart_missing',
    'contract_dp129_not_deferred',
    'contract_dp129_note_missing',
    'contract_gap_not_labeled',
    'contract_placeholder_not_distinct',
    'contract_dead_action_button',
    'contract_review_metadata_missing',
    'contract_pdp_feedback',
    'contract_pdp_restrictions',
  ]) {
    assert.ok(errors.some((line) => line.includes(`ERROR ${code}:`)), `seeded fixture must trigger ${code}`);
  }
});
