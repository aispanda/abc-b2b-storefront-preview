import React from 'react';
import { expect } from '@storybook/test';
import { ScreenComponent } from '../../components/StorefrontScreens.jsx';
import fixtures from '../../../fixtures/storefront-screens.fixtures.json';

const SCREEN_ID = "SCR-005";
const SCREEN_TITLE = "Register / Self-Registration page";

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
  title: "SCR-005 Register / Self-Registration page",
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const CMP157_form = makeStory('CMP-157', 'form');
export const CMP157_validating = makeStory('CMP-157', 'validating');
export const CMP157_submitting = makeStory('CMP-157', 'submitting');
export const CMP157_verificationPending = makeStory('CMP-157', 'verification-pending');
export const CMP157_error = makeStory('CMP-157', 'error');
export const CMP157_success = makeStory('CMP-157', 'success');
export const CMP158_form = makeStory('CMP-158', 'form');
export const CMP158_validating = makeStory('CMP-158', 'validating');
export const CMP158_submitting = makeStory('CMP-158', 'submitting');
export const CMP158_verificationPending = makeStory('CMP-158', 'verification-pending');
export const CMP158_error = makeStory('CMP-158', 'error');
export const CMP158_success = makeStory('CMP-158', 'success');
export const CMP159_form = makeStory('CMP-159', 'form');
export const CMP159_validating = makeStory('CMP-159', 'validating');
export const CMP159_submitting = makeStory('CMP-159', 'submitting');
export const CMP159_verificationPending = makeStory('CMP-159', 'verification-pending');
export const CMP159_error = makeStory('CMP-159', 'error');
export const CMP159_success = makeStory('CMP-159', 'success');
