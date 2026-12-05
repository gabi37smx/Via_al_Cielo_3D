/*
 * Los PANELES del menú y de la pausa (decisión 070; Gabi: «lo mismo que en el
 * juego 2D: el menú, cómo se juega, el score o ranking»): CÓMO SE JUEGA, el
 * RANKING (el mundial del 3D y el de este dispositivo) y los CRÉDITOS. Cada
 * uno es una caja con su título y el botón «← Volver»; quien lo abre decide
 * dónde va y qué pasa al volver.
 */
import { ESCENARIOS } from '../reglas/torre.ts';
import { rankingLocal, rankingMundial, type FilaRanking } from '../red/ranking.ts';
import { descripcionPantalla, nombreEscenario, t } from '../idiomas/idioma.ts';
import { LIMITES, ajustes, cambiarAjustes, restablecerAjustes, type Ajustes } from '../nucleo/ajustes.ts';
import { CALIDADES, type Calidad } from '../nucleo/calidad.ts';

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
  const volver = crear('button', 'panel-volver', t('volver'));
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


/** CÓMO SE JUEGA: el objetivo, los controles (los del móvil primero si se juega con los dedos), las pantallas y la carrera. */
export function panelAyuda(tactil: boolean, alVolver: () => void): HTMLElement {
  const teclado = lista([
    [t('teclaMover'), t('hacerMover')],
    [t('teclaSaltar'), t('hacerSaltar')],
    [t('teclaCorrer'), t('hacerCorrer')],
    [t('teclaCamara'), t('hacerCamara')],
    ['P', t('hacerPausa')],
    ['F · M', t('hacerPantallaSonido')],
    ['C · 1 2 3 4', t('hacerCarrera')],
  ]);
  const movil = lista([
    [t('dedoJoystick'), t('hacerMoverte')],
    [t('dedoSaltar'), t('hacerSaltar')],
    [t('dedoArriba'), t('hacerSonidoPantalla')],
    [t('dedoArrastrar'), t('hacerArrastrar')],
    ['⏸ · 👁 · 👏 😂 😱 🔥', t('hacerBotones')],
  ]);
  const mando = lista([
    [t('mandoIzquierdo'), t('hacerMandoIzquierdo')],
    [t('mandoDerecho'), t('hacerMandoDerecho')],
  ]);
  return panel(
    t('comoSeJuega'),
    [
      seccion(t('elObjetivo'), t('objetivo1'), t('objetivo2')),
      seccion(t('controles'), ...(tactil ? [movil, crear('h3', '', t('conTeclado')), teclado] : [teclado, crear('h3', '', t('enElMovil')), movil]), crear('h3', '', t('conMando')), mando),
      seccion(t('lasPantallas'), lista(ESCENARIOS.map((_, i) => [`${i + 1} · ${nombreEscenario(i)}`, descripcionPantalla(i)]))),
      seccion(t('laCarrera'), t('carreraTexto')),
      seccion(t('elRanking'), t('rankingTexto')),
    ],
    alVolver,
  );
}

/** Una tabla de ranking (puesto, iniciales, metros, pantalla); `destacar`: el puesto a resaltar. */
function tablaRanking(filas: readonly FilaRanking[], destacar?: number): HTMLElement {
  if (filas.length === 0) return crear('p', 'panel-vacio', t('rankingVacio'));
  const tabla = crear('table', 'panel-ranking');
  const cab = crear('tr');
  for (const c of ['#', t('columnaQuien'), t('columnaAltura'), t('columnaPantalla')]) cab.append(crear('th', '', c));
  tabla.append(cab);
  filas.forEach((f, i) => {
    const tr = crear('tr', i + 1 === destacar ? 'panel-tuyo' : '');
    const pantalla = nombreEscenario(Math.min(f.s, ESCENARIOS.length) - 1);
    for (const c of [`${i + 1}`, f.n, `${f.p} m`, pantalla]) tr.append(crear('td', '', c));
    tabla.append(tr);
  });
  return tabla;
}

/** EL RANKING: el mundial del 3D (se pide al abrirlo: el servidor puede tardar en despertar) y el de este dispositivo. */
export function panelRanking(alVolver: () => void): HTMLElement {
  const mundial = crear('div', 'panel-mundial');
  mundial.append(crear('p', 'panel-cargando', t('rankingCargando')));
  rankingMundial()
    .then((filas) => mundial.replaceChildren(tablaRanking(filas)))
    .catch(() => mundial.replaceChildren(crear('p', 'panel-vacio', t('rankingError'))));
  return panel(
    t('ranking'),
    [seccion(t('rankingMundial'), mundial), seccion(t('enEsteDispositivo'), tablaRanking(rankingLocal()))],
    alVolver,
  );
}

/** LOS CRÉDITOS (los de docs/creditos.md). */
export function panelCreditos(alVolver: () => void): HTMLElement {
  return panel(
    t('creditos'),
    [
      seccion(`${t('juego')} 3D`, t('creditosJuego'), t('version', { v: __VERSION__ })),
      seccion(
        t('deFuera'),
        lista([
          [t('creditoPersonajes'), 'Mini Characters 2.0, Kenney (kenney.nl) · CC0'],
          [t('creditoMusica'), t('creditoMusicaDe')],
          ['Three.js · Vite · TypeScript', 'MIT · MIT · Apache 2.0'],
          [t('creditoRed'), 'Supabase Realtime'],
        ]),
      ),
      seccion(t('hechoParaElJuego'), t('hechoTexto')),
    ],
    alVolver,
  );
}

/**
 * LOS AJUSTES (decisión 076): el volumen de la música y el de los efectos, la
 * sensibilidad de la cámara, invertir su eje vertical y enseñar los fps. Se
 * aplican al momento (y se guardan en el navegador).
 */
export function panelAjustes(alVolver: () => void): HTMLElement {
  const cuerpo = crear('div', 'panel-ajustes');
  const pintar: (() => void)[] = [];
  /** Pone cada control y su valor como están los ajustes (después de guardar cada cambio). */
  const repintar = () => pintar.forEach((f) => f());
  /** Una barra (input range) de `min` a `max`, con su valor al lado. */
  const barra = (texto: string, clave: 'musica' | 'efectos' | 'sensibilidad', min: number, max: number, paso: number, mostrar: (v: number) => string) => {
    const fila = crear('label', 'panel-ajuste');
    const entrada = document.createElement('input');
    entrada.type = 'range';
    entrada.min = String(min);
    entrada.max = String(max);
    entrada.step = String(paso);
    const valor = crear('b', 'panel-ajuste-valor');
    entrada.addEventListener('input', () => {
      cambiarAjustes({ [clave]: Number(entrada.value) } as Partial<Ajustes>);
      repintar();
    });
    pintar.push(() => {
      entrada.value = String(ajustes()[clave]);
      valor.textContent = mostrar(ajustes()[clave]);
    });
    fila.append(crear('span', '', texto), entrada, valor);
    cuerpo.append(fila);
  };
  /** Una casilla (sí o no). */
  const casilla = (texto: string, clave: 'invertirY' | 'mostrarFps' | 'lobo' | 'temblor') => {
    const fila = crear('label', 'panel-ajuste panel-ajuste-casilla');
    const entrada = document.createElement('input');
    entrada.type = 'checkbox';
    entrada.addEventListener('change', () => {
      cambiarAjustes({ [clave]: entrada.checked } as Partial<Ajustes>);
      repintar();
    });
    pintar.push(() => (entrada.checked = ajustes()[clave]));
    fila.append(entrada, crear('span', '', texto));
    cuerpo.append(fila);
  };
  /** La calidad gráfica (decisión 106): un desplegable con Auto, Baja, Media y Alta, y una nota debajo. */
  const desplegableCalidad = () => {
    const fila = crear('label', 'panel-ajuste');
    const entrada = document.createElement('select');
    const nombres: Record<Calidad, string> = { auto: t('calidadAuto'), baja: t('calidadBaja'), media: t('calidadMedia'), alta: t('calidadAlta') };
    for (const c of CALIDADES) entrada.append(new Option(nombres[c], c));
    entrada.addEventListener('change', () => {
      cambiarAjustes({ calidad: entrada.value as Calidad });
      repintar();
    });
    pintar.push(() => (entrada.value = ajustes().calidad));
    fila.append(crear('span', '', t('ajCalidad')), entrada);
    cuerpo.append(fila, crear('p', 'panel-ajuste-nota', t('ajCalidadNota')));
  };
  const porCiento = (v: number) => `${Math.round(v * 100)} %`;
  barra(t('ajMusica'), 'musica', 0, 1, 0.05, porCiento);
  barra(t('ajEfectos'), 'efectos', 0, 1, 0.05, porCiento);
  barra(t('ajSensibilidad'), 'sensibilidad', LIMITES.sensibilidad[0], LIMITES.sensibilidad[1], 0.1, (v) => `× ${v.toFixed(1)}`);
  casilla(t('ajInvertir'), 'invertirY');
  casilla(t('ajFps'), 'mostrarFps');
  casilla(t('ajLobo'), 'lobo');
  casilla(t('ajTemblor'), 'temblor');
  desplegableCalidad();
  const restablecer = crear('button', 'panel-ajustes-restablecer', t('ajRestablecer'));
  restablecer.type = 'button';
  restablecer.addEventListener('click', () => {
    restablecerAjustes();
    repintar();
  });
  cuerpo.append(restablecer);
  // Las barras también se mueven con las flechas: que no lleguen al juego (ni muevan al escalador).
  cuerpo.addEventListener('keydown', (e) => e.key !== 'Escape' && e.stopPropagation());
  repintar();
  return panel(t('ajustes'), [cuerpo], alVolver);
}
