# Créditos

Todo modelo, textura, sonido o fuente que no se haya hecho para este juego se apunta aquí con su origen y su licencia.

| Recurso | Dónde se usa | Origen | Licencia |
|---|---|---|---|
| Escalador: `character-worker` (modelo, textura `colormap.png` y animaciones) | `public/modelos/escalador.glb` y `public/modelos/Textures/colormap.png` | [Mini Characters 2.0](https://kenney.nl/assets/mini-characters-1), de Kenney ([www.kenney.nl](https://www.kenney.nl)) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) (copia en `public/modelos/LICENCIA-kenney.txt`) |
| Escaladora: `character-female-f` (modelo y animaciones; usa la misma `colormap.png`). El archivo no se modifica: el juego le pone la ropa rosa al cargarlo (`src/jugador/paleta.ts`) | `public/modelos/escaladora.glb` | Mini Characters 2.0, de Kenney | CC0 1.0 |
| **Música** (decisión 058): `cuevas.mp3` (cueva y grieta), `montana.mp3` (montaña; el original se llamaba `mountain_ascent.mp3`), `valencia-madrid.mp3` (Valencia y Madrid), `paris-londres.mp3` (París y Londres), `nuevayork-roma.mp3` (Nueva York y Roma; decisión 073), `elcairo-tokio.mp3` (El Cairo y Tokio; decisión 128) `china-india.mp3` (China y la India; decisiones 151 y 152), `mexico-canada.mp3` (México y, más adelante, Canadá; decisión 153), `rio-sidney.mp3` (Río y Sídney; el original se llama `Rio_Janeiro-Sidney.mp3`; decisiones 130 y 140) y `marrakech-machupicchu.mp3` (Marrakech y, más adelante, Machu Picchu; el original se llama `Marruecos_Peru.mp3`; decisión 144) y `rusia-grecia.mp3` (Rusia y, más adelante, Grecia; el original se llama `Rusia-Grecia.mp3`; decisión 146) | `public/musica/` | **Generada por Gabi con Gemini** (Google). Cada archivo lleva su manifiesto C2PA: «Created by Google Generative AI» y la marca de agua SynthID. Los originales (y sus versiones en MP4 para el vídeo de presentación) están fuera del repositorio, en `Datos\DAM\AUX _PROGRAMACION\PROJECTE VIA AL CEL 3D\MUSICA` | Música generada con IA por el autor del juego, con las condiciones de uso de Gemini (Google). Uso en este proyecto de clase; para publicarla fuera, revisar esas condiciones |

Hecho para el juego (sin licencias de terceros): texturas de roca (canvas), fragmentos de código, murciélagos, cueva y torre, la **montaña** (pasillo, colina, ladera, pinos, nubes, montañas del fondo y cielo; `src/mundo/montana.ts`), los **adornos de las cuevas** (fósiles, esqueletos, cofres; `src/mundo/adornos.ts`) y **todos los sonidos** (se fabrican con Web Audio en `src/sonido/sintetizador.ts`; los únicos archivos de audio son la música de arriba). La **música compuesta** de reserva (`src/sonido/musica.ts` e `instrumentos.ts`, decisión 057) también está hecha para el juego.

## Librerías

- [Three.js](https://threejs.org/) · MIT
- [Vite](https://vite.dev/) · MIT
- [TypeScript](https://www.typescriptlang.org/) · Apache 2.0
- [Supabase JS](https://github.com/supabase/supabase-js) (`@supabase/supabase-js`, las salas de la carrera) · MIT

El **programa de Windows** (decisión 120) lleva dentro [Electron](https://www.electronjs.org/) · MIT (con Chromium: sus licencias van en `LICENSES.chromium.html`, junto al programa) y se empaqueta con [electron-builder](https://www.electron.build/) · MIT. El icono (`public/iconos/icono.svg`) está hecho para el juego.

Herramientas que no van en el juego publicado: [Vitest](https://vitest.dev/) (las pruebas) · MIT, y [Playwright](https://playwright.dev/) (las pruebas en el navegador y las capturas) · Apache 2.0.
