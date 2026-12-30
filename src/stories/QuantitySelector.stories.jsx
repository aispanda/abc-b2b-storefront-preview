import React from 'react';
import { expect, within } from '@storybook/test';
import { QuantitySelector } from '../components/QuantitySelector.jsx';
import quantitySelectorData from '../generated/quantity-selector.json';
import quantitySelectorFixtures from '../../fixtures/quantity-selector.fixtures.json';

const statesById = Object.fromEntries(
  quantitySelectorData.screenStates.map((state) => [state.stateId, state]),
);

const labels = {
  quantity: quantitySelectorData.component.name.replace(/\s+selector$/i, ''),
  addToCart: quantitySelectorData.componentsById['CMP-109'].name.replace(/\s+action$/i, ''),
  requestQuote: quantitySelectorData.componentsById['CMP-110'].name.replace(/\s+action$/i, ''),
};

function propsFor(storyName) {
  const fixture = quantitySelectorFixtures.states.find((state) => state.storyName === storyName);
  if (!fixture) throw new Error(`Missing fixture for story ${storyName}`);
  return {
    state: fixture.stateId,
    initialQuantity: fixture.initialQuantity,
    rule: quantitySelectorFixtures.rule,
    copy: quantitySelectorData.uiCopy,
    statesById,
    labels,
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
    (Story) => (
      <main className="preview-shell">
        <Story />
      </main>
    ),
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
    expect(input.disabled).toBe(true);
    expect(canvas.getByRole('button', { name: labels.addToCart }).disabled).toBe(true);
    expect(canvas.getByRole('button', { name: labels.requestQuote }).disabled).toBe(true);
    expect(canvas.getByTestId('state-message').textContent).toBe(fixture.message);
    expect(canvasElement.querySelector('[data-state]').getAttribute('aria-busy')).toBe('true');
  },
};

export const Available = {
  args: propsFor('Available'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const fixture = stateById('available');
    const input = canvas.getByLabelText(labels.quantity);
    expect(canvasElement.querySelector('[data-state]').getAttribute('data-state')).toBe('available');
    expect(input.disabled).toBe(false);
    expect(input.value).toBe('1');
    expect(canvas.getByRole('button', { name: labels.addToCart }).disabled).toBe(false);
    expect(canvas.getByRole('button', { name: labels.requestQuote }).disabled).toBe(false);
    expect(canvas.getByTestId('state-message').textContent).toBe(fixture.message);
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
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(canvas.getByRole('button', { name: labels.addToCart }).disabled).toBe(true);
    expect(canvas.getByRole('button', { name: labels.requestQuote }).disabled).toBe(false);
    expect(canvas.getByTestId('state-message').textContent).toBe(fixture.message);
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
