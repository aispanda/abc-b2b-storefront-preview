import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: './',
  resolve: { alias: { '@': path.resolve(root, 'src') } },
  define: { 'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV || 'production') },
  build: {
    outDir: 'storybook-static',
    emptyOutDir: false,
    rollupOptions: {
      input: path.resolve(root, 'src/admin.jsx'),
      output: {
        entryFileNames: 'assets/admin.js',
        chunkFileNames: 'assets/admin-[name].js',
        assetFileNames: (assetInfo) => (String(assetInfo.name || '').endsWith('.css')
          ? 'assets/admin.css' : 'assets/admin-[name][extname]'),
      },
    },
  },
});
