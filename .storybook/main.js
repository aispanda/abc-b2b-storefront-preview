/** @type { import('@storybook/react-vite').StorybookConfig } */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
const root = path.dirname(fileURLToPath(import.meta.url));
const config = {
  viteFinal: async (cfg) => {
    cfg.plugins = [...(cfg.plugins || []), tailwindcss()];
    cfg.esbuild = { ...(cfg.esbuild || {}), jsx: 'automatic' };
    cfg.resolve = cfg.resolve || {};
    cfg.resolve.alias = { ...(cfg.resolve.alias || {}), '@': path.resolve(root, '../src') };
    cfg.define = { ...(cfg.define || {}), 'process.env.NODE_ENV': JSON.stringify('production') };
    return cfg;
  },
  stories: ['../src/**/*.stories.@(js|jsx)'],
  addons: ['@storybook/addon-essentials', '@storybook/addon-a11y'],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  docs: {
    autodocs: false,
  },
  core: {
    disableTelemetry: true,
  },
};

export default config;
