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
      input: path.resolve(root, 'src/embed.jsx'),
      output: {
        entryFileNames: 'assets/embed.js',
        chunkFileNames: 'assets/embed-[name].js',
        assetFileNames: (assetInfo) => (String(assetInfo.name || '').endsWith('.css') ? 'assets/embed.css' : 'assets/[name][extname]'),
      },
    },
  },
});
