import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The production build is served from the GitHub Pages project subpath,
// while dev and Playwright E2E use the root path. `vite preview` serves that build.
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/epub-forge/' : '/',
  plugins: [react()],
  worker: { format: 'es' },
}));
