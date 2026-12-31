import React from 'react';
import { expect } from '@storybook/test';
import { ScreenComponent } from '../../components/StorefrontScreens.jsx';
import fixtures from '../../../fixtures/storefront-screens.fixtures.json';

const SCREEN_ID = "SCR-020";
const SCREEN_TITLE = "Split Shipment page";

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
  title: "SCR-020 Split Shipment page",
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const CMP193_loading = makeStory('CMP-193', 'loading');
export const CMP193_editing = makeStory('CMP-193', 'editing');
export const CMP193_validating = makeStory('CMP-193', 'validating');
export const CMP193_error = makeStory('CMP-193', 'error');
export const CMP193_ready = makeStory('CMP-193', 'ready');
export const CMP193_placeholder = makeStory('CMP-193', 'placeholder');
export const CMP194_loading = makeStory('CMP-194', 'loading');
export const CMP194_editing = makeStory('CMP-194', 'editing');
export const CMP194_validating = makeStory('CMP-194', 'validating');
export const CMP194_error = makeStory('CMP-194', 'error');
export const CMP194_ready = makeStory('CMP-194', 'ready');
export const CMP194_placeholder = makeStory('CMP-194', 'placeholder');
export const CMP195_loading = makeStory('CMP-195', 'loading');
export const CMP195_editing = makeStory('CMP-195', 'editing');
export const CMP195_validating = makeStory('CMP-195', 'validating');
export const CMP195_error = makeStory('CMP-195', 'error');
export const CMP195_ready = makeStory('CMP-195', 'ready');
export const CMP195_placeholder = makeStory('CMP-195', 'placeholder');
