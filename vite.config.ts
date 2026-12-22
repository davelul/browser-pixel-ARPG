import { defineConfig } from 'vite';

// Relative base so the build works from any sub-path, including GitHub Pages.
export default defineConfig({
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 100_000, chunkSizeWarningLimit: 1200 },
});
