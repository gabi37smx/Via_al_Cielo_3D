import { defineConfig } from 'vite';
// La versión del juego (la de package.json): se ve en los créditos y en el menú.
import paquete from './package.json' with { type: 'json' };

const { version } = paquete;

export default defineConfig({
  // Rutas relativas: el juego se publica en una subcarpeta del servidor del centro.
  // Sin esto, la página sale en blanco porque busca los archivos en la raíz.
  base: './',
  define: { __VERSION__: JSON.stringify(version) },
  build: {
    // Three.js solo ya ocupa ~550 kB; el aviso por defecto (500 kB) no aporta nada.
    chunkSizeWarningLimit: 1000,
  },
});
