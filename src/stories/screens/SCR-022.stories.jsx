import React from 'react';
import { expect } from '@storybook/test';
import { ScreenComponent } from '../../components/StorefrontScreens.jsx';
import fixtures from '../../../fixtures/storefront-screens.fixtures.json';

const SCREEN_ID = "SCR-022";
const SCREEN_TITLE = "Order Template Detail page";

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
  title: "SCR-022 Order Template Detail page",
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const CMP199_loading = makeStory('CMP-199', 'loading');
export const CMP199_ready = makeStory('CMP-199', 'ready');
export const CMP199_empty = makeStory('CMP-199', 'empty');
export const CMP199_error = makeStory('CMP-199', 'error');
export const CMP200_loading = makeStory('CMP-200', 'loading');
export const CMP200_ready = makeStory('CMP-200', 'ready');
export const CMP200_empty = makeStory('CMP-200', 'empty');
export const CMP200_error = makeStory('CMP-200', 'error');
export const CMP201_loading = makeStory('CMP-201', 'loading');
export const CMP201_ready = makeStory('CMP-201', 'ready');
export const CMP201_empty = makeStory('CMP-201', 'empty');
export const CMP201_error = makeStory('CMP-201', 'error');
