import React from 'react';
import { expect } from '@storybook/test';
import { ScreenComponent } from '../../components/StorefrontScreens.jsx';
import fixtures from '../../../fixtures/storefront-screens.fixtures.json';

const SCREEN_ID = "SCR-009";
const SCREEN_TITLE = "Profile page";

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
  title: "SCR-009 Profile page",
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const CMP169_loading = makeStory('CMP-169', 'loading');
export const CMP169_view = makeStory('CMP-169', 'view');
export const CMP169_edit = makeStory('CMP-169', 'edit');
export const CMP169_validationError = makeStory('CMP-169', 'validation-error');
export const CMP169_saved = makeStory('CMP-169', 'saved');
export const CMP170_loading = makeStory('CMP-170', 'loading');
export const CMP170_view = makeStory('CMP-170', 'view');
export const CMP170_edit = makeStory('CMP-170', 'edit');
export const CMP170_validationError = makeStory('CMP-170', 'validation-error');
export const CMP170_saved = makeStory('CMP-170', 'saved');
export const CMP171_loading = makeStory('CMP-171', 'loading');
export const CMP171_view = makeStory('CMP-171', 'view');
export const CMP171_edit = makeStory('CMP-171', 'edit');
export const CMP171_validationError = makeStory('CMP-171', 'validation-error');
export const CMP171_saved = makeStory('CMP-171', 'saved');
