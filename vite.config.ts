/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import { readdirSync } from 'node:fs';
import { codigoTrabajador } from './src/nucleo/trabajador.ts';
// La versión del juego (la de package.json): se ve en los créditos y en el menú.
import paquete from './package.json' with { type: 'json' };

const { version } = paquete;

/**
 * Al compilar, escribe `dist/sw.js`: el trabajador de la app instalable (decisión 120), con la
 * lista de lo que se guarda al instalar (lo compilado y lo de `public/`, sin la música).
 */
function trabajadorDeServicio(): Plugin {
  return {
    name: 'trabajador-de-servicio',
    apply: 'build',
    generateBundle(_, paquete) {
      const publicos = readdirSync('public', { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile())
        .map((f) => `${f.parentPath}/${f.name}`.replace(/\\/g, '/').replace(/^public\//, ''));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: codigoTrabajador(version, [...Object.keys(paquete), ...publicos]) });
    },
  };
}

export default defineConfig({
  // Rutas relativas: el juego se publica en una subcarpeta del servidor del centro.
  // Sin esto, la página sale en blanco porque busca los archivos en la raíz.
  // (Y el .exe de Windows, decisión 120, los sirve desde dentro del programa.)
  base: './',
  define: { __VERSION__: JSON.stringify(version) },
  plugins: [trabajadorDeServicio()],
  build: {
    // Three.js solo ya ocupa ~550 kB; el aviso por defecto (500 kB) no aporta nada.
    chunkSizeWarningLimit: 1000,
  },
  test: {
    // Hay pruebas que simulan subidas y carreras enteras (los rivales, el lobo): con todas a la vez,
    // alguna pasa de los 5 s de siempre sin estar mal.
    testTimeout: 30_000,
  },
});
