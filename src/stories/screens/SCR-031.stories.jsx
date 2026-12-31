import React from 'react';
import { expect } from '@storybook/test';
import { ScreenComponent } from '../../components/StorefrontScreens.jsx';
import fixtures from '../../../fixtures/storefront-screens.fixtures.json';

const SCREEN_ID = "SCR-031";
const SCREEN_TITLE = "Profile menu (Account Switcher)";

function Frame({ componentId, stateId }) {
  const screen = fixtures.screens[SCREEN_ID];
  const component = screen.components[componentId];
  const state = screen.states.find((item) => item.stateId === stateId);
  return (
    <main className="preview-shell">
      <div className="preview-page preview-page--wide">
        <header className="preview-header">
          <p className="preview-eyebrow">{SCREEN_ID} / {componentId}</p>
          <h1 className="preview-title">{component.name}</h1>
          <p className="preview-subtitle">Synthetic preview from frozen CSV contracts. State messages and disabled actions come from the screen registers.</p>
          <p className="story-meta">Synthetic fixture: {SCREEN_TITLE} | {component.name} | state {stateId} | {state.trigger}</p>
        </header>
        <ScreenComponent screenId={SCREEN_ID} componentId={componentId} stateId={stateId} />
      </div>
    </main>
  );
}

function makeStory(componentId, stateId) {
  const component = fixtures.screens[SCREEN_ID].components[componentId];
  return {
    name: `${componentId} ${stateId}`,
    render: () => <Frame componentId={componentId} stateId={stateId} />,
    play: async ({ canvasElement }) => {
      const root = canvasElement.querySelector('[data-screen="' + SCREEN_ID + '"][data-component="' + componentId + '"]');
      expect(root).not.toBeNull();
      expect(root.getAttribute('data-state')).toBe(stateId);
      expect(root.getAttribute('aria-label')).toBe(component.name);
    },
  };
}

const meta = {
  title: "SCR-031 Profile menu (Account Switcher)",
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const CMP217_closed = makeStory('CMP-217', 'closed');
export const CMP217_open = makeStory('CMP-217', 'open');
export const CMP217_switching = makeStory('CMP-217', 'switching');
export const CMP217_switched = makeStory('CMP-217', 'switched');
export const CMP217_error = makeStory('CMP-217', 'error');
export const CMP218_closed = makeStory('CMP-218', 'closed');
export const CMP218_open = makeStory('CMP-218', 'open');
export const CMP218_switching = makeStory('CMP-218', 'switching');
export const CMP218_switched = makeStory('CMP-218', 'switched');
export const CMP218_error = makeStory('CMP-218', 'error');
export const CMP219_closed = makeStory('CMP-219', 'closed');
export const CMP219_open = makeStory('CMP-219', 'open');
export const CMP219_switching = makeStory('CMP-219', 'switching');
export const CMP219_switched = makeStory('CMP-219', 'switched');
export const CMP219_error = makeStory('CMP-219', 'error');
