import '../src/styles/tokens.generated.css';
import '../src/styles/preview.css';

/** @type { import('@storybook/react').Preview } */
const preview = {
  parameters: {
    layout: 'fullscreen',
    controls: { expanded: false },
    a11y: {
      test: 'error',
    },
  },
};

export default preview;
