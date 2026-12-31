import React from 'react';
import { expect } from '@storybook/test';
import { ScreenComponent } from '../../components/StorefrontScreens.jsx';
import fixtures from '../../../fixtures/storefront-screens.fixtures.json';

const SCREEN_ID = "SCR-004";
const SCREEN_TITLE = "Login page";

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
  title: "SCR-004 Login page",
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const CMP154_signedOut = makeStory('CMP-154', 'signed-out');
export const CMP154_authenticating = makeStory('CMP-154', 'authenticating');
export const CMP154_validationError = makeStory('CMP-154', 'validation-error');
export const CMP154_redirected = makeStory('CMP-154', 'redirected');
export const CMP155_signedOut = makeStory('CMP-155', 'signed-out');
export const CMP155_authenticating = makeStory('CMP-155', 'authenticating');
export const CMP155_validationError = makeStory('CMP-155', 'validation-error');
export const CMP155_redirected = makeStory('CMP-155', 'redirected');
export const CMP156_signedOut = makeStory('CMP-156', 'signed-out');
export const CMP156_authenticating = makeStory('CMP-156', 'authenticating');
export const CMP156_validationError = makeStory('CMP-156', 'validation-error');
export const CMP156_redirected = makeStory('CMP-156', 'redirected');
