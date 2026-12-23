import { defineConfig } from 'vite';

// Relative asset paths, so the build works from any folder or static host.
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 900, rollupOptions: { input: ['index.html', 'map.html'] } },
});
