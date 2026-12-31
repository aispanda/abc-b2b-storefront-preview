import React from 'react';
import { expect } from '@storybook/test';
import { StorefrontPage } from '../../components/StorefrontPages.jsx';
import pages from '../../../src/generated/storefront-pages.json';

const SCREEN_ID = "SCR-004";

function makeStory(stateId) {
  const page = pages.pages.find((item) => item.id === SCREEN_ID);
  const state = page.states.find((item) => item.stateId === stateId);
  return {
    name: `Page ${stateId}`,
    render: () => <StorefrontPage screenId={SCREEN_ID} stateId={stateId} />,
    play: async ({ canvasElement }) => {
      const root = canvasElement.querySelector('[data-page-screen="' + SCREEN_ID + '"][data-page-state="' + stateId + '"]');
      expect(root).not.toBeNull();
      expect(root.querySelector('.storefront-header')).not.toBeNull();
      expect(root.querySelector('.storefront-nav')).not.toBeNull();
      expect(root.querySelector('.storefront-footer')).not.toBeNull();
      expect(root.querySelectorAll('[data-testid="page-state-message"]')).toHaveLength(1);
      expect(root.querySelector('[data-testid="page-state-message"]').textContent).toContain(state.message);
    },
  };
}

const meta = {
  title: "Pages/SCR-004 Login page",
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const Page_signedOut = makeStory('signed-out');
export const Page_authenticating = makeStory('authenticating');
export const Page_validationError = makeStory('validation-error');
export const Page_redirected = makeStory('redirected');
