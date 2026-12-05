# Vía al Cielo 3D

Juego de escalada vertical en 3D con **carrera multijugador por etapas**, hecho sesión a sesión con un agente de IA. **Versión 1.0.0.**

Es la versión 3D de [Vía al Cielo](https://gabi37smx.github.io/mi-web/juego.html) (2D, canvas), para el Proyecto 3 «Juego 3D multijugador» del Curso de Programación con IA.

- **Cómo se juega** (reglas para jugadores y escenas para el vídeo): [docs/como-se-juega.md](docs/como-se-juega.md)
- **Diseño y decisiones:** [docs/diseno.md](docs/diseno.md)
- **Instrucciones para la IA:** [AGENTS.md](AGENTS.md)
- **Diario de sesiones** (qué se hizo, qué se le pidió a la IA y qué falló): [docs/sesiones/](docs/sesiones/)
- **Créditos y licencias:** [docs/creditos.md](docs/creditos.md)
- **Autor:** Gabriel Vidal Badia · 1º DAM

## Qué tiene la versión 1.0

- **8 pantallas, 1760 m de subida**: la cueva, la grieta y la montaña; Valencia (el Palau de les Arts), Madrid (la Puerta de Europa), París (la Torre Eiffel), Londres (The Shard) y Nueva York (el Empire State). Entre ellas, una avioneta, un tren y los **Portales**, que se abren con los 3 fragmentos de cada ciudad.
- **Animales en cada pantalla** (murciélagos, águilas, rat penats, osos, gallos, cuervos y ratas), viento, hielo y caídas que quitan vida.
- **Carrera de 2 a 8 jugadores en red**, por etapas y con puntos, con rivales del ordenador para rellenar, estrellas de cima, modo espectador, reacciones y la posibilidad de entrar con la carrera empezada.
- **Ranking mundial** del juego 3D y ranking del dispositivo.
- **En el móvil**: joystick, botón de saltar y cámara con el dedo.
- **En tres idiomas**: castellano, valencià e inglés.
- **Ajustes**: volúmenes, sensibilidad de la cámara, invertirla y los fps.
- **Sonido** fabricado con Web Audio y la música de Gabi.

**Tecnología:** Vite + TypeScript + Three.js, y Supabase Realtime para la carrera. Las físicas (el suelo y los choques) son lógica propia, sin Rapier (decisión 019; el profesor confirmó que no es obligatorio, decisión 103). Hay 368 pruebas de la lógica con Vitest y pruebas en el navegador con Playwright.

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
| Saltar / doble salto | Espacio (otra vez en el aire) | A | ⤒ (abajo a la derecha) |
| Girar la cámara | ratón (clic para capturarlo, Esc lo suelta) o Q/E | stick derecho | arrastrar el dedo |
| Pausa | P | — | ⏸ |
| Pantalla completa / sonido | F / M | — | 🔊 · ⛶ (arriba) |
| En red: mirar a los demás / reacciones | C / 1, 2, 3, 4 | — | 👁 y sus botones |
| Panel de datos | F3 | — | — |

### Carrera (2-8 jugadores)

En el menú, uno pulsa **Crear sala** y dicta el código de 4 letras; los demás lo escriben y pulsan **Unirse**. El anfitrión elige el tipo de carrera (**Rápida**, de un bloque de 3 pantallas, o **Maratón**, todas) y la empieza. Cada pantalla es una etapa y gana quien sume más puntos: las reglas, en [docs/como-se-juega.md](docs/como-se-juega.md).

Necesita un proyecto de [Supabase](https://supabase.com) (gratis). Crea en la raíz un archivo `.env` con:

```
VITE_SUPABASE_URL=https://xxxxxxxx.supabase.co
VITE_SUPABASE_CLAVE=sb_publishable_xxxxxxxx
```

(la *Publishable key*, nunca la secreta). Sin `.env` se puede jugar solo.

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
| `npm run lobo` | El lobo probador: sube y pasea por las 10 pantallas y escribe en `informes/lobo.md` lo que falla |
| `npm run prueba-red` | La carrera de 8 etapas con dos navegadores automáticos (~12 min) |
| `npm run prueba-tarde` | Entrar con la carrera ya empezada |
| `npm run prueba-movil` | El juego en un iPhone simulado (Chromium y WebKit) |
| `npm run sonidos` | Medir que ningún sonido salga mudo, saturado o cortado |

Con `?semilla=1234` en la dirección se ve siempre la misma torre. Los atajos para ir a una pantalla o a una altura (`?nuevayork=1`, `?altura=…`…) solo funcionan con `npm run dev`. En el juego publicado se ignoran, para que nadie haga trampa en el ranking.
