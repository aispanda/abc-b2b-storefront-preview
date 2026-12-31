import React from 'react';
import { expect } from '@storybook/test';
import { ScreenComponent } from '../../components/StorefrontScreens.jsx';
import fixtures from '../../../fixtures/storefront-screens.fixtures.json';

const SCREEN_ID = "SCR-017";
const SCREEN_TITLE = "Cart List page";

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
  title: "SCR-017 Cart List page",
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const CMP184_loading = makeStory('CMP-184', 'loading');
export const CMP184_empty = makeStory('CMP-184', 'empty');
export const CMP184_populated = makeStory('CMP-184', 'populated');
export const CMP184_error = makeStory('CMP-184', 'error');
export const CMP185_loading = makeStory('CMP-185', 'loading');
export const CMP185_empty = makeStory('CMP-185', 'empty');
export const CMP185_populated = makeStory('CMP-185', 'populated');
export const CMP185_error = makeStory('CMP-185', 'error');
export const CMP186_loading = makeStory('CMP-186', 'loading');
export const CMP186_empty = makeStory('CMP-186', 'empty');
export const CMP186_populated = makeStory('CMP-186', 'populated');
export const CMP186_error = makeStory('CMP-186', 'error');
