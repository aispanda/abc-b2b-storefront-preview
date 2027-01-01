import React from 'react';
import { expect } from '@storybook/test';
import { ScreenComponent } from '../../components/StorefrontScreens.jsx';
import fixtures from '../../../fixtures/storefront-screens.fixtures.json';
import { copy } from '../../lib/ui-copy.js';

const SCREEN_ID = "SCR-013";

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
          <p className="preview-subtitle">{copy('storybook.story.componentsSubtitle')}</p>
          <p className="story-meta">{copy('storybook.chrome.syntheticFixture', { title: screen.title, component: component.name, state: stateId, trigger: state.trigger })}</p>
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
  title: "SCR-013 Category / Product List Page (PLP)",
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const CMP136_loading = makeStory('CMP-136', 'loading');
export const CMP136_populated = makeStory('CMP-136', 'populated');
export const CMP136_empty = makeStory('CMP-136', 'empty');
export const CMP136_noResults = makeStory('CMP-136', 'no-results');
export const CMP136_error = makeStory('CMP-136', 'error');
export const CMP137_loading = makeStory('CMP-137', 'loading');
export const CMP137_populated = makeStory('CMP-137', 'populated');
export const CMP137_empty = makeStory('CMP-137', 'empty');
export const CMP137_noResults = makeStory('CMP-137', 'no-results');
export const CMP137_error = makeStory('CMP-137', 'error');
export const CMP138_loading = makeStory('CMP-138', 'loading');
export const CMP138_populated = makeStory('CMP-138', 'populated');
export const CMP138_empty = makeStory('CMP-138', 'empty');
export const CMP138_noResults = makeStory('CMP-138', 'no-results');
export const CMP138_error = makeStory('CMP-138', 'error');
