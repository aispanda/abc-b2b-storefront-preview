import React from 'react';
import { expect } from '@storybook/test';
import { ScreenComponent } from '../../components/StorefrontScreens.jsx';
import fixtures from '../../../fixtures/storefront-screens.fixtures.json';

const SCREEN_ID = "SCR-001";
const SCREEN_TITLE = "Cart page";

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
  title: "SCR-001 Cart page",
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const CMP115_populated = makeStory('CMP-115', 'populated');
export const CMP115_empty = makeStory('CMP-115', 'empty');
export const CMP115_invalidQuantity = makeStory('CMP-115', 'invalid-quantity');
export const CMP115_denied = makeStory('CMP-115', 'denied');
export const CMP115_loading = makeStory('CMP-115', 'loading');
export const CMP116_populated = makeStory('CMP-116', 'populated');
export const CMP116_empty = makeStory('CMP-116', 'empty');
export const CMP116_invalidQuantity = makeStory('CMP-116', 'invalid-quantity');
export const CMP116_denied = makeStory('CMP-116', 'denied');
export const CMP116_loading = makeStory('CMP-116', 'loading');
export const CMP117_populated = makeStory('CMP-117', 'populated');
export const CMP117_empty = makeStory('CMP-117', 'empty');
export const CMP117_invalidQuantity = makeStory('CMP-117', 'invalid-quantity');
export const CMP117_denied = makeStory('CMP-117', 'denied');
export const CMP117_loading = makeStory('CMP-117', 'loading');
export const CMP118_populated = makeStory('CMP-118', 'populated');
export const CMP118_empty = makeStory('CMP-118', 'empty');
export const CMP118_invalidQuantity = makeStory('CMP-118', 'invalid-quantity');
export const CMP118_denied = makeStory('CMP-118', 'denied');
export const CMP118_loading = makeStory('CMP-118', 'loading');
export const CMP119_populated = makeStory('CMP-119', 'populated');
export const CMP119_empty = makeStory('CMP-119', 'empty');
export const CMP119_invalidQuantity = makeStory('CMP-119', 'invalid-quantity');
export const CMP119_denied = makeStory('CMP-119', 'denied');
export const CMP119_loading = makeStory('CMP-119', 'loading');
export const CMP120_populated = makeStory('CMP-120', 'populated');
export const CMP120_empty = makeStory('CMP-120', 'empty');
export const CMP120_invalidQuantity = makeStory('CMP-120', 'invalid-quantity');
export const CMP120_denied = makeStory('CMP-120', 'denied');
export const CMP120_loading = makeStory('CMP-120', 'loading');
export const CMP121_populated = makeStory('CMP-121', 'populated');
export const CMP121_empty = makeStory('CMP-121', 'empty');
export const CMP121_invalidQuantity = makeStory('CMP-121', 'invalid-quantity');
export const CMP121_denied = makeStory('CMP-121', 'denied');
export const CMP121_loading = makeStory('CMP-121', 'loading');
export const CMP122_populated = makeStory('CMP-122', 'populated');
export const CMP122_empty = makeStory('CMP-122', 'empty');
export const CMP122_invalidQuantity = makeStory('CMP-122', 'invalid-quantity');
export const CMP122_denied = makeStory('CMP-122', 'denied');
export const CMP122_loading = makeStory('CMP-122', 'loading');
export const CMP123_populated = makeStory('CMP-123', 'populated');
export const CMP123_empty = makeStory('CMP-123', 'empty');
export const CMP123_invalidQuantity = makeStory('CMP-123', 'invalid-quantity');
export const CMP123_denied = makeStory('CMP-123', 'denied');
export const CMP123_loading = makeStory('CMP-123', 'loading');
export const CMP124_populated = makeStory('CMP-124', 'populated');
export const CMP124_empty = makeStory('CMP-124', 'empty');
export const CMP124_invalidQuantity = makeStory('CMP-124', 'invalid-quantity');
export const CMP124_denied = makeStory('CMP-124', 'denied');
export const CMP124_loading = makeStory('CMP-124', 'loading');
export const CMP125_populated = makeStory('CMP-125', 'populated');
export const CMP125_empty = makeStory('CMP-125', 'empty');
export const CMP125_invalidQuantity = makeStory('CMP-125', 'invalid-quantity');
export const CMP125_denied = makeStory('CMP-125', 'denied');
export const CMP125_loading = makeStory('CMP-125', 'loading');
export const CMP126_populated = makeStory('CMP-126', 'populated');
export const CMP126_empty = makeStory('CMP-126', 'empty');
export const CMP126_invalidQuantity = makeStory('CMP-126', 'invalid-quantity');
export const CMP126_denied = makeStory('CMP-126', 'denied');
export const CMP126_loading = makeStory('CMP-126', 'loading');
