import { QUANTITY_STATE_ORDER, QUANTITY_STORY_NAMES, validateQuantity } from '../../src/lib/quantity.js';

export function validateFixtureData(data, { requireAllStates = true } = {}) {
  const problems = [];
  if (!data || data.schemaVersion !== 1) {
    problems.push('ERROR fixture_schema fixture: schemaVersion must be 1');
  }
  if (!data?.synthetic) {
    problems.push('ERROR fixture_privacy fixture: fixture must be marked synthetic');
  }
  const rule = data?.rule;
  if (
    !rule ||
    !Number.isInteger(rule.minimum) ||
    !Number.isInteger(rule.maximum) ||
    !Number.isInteger(rule.increment) ||
    rule.increment <= 0 ||
    rule.minimum > rule.maximum
  ) {
    problems.push('ERROR fixture_rule rule: minimum, maximum and increment must be positive valid integers');
  }
  const states = Array.isArray(data?.states) ? data.states : [];
  if (!states.length) {
    problems.push('ERROR fixture_states fixture: states must be a non-empty list');
  }
  const seen = new Set();
  for (const state of states) {
    const stateId = state?.stateId || 'unknown';
    const storyName = state?.storyName || stateId;
    const label = `state ${storyName}`;
    if (!QUANTITY_STATE_ORDER.includes(stateId)) {
      problems.push(`ERROR fixture_unknown_state ${label}: unknown stateId ${stateId}`);
    }
    if (seen.has(stateId)) {
      problems.push(`ERROR fixture_duplicate_state ${label}: duplicate stateId ${stateId}`);
    }
    seen.add(stateId);
    if (state?.storyName !== QUANTITY_STORY_NAMES[stateId]) {
      problems.push(`ERROR fixture_story_name ${label}: storyName must match ${QUANTITY_STORY_NAMES[stateId] || 'the state mapping'}`);
    }
    if (!state?.messageKey || !state?.message) {
      problems.push(`ERROR fixture_message ${label}: messageKey and message are required`);
    }
    if (state?.helperKey !== 'storefront.pdp.quantity.help' || !state?.helperText) {
      problems.push(`ERROR fixture_helper ${label}: quantity helper copy is required`);
    }
    const disabled = Array.isArray(state?.disabledComponentIds) ? state.disabledComponentIds : null;
    if (!disabled) {
      problems.push(`ERROR fixture_disabled ${label}: disabledComponentIds must be a list`);
    }
    if (typeof state?.actions?.addToCartDisabled !== 'boolean' || typeof state?.actions?.requestQuoteDisabled !== 'boolean') {
      problems.push(`ERROR fixture_actions ${label}: action flags must be booleans`);
    } else if (disabled) {
      if (state.actions.addToCartDisabled !== disabled.includes('CMP-109')) {
        problems.push(`ERROR fixture_actions ${label}: addToCartDisabled must match CMP-109 in disabledComponentIds`);
      }
      if (state.actions.requestQuoteDisabled !== disabled.includes('CMP-110')) {
        problems.push(`ERROR fixture_actions ${label}: requestQuoteDisabled must match CMP-110 in disabledComponentIds`);
      }
    }
    if (!Array.isArray(state?.acIds)) {
      problems.push(`ERROR fixture_acceptance ${label}: acIds must be a list`);
    } else if (!state.acIds.length && !String(state?.gap ?? '').trim()) {
      problems.push(`ERROR fixture_acceptance ${label}: acIds must be non-empty or gap must name the missing acceptance criterion`);
    }
    if (rule && Number.isInteger(rule.minimum) && Number.isInteger(rule.maximum) && Number.isInteger(rule.increment) && rule.increment > 0) {
      if (stateId === 'available' && !validateQuantity(state?.initialQuantity, rule)) {
        problems.push(`ERROR fixture_invalid_quantity ${label}: available fixture quantity ${String(state?.initialQuantity)} is not allowed by the rule`);
      }
      if (stateId === 'invalid-quantity' && validateQuantity(state?.initialQuantity, rule)) {
        problems.push(`ERROR fixture_invalid_quantity ${label}: invalid-quantity fixture quantity ${String(state?.initialQuantity)} must be invalid`);
      }
      if (!['available', 'invalid-quantity', 'loading'].includes(stateId) && !Number.isInteger(state?.initialQuantity)) {
        problems.push(`ERROR fixture_quantity ${label}: non-editable state quantity must be an integer or null for loading`);
      }
    }
  }
  if (requireAllStates) {
    for (const stateId of QUANTITY_STATE_ORDER) {
      if (!seen.has(stateId)) {
        problems.push(`ERROR fixture_missing_state fixture: missing required state ${stateId}`);
      }
    }
  }
  return problems;
}
