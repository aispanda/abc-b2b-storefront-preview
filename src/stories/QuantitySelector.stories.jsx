import React from 'react';
import { expect, within } from '@storybook/test';
import { QuantitySelector } from '../components/QuantitySelector.jsx';
import { QUANTITY_COPY_KEYS } from '../lib/quantity.js';
import quantitySelectorData from '../generated/quantity-selector.json';
import quantitySelectorFixtures from '../../fixtures/quantity-selector.fixtures.json';

const statesById = Object.fromEntries(
  quantitySelectorData.screenStates.map((state) => [state.stateId, state]),
);

const labels = {
  quantity: quantitySelectorData.uiCopy[QUANTITY_COPY_KEYS.quantityLabel],
  addToCart: quantitySelectorData.uiCopy[QUANTITY_COPY_KEYS.addToCartLabel],
  requestQuote: quantitySelectorData.uiCopy[QUANTITY_COPY_KEYS.requestQuoteLabel],
};

function propsFor(storyName) {
  const fixture = quantitySelectorFixtures.states.find((state) => state.storyName === storyName);
  if (!fixture) throw new Error(`Missing fixture for story ${storyName}`);
  return {
    state: fixture.stateId,
    initialQuantity: fixture.initialQuantity,
    rule: quantitySelectorFixtures.rule,
    ruleText: quantitySelectorFixtures.rule.text,
    copy: quantitySelectorData.uiCopy,
    statesById,
  };
}

const stateById = (stateId) => quantitySelectorFixtures.states.find((state) => state.stateId === stateId);

const meta = {
  title: 'SCR-015/CMP-107 Quantity Selector',
  component: QuantitySelector,
  parameters: {
    layout: 'fullscreen',
    a11y: { test: 'error' },
  },
  decorators: [
    (Story, context) => {
      const rule = context.args?.rule || quantitySelectorFixtures.rule;
      return (
        <main className="preview-shell">
          <div className="preview-page">
            <header className="preview-header">
              <p className="preview-eyebrow">SCR-015 / CMP-107</p>
              <h1 className="preview-title">Product purchase preview</h1>
              <p className="preview-subtitle">Page chrome lives in the story; component text comes from ui-copy keys.</p>
              <p className="story-meta">
                Synthetic fixture: {context.name} | fixture rule min {rule.minimum}, max {rule.maximum}, step {rule.increment}
              </p>
            </header>
            <Story />
          </div>
        </main>
      );
    },
  ],
  render: (args) => <QuantitySelector {...args} />,
};

export default meta;

export const Loading = {
  args: propsFor('Loading'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const fixture = stateById('loading');
    const input = canvas.getByLabelText(labels.quantity);
    expect(canvasElement.querySelector('[data-state]').getAttribute('data-state')).toBe('loading');
    expect(canvasElement.querySelector('[data-state]').getAttribute('aria-busy')).toBe('true');
    expect(input.disabled).toBe(true);
    expect(canvas.getByRole('button', { name: labels.addToCart }).disabled).toBe(true);
    expect(canvas.getByRole('button', { name: labels.requestQuote }).disabled).toBe(true);
    expect(canvas.getByTestId('state-message').textContent).toBe(fixture.message);
  },
};

export const Available = {
  args: propsFor('Available'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText(labels.quantity);
    expect(canvasElement.querySelector('[data-state]').getAttribute('data-state')).toBe('available');
    expect(input.disabled).toBe(false);
    expect(input.value).toBe('2');
    expect(canvas.getByRole('button', { name: labels.addToCart }).disabled).toBe(false);
    expect(canvas.getByRole('button', { name: labels.requestQuote }).disabled).toBe(false);
    expect(canvas.queryByTestId('state-message')).toBeNull();
    expect(canvas.getByTestId('quantity-rule').textContent).toBe(quantitySelectorFixtures.rule.text);
  },
};

export const OutOfStock = {
  args: propsFor('OutOfStock'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const fixture = stateById('out-of-stock');
    const input = canvas.getByLabelText(labels.quantity);
    expect(canvasElement.querySelector('[data-state]').getAttribute('data-state')).toBe('out-of-stock');
    expect(input.disabled).toBe(true);
    expect(canvas.getByRole('button', { name: labels.addToCart }).disabled).toBe(true);
    expect(canvas.getByRole('button', { name: labels.requestQuote }).disabled).toBe(true);
    expect(canvas.getByTestId('state-message').textContent).toBe(fixture.message);
  },
};

export const InvalidQuantity = {
  args: propsFor('InvalidQuantity'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const fixture = stateById('invalid-quantity');
    const input = canvas.getByLabelText(labels.quantity);
    expect(canvasElement.querySelector('[data-state]').getAttribute('data-state')).toBe('invalid-quantity');
    expect(input.disabled).toBe(false);
    expect(input.value).toBe('5');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(canvas.getByRole('button', { name: labels.addToCart }).disabled).toBe(true);
    expect(canvas.getByRole('button', { name: labels.requestQuote }).disabled).toBe(false);
    expect(canvas.getByTestId('state-message').textContent).toBe(fixture.message);
    expect(canvas.getByTestId('quantity-rule').textContent).toBe(quantitySelectorFixtures.rule.text);
  },
};

export const Error = {
  args: propsFor('Error'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const fixture = stateById('error');
    const input = canvas.getByLabelText(labels.quantity);
    expect(canvasElement.querySelector('[data-state]').getAttribute('data-state')).toBe('error');
    expect(input.disabled).toBe(true);
    expect(canvas.getByRole('button', { name: labels.addToCart }).disabled).toBe(true);
    expect(canvas.getByRole('button', { name: labels.requestQuote }).disabled).toBe(true);
    expect(canvas.getByTestId('state-message').textContent).toBe(fixture.message);
  },
};

export const Unavailable = {
  args: propsFor('Unavailable'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const fixture = stateById('unavailable');
    const input = canvas.getByLabelText(labels.quantity);
    expect(canvasElement.querySelector('[data-state]').getAttribute('data-state')).toBe('unavailable');
    expect(input.disabled).toBe(true);
    expect(canvas.getByRole('button', { name: labels.addToCart }).disabled).toBe(true);
    expect(canvas.getByRole('button', { name: labels.requestQuote }).disabled).toBe(true);
    expect(canvas.getByTestId('state-message').textContent).toBe(fixture.message);
  },
};

export const PriceMissing = {
  args: propsFor('PriceMissing'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const fixture = stateById('price-missing');
    const input = canvas.getByLabelText(labels.quantity);
    expect(canvasElement.querySelector('[data-state]').getAttribute('data-state')).toBe('price-missing');
    expect(input.disabled).toBe(true);
    expect(canvas.getByRole('button', { name: labels.addToCart }).disabled).toBe(true);
    expect(canvas.getByRole('button', { name: labels.requestQuote }).disabled).toBe(true);
    expect(canvas.getByTestId('state-message').textContent).toBe(fixture.message);
    expect(fixture.message).toBe(quantitySelectorData.uiCopy['storefront.pdp.price.missing']);
  },
};
