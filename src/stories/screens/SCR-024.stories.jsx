import React from 'react';
import { expect } from '@storybook/test';
import { ScreenComponent } from '../../components/StorefrontScreens.jsx';
import fixtures from '../../../fixtures/storefront-screens.fixtures.json';

const SCREEN_ID = "SCR-024";
const SCREEN_TITLE = "Quote Details page";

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
  title: "SCR-024 Quote Details page",
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const CMP205_loading = makeStory('CMP-205', 'loading');
export const CMP205_open = makeStory('CMP-205', 'open');
export const CMP205_pending = makeStory('CMP-205', 'pending');
export const CMP205_renegotiated = makeStory('CMP-205', 'renegotiated');
export const CMP205_error = makeStory('CMP-205', 'error');
export const CMP206_loading = makeStory('CMP-206', 'loading');
export const CMP206_open = makeStory('CMP-206', 'open');
export const CMP206_pending = makeStory('CMP-206', 'pending');
export const CMP206_renegotiated = makeStory('CMP-206', 'renegotiated');
export const CMP206_error = makeStory('CMP-206', 'error');
export const CMP207_loading = makeStory('CMP-207', 'loading');
export const CMP207_open = makeStory('CMP-207', 'open');
export const CMP207_pending = makeStory('CMP-207', 'pending');
export const CMP207_renegotiated = makeStory('CMP-207', 'renegotiated');
export const CMP207_error = makeStory('CMP-207', 'error');
