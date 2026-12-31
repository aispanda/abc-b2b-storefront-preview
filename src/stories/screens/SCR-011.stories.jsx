import React from 'react';
import { expect } from '@storybook/test';
import { ScreenComponent } from '../../components/StorefrontScreens.jsx';
import fixtures from '../../../fixtures/storefront-screens.fixtures.json';

const SCREEN_ID = "SCR-011";
const SCREEN_TITLE = "Address Form page";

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
  title: "SCR-011 Address Form page",
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const CMP175_form = makeStory('CMP-175', 'form');
export const CMP175_validating = makeStory('CMP-175', 'validating');
export const CMP175_saveError = makeStory('CMP-175', 'save-error');
export const CMP175_saved = makeStory('CMP-175', 'saved');
export const CMP176_form = makeStory('CMP-176', 'form');
export const CMP176_validating = makeStory('CMP-176', 'validating');
export const CMP176_saveError = makeStory('CMP-176', 'save-error');
export const CMP176_saved = makeStory('CMP-176', 'saved');
export const CMP177_form = makeStory('CMP-177', 'form');
export const CMP177_validating = makeStory('CMP-177', 'validating');
export const CMP177_saveError = makeStory('CMP-177', 'save-error');
export const CMP177_saved = makeStory('CMP-177', 'saved');
