import React from 'react';
import { expect } from '@storybook/test';
import { ScreenComponent } from '../../components/StorefrontScreens.jsx';
import fixtures from '../../../fixtures/storefront-screens.fixtures.json';

const SCREEN_ID = "SCR-018";
const SCREEN_TITLE = "Cart Detail page";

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
  title: "SCR-018 Cart Detail page",
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const CMP187_loading = makeStory('CMP-187', 'loading');
export const CMP187_ready = makeStory('CMP-187', 'ready');
export const CMP187_empty = makeStory('CMP-187', 'empty');
export const CMP187_locked = makeStory('CMP-187', 'locked');
export const CMP187_error = makeStory('CMP-187', 'error');
export const CMP188_loading = makeStory('CMP-188', 'loading');
export const CMP188_ready = makeStory('CMP-188', 'ready');
export const CMP188_empty = makeStory('CMP-188', 'empty');
export const CMP188_locked = makeStory('CMP-188', 'locked');
export const CMP188_error = makeStory('CMP-188', 'error');
export const CMP189_loading = makeStory('CMP-189', 'loading');
export const CMP189_ready = makeStory('CMP-189', 'ready');
export const CMP189_empty = makeStory('CMP-189', 'empty');
export const CMP189_locked = makeStory('CMP-189', 'locked');
export const CMP189_error = makeStory('CMP-189', 'error');
