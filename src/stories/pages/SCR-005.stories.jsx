import React from 'react';
import { expect } from '@storybook/test';
import { StorefrontPage } from '../../components/StorefrontPages.jsx';
import pages from '../../../src/generated/storefront-pages.json';

const SCREEN_ID = "SCR-005";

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
  title: "Pages/SCR-005 Register / Self-Registration page",
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default meta;

export const Page_form = makeStory('form');
export const Page_validating = makeStory('validating');
export const Page_submitting = makeStory('submitting');
export const Page_verificationPending = makeStory('verification-pending');
export const Page_error = makeStory('error');
export const Page_success = makeStory('success');
