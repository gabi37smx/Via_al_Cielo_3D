# Vía al Cielo 3D

Juego de escalada vertical en 3D con **carrera multijugador por etapas**, hecho sesión a sesión con un agente de IA. **Versión 1.12.0.**

Es la versión 3D de [Vía al Cielo](https://gabi37smx.github.io/mi-web/juego.html) (2D, canvas), para el Proyecto 3 «Juego 3D multijugador» del Curso de Programación con IA.

- **Cómo se juega** (reglas para jugadores y escenas para el vídeo): [docs/como-se-juega.md](docs/como-se-juega.md)
- **Diseño y decisiones:** [docs/diseno.md](docs/diseno.md)
- **Instrucciones para la IA:** [AGENTS.md](AGENTS.md)
- **Diario de sesiones** (qué se hizo, qué se le pidió a la IA y qué falló): [docs/sesiones/](docs/sesiones/)
- **Créditos y licencias:** [CREDITOS.md](CREDITOS.md)
- **Autor:** Gabriel Vidal Badia · 1º DAM

## Qué tiene la versión 1.12

- **20 pantallas, 3210 m de subida**: la cueva, la grieta y la montaña; Valencia (el Palau de les Arts), Madrid (la Puerta de Europa), París (la Torre Eiffel), Londres (The Shard), Nueva York (el Empire State), Roma (el Coliseo, también por dentro), El Cairo (la Gran Pirámide), Tokio (la pagoda de Asakusa), Río (el Corcovado y el Cristo), Sídney (la Ópera), Marrakech (la Koutoubia), Machu Picchu (el Huayna Picchu), Rusia (San Basilio), Grecia (la Acrópolis), China (la Gran Muralla), la India (el Hawa Mahal, el Palacio de los Vientos) y México (la pirámide de Kukulcán, en Chichén Itzá). Entre ellas, una avioneta, un tren y los **Portales**, que se abren con los 3 fragmentos de cada ciudad.
- **Animales en cada pantalla** (murciélagos, águilas, rat penats, osos, gallos, cuervos, ratas, gatos, camellos, grullas, tucanes, canguros, monos, llamas, zorros, búhos, pandas, pavos reales y jaguares): los del suelo te ven y van a por ti, y los que vuelan pasan entre los salientes. Viento, hielo y caídas que quitan vida.
- **Más difícil desde El Cairo**: bloques agrietados que se caen al pisarlos y un animal gigante por pantalla que va a por ti hasta el siguiente descanso.
- **Gente en todas las ciudades**: de compras, en familia, haciendo fotos o con el mapa. No estorban: se apartan de ti.
- **Nada se atraviesa**: ni los salientes (de lado ni con la cabeza, tampoco los bloques gruesos), ni las paredes, los bordillos, los coches o las barandillas.
- **🧭 La Expedición · El Sello del Cielo**: la misma subida con historia. Busca las 20 piezas del Sello, escondidas una en cada pantalla, con la ayuda de **tu lobo**, que crece contigo: te lleva a la pieza, espanta a los animales y te rescata de las caídas (más, si le das de comer). En cada ciudad, un vendedor de comida típica. El progreso se guarda.
- **La Expedición en grupo** (de 2 a 8, en red): las piezas son de todos, un lobo para el grupo y a la ciudad siguiente se pasa cuando estáis todos.
- **Monedas y la tienda «La Cordada»**: una sala donde se entra para comprar ropa, gorros, camisetas con dibujo, gafas o una capa para el escalador, y cosas para el lobo. En Navidad, decorada y con su colección. Y **cofres** con 15-25 monedas, apartados del camino.
- **La cuerda y los piolets** (en La Expedición): la cuerda te engancha si te caes y los piolets trepan por la pared. Lo más caro de la tienda.
- **Carrera de 2 a 8 jugadores en red**, por etapas y con puntos, con **enlaces directos entre navegadores** (WebRTC) y rivales del ordenador para rellenar, estrellas de cima, modo espectador, reacciones, la posibilidad de entrar con la carrera empezada y de **volver si se corta la conexión**.
- **Se instala**: como app del navegador (📲 Instalar, abre también sin red) o como programa de Windows (un .exe que no hace falta instalar). Ver «Instalarlo», más abajo.
- **Ranking mundial** del juego 3D y ranking del dispositivo.
- **En el móvil**: joystick, botón de saltar y cámara con el dedo.
- **Tráiler** de 45 segundos en el menú.
- **En tres idiomas**: castellano, valencià e inglés.
- **Ajustes**: volúmenes, sensibilidad de la cámara, invertirla, que tiemble con los golpes, la caída lenta jugando solo, la **calidad gráfica** (Auto, Baja, Media y Alta, para ordenadores viejos), el lobo y los fps.
- **Sonido** fabricado con Web Audio y la música de Gabi.

Lo que trajo cada versión: [docs/sesiones/](docs/sesiones/) (la 1.0, en la sesión 8; la 1.1, en la sesión 9; la 1.2, en la sesión 10; la 1.2.1, la 1.2.2, la 1.3 y la 1.4, a mitad de la sesión 11; la 1.5, la 1.6, la 1.7, la 1.8, la 1.9, la 1.10, la 1.11 y la 1.12, en la sesión 12).

**Tecnología:** Vite + TypeScript + Three.js, y Supabase Realtime para la carrera. Las físicas (el suelo y los choques) son lógica propia, sin Rapier (decisión 019; el profesor confirmó que no es obligatorio, decisión 103). Hay 1078 pruebas de la lógica con Vitest y pruebas en el navegador con Playwright.

## Probarlo en local

Hace falta Node 24.

```
npm install
npm run dev
```

Y abrir la dirección que sale (normalmente http://localhost:5173).

| Control | Teclado y ratón | Mando | Móvil o tablet |
|---|---|---|---|
| Moverse | WASD o flechas | stick izquierdo | joystick (abajo a la izquierda) |
| Correr solo (por el suelo) | mantener pulsada W, A, S o D | — | — |
| La Expedición: que el lobo te lleve a la pieza / comprar al vendedor / darle un hueso al lobo | L / B / H | — | tocar su tarjeta |
| Saltar / doble salto | Espacio (otra vez en el aire) | A | ⤒ (abajo a la derecha) |
| Girar la cámara | ratón (clic para capturarlo, Esc lo suelta) o Q/E | stick derecho | arrastrar el dedo |
| Pausa | P | — | ⏸ |
| Pantalla completa / sonido | F / M | — | 🔊 · ⛶ (arriba) |
| En red: mirar a los demás / reacciones | C / 1, 2, 3, 4 | — | 👁 y sus botones |
| Panel de datos / ver los choques | F3 / F4 | — | — |

### Carrera (2-8 jugadores)

En el menú, uno pulsa **🏁 Crear carrera** (o **🧭 Crear Expedición**, para subir juntos con la historia) y dicta el código de 4 letras; los demás lo escriben y pulsan **Unirse**. El anfitrión elige el tipo de carrera (**Rápida**, de un bloque de 3 pantallas, o **Maratón**, todas) y la empieza. Cada pantalla es una etapa y gana quien sume más puntos: las reglas, en [docs/como-se-juega.md](docs/como-se-juega.md).

Necesita un proyecto de [Supabase](https://supabase.com) (gratis). Crea en la raíz un archivo `.env` con:

```
VITE_SUPABASE_URL=https://xxxxxxxx.supabase.co
VITE_SUPABASE_CLAVE=sb_publishable_xxxxxxxx
```

(la *Publishable key*, nunca la secreta). Sin `.env` se puede jugar solo.

### Instalarlo (decisión 120)

- **En el navegador (Chrome o Edge):** en el menú, **📲 Instalar**. Queda en el escritorio y en el menú Inicio, se abre en su ventana y **abre también sin red** (para jugar solo). En el móvil: «Añadir a pantalla de inicio».
- **Programa de Windows (.exe):** se baja de la [última release](https://github.com/gabi37smx/Via_al_Cielo_3D/releases/latest), o se fabrica con `npm run exe`, que deja `instalables/Via-al-Cielo-3D-<versión>.exe`. No se instala: doble clic y se juega, en cualquier ordenador (también fuera del instituto). Como no está firmado, la primera vez Windows avisa: «Más información» → «Ejecutar de todas formas». La carrera va por internet, igual que en la web. Para fabricarlo, la primera vez hay que bajar Electron con `npx install-electron`. Para probarlo sin empaquetar: `npm run escritorio`.

### Jugar en clase con los compañeros

```
npm run build
npm run preview -- --host
```

Los demás abren `http://<la IP del ordenador>:4173` (la del cable de clase; las otras que salen son de máquinas virtuales).

## Órdenes

| Orden | Para qué |
|---|---|
| `npm test` | Pasar las pruebas de la lógica |
| `npm run build` | Comprobar tipos y generar `dist/` para publicar |
| `npm run captura` | Guardar una captura del juego en `capturas/captura.png` (la primera vez: `npx playwright install chromium`) |
| `npm run simular` | Simular subidas con el escalador del ordenador (para el equilibrio) |
| `npm run lobo` | El lobo probador: sube y pasea por las 20 pantallas y escribe en `informes/lobo.md` lo que falla |
| `npm run medir` | Lo que cuesta dibujar cada pantalla (llamadas de dibujo, triángulos, ms) |
| `npm run prueba-red` | La carrera de 10 etapas con dos navegadores automáticos (~12 min) |
| `npm run prueba-ocho` | Ocho navegadores en una sala, con sus 28 enlaces directos (~2 min) |
| `npm run prueba-tarde` | Entrar con la carrera ya empezada |
| `npm run prueba-corte` | Se corta la conexión a mitad de la carrera y se vuelve (~6 min) |
| `npm run prueba-movil` | El juego en un iPhone simulado (Chromium y WebKit) |
| `npm run sonidos` | Medir que ningún sonido salga mudo, saturado o cortado |
| `npm run exe` | El programa de Windows: `instalables/Via-al-Cielo-3D-<versión>.exe` |
| `npm run escritorio` | Abrir el juego en la ventana del programa, sin empaquetar |
| `npm run prueba-instalable` | La app del navegador (instalable y sin red) y el programa de Windows (`-- --exe`: el .exe empaquetado), también en una sala con un navegador |
| `npm run iconos` | Sacar los PNG de los iconos de `public/iconos/icono.svg` |

Con `?semilla=1234` en la dirección se ve siempre la misma torre. Los atajos para ir a una pantalla o a una altura (`?nuevayork=1`, `?altura=…`…) solo funcionan con `npm run dev`. En el juego publicado se ignoran, para que nadie haga trampa en el ranking.
