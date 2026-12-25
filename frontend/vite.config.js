import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  envDir: '..',
  server: {
    port: 5173,
    strictPort: true,
    fs: {
      // Allow importing shared synthetic dataset from ../sample_data
      allow: ['..'],
    },
  },
});
