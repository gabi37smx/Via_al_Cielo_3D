/*
 * Los PANELES del menú y de la pausa (decisión 070; Gabi: «lo mismo que en el
 * juego 2D: el menú, cómo se juega, el score o ranking»): CÓMO SE JUEGA, el
 * RANKING (el mundial del 3D y el de este dispositivo) y los CRÉDITOS. Cada
 * uno es una caja con su título y el botón «← Volver»; quien lo abre decide
 * dónde va y qué pasa al volver.
 */
import { ESCENARIOS } from '../reglas/torre.ts';
import { rankingLocal, rankingMundial, type FilaRanking } from '../red/ranking.ts';

function crear<K extends keyof HTMLElementTagNameMap>(tipo: K, clase = '', texto = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tipo);
  if (clase) e.className = clase;
  if (texto) e.textContent = texto;
  return e;
}

/** Una caja de panel con su título, el contenido y «← Volver». */
function panel(titulo: string, contenido: HTMLElement[], alVolver: () => void): HTMLElement {
  const caja = crear('div', 'panel-caja');
  caja.setAttribute('role', 'dialog');
  caja.setAttribute('aria-label', titulo);
  const volver = crear('button', 'panel-volver', '← Volver');
  volver.type = 'button';
  volver.addEventListener('click', alVolver);
  const cuerpo = crear('div', 'panel-cuerpo');
  cuerpo.append(...contenido);
  caja.append(crear('h1', '', titulo), cuerpo, volver);
  setTimeout(() => volver.focus(), 0);
  // Esc también vuelve.
  caja.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      alVolver();
    }
  });
  return caja;
}

/** Una tabla de dos columnas (qué → cómo). */
function lista(filas: [string, string][]): HTMLElement {
  const dl = crear('dl', 'panel-lista');
  for (const [a, b] of filas) dl.append(crear('dt', '', a), crear('dd', '', b));
  return dl;
}

function seccion(titulo: string, ...cosas: (HTMLElement | string)[]): HTMLElement {
  const s = crear('section');
  s.append(crear('h2', '', titulo));
  for (const c of cosas) s.append(typeof c === 'string' ? crear('p', '', c) : c);
  return s;
}

/** Lo que hay en cada pantalla, en una línea (su animal y su salida). */
const PANTALLAS: Record<(typeof ESCENARIOS)[number], string> = {
  'La cueva': 'una cueva oscura con tu linterna; murciélagos',
  'La grieta': 'una cueva clara con luz de arriba; murciélagos; sal por el pasillo',
  'Aire libre': 'la montaña nevada: hielo que resbala (con crampones no), águilas y viento; arriba, la avioneta',
  Valencia: 'el Palau de les Arts; rat penats; arriba, el paracaídas; luego el tren',
  Madrid: 'la Puerta de Europa; osos en la plaza; arriba, el Portal (sus llaves: los 3 fragmentos)',
  París: 'la Torre Eiffel al atardecer; gallos voladores; arriba, el Portal a Londres',
  Londres: 'The Shard bajo la lluvia; cuervos en picado; arriba, el Portal a Nueva York',
};

/** CÓMO SE JUEGA: el objetivo, los controles (los del móvil primero si se juega con los dedos), las pantallas y la carrera. */
export function panelAyuda(tactil: boolean, alVolver: () => void): HTMLElement {
  const teclado = lista([
    ['W A S D / flechas', 'moverte (hacia donde mira la cámara)'],
    ['Espacio', 'saltar; otra vez en el aire: doble salto'],
    ['3 toques de W, A o D', 'correr solo (solo por el suelo); cualquier tecla para'],
    ['Ratón / Q y E', 'girar la cámara (clic para capturar el ratón; Esc lo suelta)'],
    ['P', 'pausa'],
    ['F · M', 'pantalla completa · sonido'],
    ['C · 1 2 3 4', 'en la carrera: mirar a los demás · reacciones 👏 😂 😱 🔥'],
  ]);
  const movil = lista([
    ['Joystick (abajo a la izquierda)', 'moverte'],
    ['⤒ (abajo a la derecha)', 'saltar; otra vez en el aire: doble salto'],
    ['🔊 · ⛶ (arriba)', 'sonido · pantalla completa (si el móvil la tiene)'],
    ['Arrastrar el dedo', 'girar la cámara (con otro dedo puedes andar a la vez)'],
    ['⏸ · 👁 · 👏 😂 😱 🔥', 'pausa · en la carrera: mirar a los demás y reacciones'],
  ]);
  const mando = lista([
    ['Stick izquierdo · A', 'moverte · saltar'],
    ['Stick derecho', 'girar la cámara'],
  ]);
  return panel(
    'Cómo se juega',
    [
      seccion(
        'El objetivo',
        'Sube lo más alto que puedas, de la cueva a las ciudades del mundo: cada pantalla son 220 m. Salta de saliente en saliente; si te quedas corto, te agarras al borde y trepas.',
        'Empiezas con el 100 % de vida. Los animales te quitan vida y una caída de más de 90 m, el 30 %. En cada pantalla hay 3 fragmentos de código: con los 3, +25 % de vida (y en Madrid, París y Londres, son la llave del Portal).',
      ),
      seccion('Controles', ...(tactil ? [movil, crear('h3', '', 'Con teclado'), teclado] : [teclado, crear('h3', '', 'En el móvil o la tablet'), movil]), crear('h3', '', 'Con mando'), mando),
      seccion('Las pantallas', lista(ESCENARIOS.map((e, i) => [`${i + 1} · ${e}`, PANTALLAS[e]]))),
      seccion(
        'La carrera (2-4 jugadores)',
        'Crea una sala, dicta el código y los demás se unen (los huecos, con rivales del ordenador). Cada pantalla es una etapa: 6 puntos al primero, 4 al segundo, 3, 2; 1 si pasas de la mitad. Cada estrella de cima, +1; quien más puntos haga en un bloque de 3 pantallas, +2. Si entras con la carrera empezada, miras y juegas desde la siguiente etapa.',
      ),
      seccion('El ranking', 'Jugando solo, al acabar la partida puedes guardar tu altura con tus iniciales (de 3 a 6 letras): en el ranking mundial del juego 3D y en el de este dispositivo.'),
    ],
    alVolver,
  );
}

/** Una tabla de ranking (puesto, iniciales, metros, pantalla); `destacar`: el puesto a resaltar. */
function tablaRanking(filas: readonly FilaRanking[], destacar?: number): HTMLElement {
  if (filas.length === 0) return crear('p', 'panel-vacio', 'Aún no hay nadie. ¡Sé el primero!');
  const t = crear('table', 'panel-ranking');
  const cab = crear('tr');
  for (const c of ['#', 'Quién', 'Altura', 'Pantalla']) cab.append(crear('th', '', c));
  t.append(cab);
  filas.forEach((f, i) => {
    const tr = crear('tr', i + 1 === destacar ? 'panel-tuyo' : '');
    const pantalla = ESCENARIOS[Math.min(f.s, ESCENARIOS.length) - 1] ?? `${f.s}`;
    for (const c of [`${i + 1}`, f.n, `${f.p} m`, pantalla]) tr.append(crear('td', '', c));
    t.append(tr);
  });
  return t;
}

/** EL RANKING: el mundial del 3D (se pide al abrirlo: el servidor puede tardar en despertar) y el de este dispositivo. */
export function panelRanking(alVolver: () => void): HTMLElement {
  const mundial = crear('div', 'panel-mundial');
  mundial.append(crear('p', 'panel-cargando', 'Cargando… (si el servidor estaba dormido, puede tardar casi un minuto)'));
  rankingMundial()
    .then((filas) => mundial.replaceChildren(tablaRanking(filas)))
    .catch(() => mundial.replaceChildren(crear('p', 'panel-vacio', 'No se ha podido cargar (¿sin internet?). Prueba más tarde.')));
  return panel(
    'Ranking',
    [seccion('Mundial · Vía al Cielo 3D', mundial), seccion('En este dispositivo', tablaRanking(rankingLocal()))],
    alVolver,
  );
}

/** LOS CRÉDITOS (los de docs/creditos.md). */
export function panelCreditos(alVolver: () => void): HTMLElement {
  return panel(
    'Créditos',
    [
      seccion('Vía al Cielo 3D', 'Un juego de Gabi (proyecto de clase de DAM), programado con la ayuda de Claude Code. Inspirado en su juego Vía al Cielo en 2D.'),
      seccion(
        'De fuera',
        lista([
          ['El escalador y la escaladora', 'Mini Characters 2.0, de Kenney (kenney.nl) · CC0'],
          ['La música', 'generada por Gabi con Gemini (Google)'],
          ['Three.js · Vite · TypeScript', 'MIT · MIT · Apache 2.0'],
          ['La carrera en red', 'Supabase Realtime'],
        ]),
      ),
      seccion('Hecho para el juego', 'Todo lo demás: las cuevas, la montaña, las ciudades y sus monumentos, los animales, las texturas y todos los sonidos (fabricados con Web Audio).'),
    ],
    alVolver,
  );
}
