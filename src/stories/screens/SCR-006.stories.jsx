import React from 'react';
import { expect } from '@storybook/test';
import { ScreenComponent } from '../../components/StorefrontScreens.jsx';
import fixtures from '../../../fixtures/storefront-screens.fixtures.json';

const SCREEN_ID = "SCR-006";
const SCREEN_TITLE = "Forgot Password page";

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
  title: "SCR-006 Forgot Password page",
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const CMP160_form = makeStory('CMP-160', 'form');
export const CMP160_validationError = makeStory('CMP-160', 'validation-error');
export const CMP160_submitted = makeStory('CMP-160', 'submitted');
export const CMP160_error = makeStory('CMP-160', 'error');
export const CMP161_form = makeStory('CMP-161', 'form');
export const CMP161_validationError = makeStory('CMP-161', 'validation-error');
export const CMP161_submitted = makeStory('CMP-161', 'submitted');
export const CMP161_error = makeStory('CMP-161', 'error');
export const CMP162_form = makeStory('CMP-162', 'form');
export const CMP162_validationError = makeStory('CMP-162', 'validation-error');
export const CMP162_submitted = makeStory('CMP-162', 'submitted');
export const CMP162_error = makeStory('CMP-162', 'error');
