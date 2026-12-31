import React from 'react';
import { expect } from '@storybook/test';
import { ScreenComponent } from '../../components/StorefrontScreens.jsx';
import fixtures from '../../../fixtures/storefront-screens.fixtures.json';

const SCREEN_ID = "SCR-012";
const SCREEN_TITLE = "Commerce Storefront (Home) page";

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
  title: "SCR-012 Commerce Storefront (Home) page",
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const CMP178_loading = makeStory('CMP-178', 'loading');
export const CMP178_ready = makeStory('CMP-178', 'ready');
export const CMP178_empty = makeStory('CMP-178', 'empty');
export const CMP178_error = makeStory('CMP-178', 'error');
export const CMP179_loading = makeStory('CMP-179', 'loading');
export const CMP179_ready = makeStory('CMP-179', 'ready');
export const CMP179_empty = makeStory('CMP-179', 'empty');
export const CMP179_error = makeStory('CMP-179', 'error');
export const CMP180_loading = makeStory('CMP-180', 'loading');
export const CMP180_ready = makeStory('CMP-180', 'ready');
export const CMP180_empty = makeStory('CMP-180', 'empty');
export const CMP180_error = makeStory('CMP-180', 'error');
