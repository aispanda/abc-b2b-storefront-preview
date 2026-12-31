import '../src/styles/tokens.generated.css';
import '../src/styles/spec-tokens.css';
import '../src/styles/preview.css';
import '../src/styles/components.css';
import '../src/styles/pages.css';
import React from 'react';
import previewNotice from '../src/generated/preview-notice.json';

/** @type { import('@storybook/react').Preview } */
const preview = {
  decorators: [
    (Story) => React.createElement(
      React.Fragment,
      null,
      React.createElement(
        'header',
        {
          className: 'preview-disclaimer',
          'data-ui': previewNotice.key,
          'data-testid': 'preview-disclaimer',
        },
        React.createElement('p', null, previewNotice.text),
      ),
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
