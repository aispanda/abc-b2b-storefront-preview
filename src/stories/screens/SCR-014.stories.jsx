import React from 'react';
import { expect } from '@storybook/test';
import { ScreenComponent } from '../../components/StorefrontScreens.jsx';
import fixtures from '../../../fixtures/storefront-screens.fixtures.json';

const SCREEN_ID = "SCR-014";
const SCREEN_TITLE = "Search Results page";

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
  title: "SCR-014 Search Results page",
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const CMP139_loading = makeStory('CMP-139', 'loading');
export const CMP139_results = makeStory('CMP-139', 'results');
export const CMP139_noResults = makeStory('CMP-139', 'no-results');
export const CMP139_error = makeStory('CMP-139', 'error');
export const CMP140_loading = makeStory('CMP-140', 'loading');
export const CMP140_results = makeStory('CMP-140', 'results');
export const CMP140_noResults = makeStory('CMP-140', 'no-results');
export const CMP140_error = makeStory('CMP-140', 'error');
export const CMP141_loading = makeStory('CMP-141', 'loading');
export const CMP141_results = makeStory('CMP-141', 'results');
export const CMP141_noResults = makeStory('CMP-141', 'no-results');
export const CMP141_error = makeStory('CMP-141', 'error');
export const CMP142_loading = makeStory('CMP-142', 'loading');
export const CMP142_results = makeStory('CMP-142', 'results');
export const CMP142_noResults = makeStory('CMP-142', 'no-results');
export const CMP142_error = makeStory('CMP-142', 'error');
export const CMP143_loading = makeStory('CMP-143', 'loading');
export const CMP143_results = makeStory('CMP-143', 'results');
export const CMP143_noResults = makeStory('CMP-143', 'no-results');
export const CMP143_error = makeStory('CMP-143', 'error');
