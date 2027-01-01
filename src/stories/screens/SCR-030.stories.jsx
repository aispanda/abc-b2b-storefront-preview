import React from 'react';
import { expect } from '@storybook/test';
import { ScreenComponent } from '../../components/StorefrontScreens.jsx';
import fixtures from '../../../fixtures/storefront-screens.fixtures.json';
import { copy } from '../../lib/ui-copy.js';

const SCREEN_ID = "SCR-030";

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
  title: "SCR-030 Subscriptions page",
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const CMP214_loading = makeStory('CMP-214', 'loading');
export const CMP214_empty = makeStory('CMP-214', 'empty');
export const CMP214_active = makeStory('CMP-214', 'active');
export const CMP214_changePending = makeStory('CMP-214', 'change-pending');
export const CMP214_error = makeStory('CMP-214', 'error');
export const CMP215_loading = makeStory('CMP-215', 'loading');
export const CMP215_empty = makeStory('CMP-215', 'empty');
export const CMP215_active = makeStory('CMP-215', 'active');
export const CMP215_changePending = makeStory('CMP-215', 'change-pending');
export const CMP215_error = makeStory('CMP-215', 'error');
export const CMP216_loading = makeStory('CMP-216', 'loading');
export const CMP216_empty = makeStory('CMP-216', 'empty');
export const CMP216_active = makeStory('CMP-216', 'active');
export const CMP216_changePending = makeStory('CMP-216', 'change-pending');
export const CMP216_error = makeStory('CMP-216', 'error');
