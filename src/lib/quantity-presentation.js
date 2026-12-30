import { QUANTITY_COPY_KEYS } from './quantity.js';
import quantitySelectorData from '../generated/quantity-selector.json';
import quantitySelectorFixtures from '../../fixtures/quantity-selector.fixtures.json';

export { quantitySelectorData, quantitySelectorFixtures };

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

export function propsForFixture(fixture, describe = 'fixture') {
  if (!fixture) throw new Error(`Missing quantity fixture for ${describe}`);
  return {
    state: fixture.stateId,
    initialQuantity: fixture.initialQuantity,
    rule: quantitySelectorFixtures.rule,
    ruleText: quantitySelectorFixtures.rule.text,
    copy: quantitySelectorData.uiCopy,
    statesById,
  };
}

export function propsForStoryName(storyName) {
  return propsForFixture(fixtureByStoryName(storyName), storyName);
}

export function propsForStateId(stateId) {
  return propsForFixture(stateById(stateId), stateId);
}
