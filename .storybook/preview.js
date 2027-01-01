import '../src/styles/tokens.generated.css';
import '../src/styles/spec-tokens.css';
import '../src/styles/preview.css';
import '../src/styles/components.css';
import '../src/styles/pages.css';
import React from 'react';
import { IconSprite } from '../src/components/Icon.jsx';

// No top disclaimer banner (owner audit): single footer notice on pages.
const preview = {
  decorators: [
    (Story) => React.createElement(
      React.Fragment,
      null,
      React.createElement(IconSprite),
      React.createElement(Story),
    ),
  ],
  parameters: {
    layout: 'fullscreen',
    controls: { expanded: false },
    a11y: {
      test: 'error',
    },
  },
};

export default preview;
