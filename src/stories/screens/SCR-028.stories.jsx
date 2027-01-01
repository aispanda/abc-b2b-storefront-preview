import React from 'react';
import { expect } from '@storybook/test';
import { ScreenComponent } from '../../components/StorefrontScreens.jsx';
import fixtures from '../../../fixtures/storefront-screens.fixtures.json';
import { copy } from '../../lib/ui-copy.js';

const SCREEN_ID = "SCR-028";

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
          <p className="preview-subtitle">{copy('storybook.story.componentsSubtitle')}</p>
          <p className="story-meta">{copy('storybook.chrome.syntheticFixture', { title: screen.title, component: component.name, state: stateId, trigger: state.trigger })}</p>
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
  title: "SCR-028 Order Details page",
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const CMP146_loading = makeStory('CMP-146', 'loading');
export const CMP146_ready = makeStory('CMP-146', 'ready');
export const CMP146_denied = makeStory('CMP-146', 'denied');
export const CMP146_error = makeStory('CMP-146', 'error');
export const CMP147_loading = makeStory('CMP-147', 'loading');
export const CMP147_ready = makeStory('CMP-147', 'ready');
export const CMP147_denied = makeStory('CMP-147', 'denied');
export const CMP147_error = makeStory('CMP-147', 'error');
