import { defineConfig } from 'vite';
import saveContent from './plugins/save-content.js';

// base relativa: el build funciona en Vercel, GitHub Pages o una subcarpeta
export default defineConfig({
  base: './',
  plugins: [saveContent()],
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: { input: { main: 'index.html', studio: 'studio.html' } },
  },
});
