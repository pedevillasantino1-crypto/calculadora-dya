import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `--mode demo` genera una versión sin servidor: los datos viven en el navegador.
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: mode === 'demo' ? './' : '/',
  build: { outDir: mode === 'demo' ? 'dist-demo' : 'dist', assetsInlineLimit: 0 },
  server: {
    port: 5173,
    proxy: { '/api': `http://localhost:${process.env.PORT || 4000}`, '/uploads': `http://localhost:${process.env.PORT || 4000}` },
  },
}));
