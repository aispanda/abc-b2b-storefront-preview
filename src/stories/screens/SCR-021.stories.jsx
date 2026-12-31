import React from 'react';
import { expect } from '@storybook/test';
import { ScreenComponent } from '../../components/StorefrontScreens.jsx';
import fixtures from '../../../fixtures/storefront-screens.fixtures.json';

const SCREEN_ID = "SCR-021";
const SCREEN_TITLE = "Order Templates list page";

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
  title: "SCR-021 Order Templates list page",
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const CMP196_loading = makeStory('CMP-196', 'loading');
export const CMP196_empty = makeStory('CMP-196', 'empty');
export const CMP196_populated = makeStory('CMP-196', 'populated');
export const CMP196_error = makeStory('CMP-196', 'error');
export const CMP197_loading = makeStory('CMP-197', 'loading');
export const CMP197_empty = makeStory('CMP-197', 'empty');
export const CMP197_populated = makeStory('CMP-197', 'populated');
export const CMP197_error = makeStory('CMP-197', 'error');
export const CMP198_loading = makeStory('CMP-198', 'loading');
export const CMP198_empty = makeStory('CMP-198', 'empty');
export const CMP198_populated = makeStory('CMP-198', 'populated');
export const CMP198_error = makeStory('CMP-198', 'error');
