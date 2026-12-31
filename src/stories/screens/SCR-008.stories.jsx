import React from 'react';
import { expect } from '@storybook/test';
import { ScreenComponent } from '../../components/StorefrontScreens.jsx';
import fixtures from '../../../fixtures/storefront-screens.fixtures.json';

const SCREEN_ID = "SCR-008";
const SCREEN_TITLE = "My Account page";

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
  title: "SCR-008 My Account page",
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const CMP166_loading = makeStory('CMP-166', 'loading');
export const CMP166_ready = makeStory('CMP-166', 'ready');
export const CMP166_empty = makeStory('CMP-166', 'empty');
export const CMP166_denied = makeStory('CMP-166', 'denied');
export const CMP166_error = makeStory('CMP-166', 'error');
export const CMP167_loading = makeStory('CMP-167', 'loading');
export const CMP167_ready = makeStory('CMP-167', 'ready');
export const CMP167_empty = makeStory('CMP-167', 'empty');
export const CMP167_denied = makeStory('CMP-167', 'denied');
export const CMP167_error = makeStory('CMP-167', 'error');
export const CMP168_loading = makeStory('CMP-168', 'loading');
export const CMP168_ready = makeStory('CMP-168', 'ready');
export const CMP168_empty = makeStory('CMP-168', 'empty');
export const CMP168_denied = makeStory('CMP-168', 'denied');
export const CMP168_error = makeStory('CMP-168', 'error');
