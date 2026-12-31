import React from 'react';
import { expect } from '@storybook/test';
import { ScreenComponent } from '../../components/StorefrontScreens.jsx';
import fixtures from '../../../fixtures/storefront-screens.fixtures.json';

const SCREEN_ID = "SCR-002";
const SCREEN_TITLE = "Checkout page";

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
  title: "SCR-002 Checkout page",
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const CMP148_loading = makeStory('CMP-148', 'loading');
export const CMP148_ready = makeStory('CMP-148', 'ready');
export const CMP148_recalculating = makeStory('CMP-148', 'recalculating');
export const CMP148_validationError = makeStory('CMP-148', 'validation-error');
export const CMP148_submitted = makeStory('CMP-148', 'submitted');
export const CMP149_loading = makeStory('CMP-149', 'loading');
export const CMP149_ready = makeStory('CMP-149', 'ready');
export const CMP149_recalculating = makeStory('CMP-149', 'recalculating');
export const CMP149_validationError = makeStory('CMP-149', 'validation-error');
export const CMP149_submitted = makeStory('CMP-149', 'submitted');
export const CMP150_loading = makeStory('CMP-150', 'loading');
export const CMP150_ready = makeStory('CMP-150', 'ready');
export const CMP150_recalculating = makeStory('CMP-150', 'recalculating');
export const CMP150_validationError = makeStory('CMP-150', 'validation-error');
export const CMP150_submitted = makeStory('CMP-150', 'submitted');
