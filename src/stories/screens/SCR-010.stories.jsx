import React from 'react';
import { expect } from '@storybook/test';
import { ScreenComponent } from '../../components/StorefrontScreens.jsx';
import fixtures from '../../../fixtures/storefront-screens.fixtures.json';

const SCREEN_ID = "SCR-010";
const SCREEN_TITLE = "Address List page";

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
  title: "SCR-010 Address List page",
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const CMP172_loading = makeStory('CMP-172', 'loading');
export const CMP172_empty = makeStory('CMP-172', 'empty');
export const CMP172_populated = makeStory('CMP-172', 'populated');
export const CMP172_deleteConfirm = makeStory('CMP-172', 'delete-confirm');
export const CMP172_error = makeStory('CMP-172', 'error');
export const CMP173_loading = makeStory('CMP-173', 'loading');
export const CMP173_empty = makeStory('CMP-173', 'empty');
export const CMP173_populated = makeStory('CMP-173', 'populated');
export const CMP173_deleteConfirm = makeStory('CMP-173', 'delete-confirm');
export const CMP173_error = makeStory('CMP-173', 'error');
export const CMP174_loading = makeStory('CMP-174', 'loading');
export const CMP174_empty = makeStory('CMP-174', 'empty');
export const CMP174_populated = makeStory('CMP-174', 'populated');
export const CMP174_deleteConfirm = makeStory('CMP-174', 'delete-confirm');
export const CMP174_error = makeStory('CMP-174', 'error');
