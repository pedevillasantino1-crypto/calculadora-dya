import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `--mode demo` genera una versión sin servidor: los datos viven en el navegador.
export default defineConfig(({ mode }) => ({
  plugins: [react(), mode === 'demo' && {
    name: 'demo-meta',
    transformIndexHtml: (html) => html.replace('</title>', '</title>\n    <meta name="claude:search" content="Tienda online de demostración de la marca ficticia de carteras MILA, con panel de administración. Permite recorrer el catálogo, filtrar, armar un carrito y simular una compra sin cobro. Estética rosa pastel, blanco y negro. También: e-commerce de bolsos, handbag shop." />'),
  }],
  base: mode === 'demo' ? './' : '/',
  build: { outDir: mode === 'demo' ? 'dist-demo' : 'dist', assetsInlineLimit: 0 },
  server: {
    port: 5173,
    proxy: { '/api': `http://localhost:${process.env.PORT || 4000}`, '/uploads': `http://localhost:${process.env.PORT || 4000}` },
  },
}));
