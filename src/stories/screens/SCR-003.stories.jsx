import React from 'react';
import { expect } from '@storybook/test';
import { ScreenComponent } from '../../components/StorefrontScreens.jsx';
import fixtures from '../../../fixtures/storefront-screens.fixtures.json';

const SCREEN_ID = "SCR-003";
const SCREEN_TITLE = "Order confirmation page";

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
  title: "SCR-003 Order confirmation page",
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const CMP151_confirmed = makeStory('CMP-151', 'confirmed');
export const CMP151_pending = makeStory('CMP-151', 'pending');
export const CMP151_error = makeStory('CMP-151', 'error');
export const CMP152_confirmed = makeStory('CMP-152', 'confirmed');
export const CMP152_pending = makeStory('CMP-152', 'pending');
export const CMP152_error = makeStory('CMP-152', 'error');
export const CMP153_confirmed = makeStory('CMP-153', 'confirmed');
export const CMP153_pending = makeStory('CMP-153', 'pending');
export const CMP153_error = makeStory('CMP-153', 'error');
