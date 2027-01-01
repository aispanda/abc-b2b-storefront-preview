import '../src/styles/tokens.generated.css';
import '../src/styles/spec-tokens.css';
import '../src/styles/preview.css';
import '../src/styles/components.css';
import '../src/styles/pages.css';
import React from 'react';
import { IconSprite } from '../src/components/Icon.jsx';

// Locked QA viewports (b2b-storefront-visual-qa): judge the real
// above-the-fold cut, desktop 1280x800 / mobile 390x844.
export const QA_VIEWPORTS = {
  qaDesktop: { name: 'QA Desktop 1280x800', styles: { width: '1280px', height: '800px' }, type: 'desktop' },
  qaMobile: { name: 'QA Mobile 390x844', styles: { width: '390px', height: '844px' }, type: 'mobile' },
};

// No top disclaimer banner (owner audit): single footer notice on pages.
const preview = {
  globalTypes: {
    persona: {
      description: 'Persona: guest vs signed-in buyer',
      defaultValue: 'PER-BUYER',
      toolbar: {
        title: 'Persona', icon: 'user', dynamicTitle: true,
        items: [
          { value: 'PER-GUEST', title: 'PER-GUEST (guest)' },
          { value: 'PER-BUYER', title: 'PER-BUYER (buyer)' },
        ],
      },
    },
  },
  decorators: [
    (Story, context) => React.createElement(
      'div', { 'data-persona': context.globals.persona || 'PER-BUYER' },
      React.createElement(IconSprite),
      React.createElement(Story),
    ),
  ],
  parameters: {
    layout: 'fullscreen',
    controls: { expanded: false },
    viewport: { viewports: QA_VIEWPORTS, defaultViewport: 'qaDesktop' },
    a11y: { test: 'error' },
  },
};

export default preview;
