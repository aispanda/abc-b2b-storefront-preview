import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'storybook-static',
    emptyOutDir: false,
    rollupOptions: {
      input: path.resolve(root, 'src/mock-site.jsx'),
      output: {
        entryFileNames: 'assets/mock-site.js',
        chunkFileNames: 'assets/mock-site-[name].js',
        assetFileNames: (assetInfo) => (String(assetInfo.name || '').endsWith('.css') ? 'assets/mock-site.css' : 'assets/mock-site-[name][extname]'),
      },
    },
  },
});
