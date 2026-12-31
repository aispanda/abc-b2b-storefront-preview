import React from 'react';
import { expect } from '@storybook/test';
import { ScreenComponent } from '../../components/StorefrontScreens.jsx';
import fixtures from '../../../fixtures/storefront-screens.fixtures.json';

const SCREEN_ID = "SCR-007";
const SCREEN_TITLE = "Change Password page";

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
  title: "SCR-007 Change Password page",
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const CMP163_form = makeStory('CMP-163', 'form');
export const CMP163_validationError = makeStory('CMP-163', 'validation-error');
export const CMP163_submitting = makeStory('CMP-163', 'submitting');
export const CMP163_success = makeStory('CMP-163', 'success');
export const CMP164_form = makeStory('CMP-164', 'form');
export const CMP164_validationError = makeStory('CMP-164', 'validation-error');
export const CMP164_submitting = makeStory('CMP-164', 'submitting');
export const CMP164_success = makeStory('CMP-164', 'success');
export const CMP165_form = makeStory('CMP-165', 'form');
export const CMP165_validationError = makeStory('CMP-165', 'validation-error');
export const CMP165_submitting = makeStory('CMP-165', 'submitting');
export const CMP165_success = makeStory('CMP-165', 'success');
