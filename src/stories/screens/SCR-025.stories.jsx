import React from 'react';
import { expect } from '@storybook/test';
import { ScreenComponent } from '../../components/StorefrontScreens.jsx';
import fixtures from '../../../fixtures/storefront-screens.fixtures.json';

const SCREEN_ID = "SCR-025";
const SCREEN_TITLE = "Quote Summary Details page";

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
  title: "SCR-025 Quote Summary Details page",
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const CMP208_loading = makeStory('CMP-208', 'loading');
export const CMP208_ready = makeStory('CMP-208', 'ready');
export const CMP208_accepting = makeStory('CMP-208', 'accepting');
export const CMP208_renegotiating = makeStory('CMP-208', 'renegotiating');
export const CMP208_error = makeStory('CMP-208', 'error');
export const CMP209_loading = makeStory('CMP-209', 'loading');
export const CMP209_ready = makeStory('CMP-209', 'ready');
export const CMP209_accepting = makeStory('CMP-209', 'accepting');
export const CMP209_renegotiating = makeStory('CMP-209', 'renegotiating');
export const CMP209_error = makeStory('CMP-209', 'error');
export const CMP210_loading = makeStory('CMP-210', 'loading');
export const CMP210_ready = makeStory('CMP-210', 'ready');
export const CMP210_accepting = makeStory('CMP-210', 'accepting');
export const CMP210_renegotiating = makeStory('CMP-210', 'renegotiating');
export const CMP210_error = makeStory('CMP-210', 'error');
