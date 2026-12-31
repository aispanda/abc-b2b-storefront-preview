import React from 'react';
import { expect } from '@storybook/test';
import { ScreenComponent } from '../../components/StorefrontScreens.jsx';
import fixtures from '../../../fixtures/storefront-screens.fixtures.json';

const SCREEN_ID = "SCR-016";
const SCREEN_TITLE = "My Lists / Wishlist page";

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
  title: "SCR-016 My Lists / Wishlist page",
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const CMP181_loading = makeStory('CMP-181', 'loading');
export const CMP181_empty = makeStory('CMP-181', 'empty');
export const CMP181_populated = makeStory('CMP-181', 'populated');
export const CMP181_error = makeStory('CMP-181', 'error');
export const CMP182_loading = makeStory('CMP-182', 'loading');
export const CMP182_empty = makeStory('CMP-182', 'empty');
export const CMP182_populated = makeStory('CMP-182', 'populated');
export const CMP182_error = makeStory('CMP-182', 'error');
export const CMP183_loading = makeStory('CMP-183', 'loading');
export const CMP183_empty = makeStory('CMP-183', 'empty');
export const CMP183_populated = makeStory('CMP-183', 'populated');
export const CMP183_error = makeStory('CMP-183', 'error');
