import { QUANTITY_COPY_KEYS, formatQuantityRule } from './quantity.js';
import quantitySelectorData from '../generated/quantity-selector.json';
import quantitySelectorFixtures from '../../fixtures/quantity-selector.fixtures.json';
import quantityRulesConfig from '../../fixtures/quantity-rules.config.json';

export { quantitySelectorData, quantitySelectorFixtures, quantityRulesConfig };

export const quantityRuleProfiles = quantityRulesConfig.rules;

export const defaultRuleId = quantityRulesConfig.defaultRuleId;

export function resolveRuleId(search = '') {
  const value = new URLSearchParams(String(search).replace(/^\?/, '')).get('rule');
  if (!value) return defaultRuleId;
  const normalized = String(value).trim().toLowerCase();
  const match = quantityRuleProfiles.find((item) => item.id === normalized);
  return match ? match.id : defaultRuleId;
}

export function ruleProfileById(ruleId = defaultRuleId) {
  return quantityRuleProfiles.find((item) => item.id === ruleId) || quantityRuleProfiles[0];
}

export const statesById = Object.fromEntries(
  quantitySelectorData.screenStates.map((state) => [state.stateId, state]),
);

export const labels = {
  quantity: quantitySelectorData.uiCopy[QUANTITY_COPY_KEYS.quantityLabel],
  addToCart: quantitySelectorData.uiCopy[QUANTITY_COPY_KEYS.addToCartLabel],
  requestQuote: quantitySelectorData.uiCopy[QUANTITY_COPY_KEYS.requestQuoteLabel],
};

export const stateById = (stateId) => quantitySelectorFixtures.states.find((state) => state.stateId === stateId);
export const fixtureByStoryName = (storyName) => quantitySelectorFixtures.states.find((state) => state.storyName === storyName);

export const ruleObjectsById = Object.fromEntries(
  quantityRuleProfiles.map((profile) => [
    profile.id,
    profile.id === defaultRuleId
      ? quantitySelectorFixtures.rule
      : {
        ...quantitySelectorFixtures.rule,
        minimum: profile.minimum,
        maximum: profile.maximum,
        increment: profile.increment,
        text: formatQuantityRule(quantitySelectorData.uiCopy, profile),
      },
  ]),
);

export function propsForFixture(fixture, describe = 'fixture', ruleId = defaultRuleId) {
  if (!fixture) throw new Error(`Missing quantity fixture for ${describe}`);
  const profile = ruleProfileById(ruleId);
  const isDefault = profile.id === defaultRuleId;
  const rule = ruleObjectsById[profile.id] || quantitySelectorFixtures.rule;
  let initialQuantity = fixture.initialQuantity;
  if (!isDefault) {
    if (fixture.stateId === 'loading') initialQuantity = null;
    else if (fixture.stateId === 'invalid-quantity') initialQuantity = profile.invalidSample;
    else initialQuantity = profile.minimum;
  }
  return {
    state: fixture.stateId,
    initialQuantity,
    rule,
    ruleText: rule.text,
    ruleId: profile.id,
    copy: quantitySelectorData.uiCopy,
    statesById,
  };
}

export function propsForStoryName(storyName, ruleId = defaultRuleId) {
  return propsForFixture(fixtureByStoryName(storyName), storyName, ruleId);
}

export function propsForStateId(stateId, ruleId = defaultRuleId) {
  return propsForFixture(stateById(stateId), stateId, ruleId);
}
