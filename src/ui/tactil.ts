/*
 * Los CONTROLES TÁCTILES (decisión 069; Gabi, probándolo en el iPhone: «no hay
 * teclas ni teclado, no se puede jugar así: habría que crear un joystick para
 * desplazarse y un botón para saltar, y otros para la cámara o el cambio de
 * objetivo»). Solo salen en pantallas táctiles (o con `?tactil=1`):
 *
 * - Un JOYSTICK abajo a la izquierda: hacia arriba, adelante; a los lados, de
 *   lado (como W, A, S, D), y lo poco o mucho que se empuja.
 * - Arrastrando el dedo por el resto de la pantalla se gira la CÁMARA (como
 *   el ratón). Con dos dedos a la vez: uno anda y el otro mira.
 * - El botón SALTAR abajo a la derecha, en la esquina (dos toques en el aire:
 *   doble salto).
 * - Con los piolets puestos, en La Expedición, el botón ⛏️ encima del de saltar:
 *   mientras se mantiene, se trepa (la E; decisión 143).
 * - Arriba, en fila: el SONIDO (🔊) y la pantalla completa (si el móvil la
 *   tiene), la PAUSA (⏸) y, en la carrera, MIRAR A LOS DEMÁS (👁, la C); y
 *   abajo las cuatro REACCIONES (👏 😂 😱 🔥, del 1 al 4). El sonido y la
 *   pantalla completa iban abajo a la derecha, y el botón de saltar tenía que
 *   ir por encima de ellos, tapado por lo de la carrera (Gabi, decisión 071).
 *
 * Los botones pulsan las mismas teclas que el teclado (un `keydown` y su
 * `keyup` de mentira): así todo lo demás (la pausa, la carrera…) no cambia.
 * El joystick y la cámara van directos a la entrada (entrada.ts).
 */

/** ¿Es una pantalla táctil? (está en nucleo/dispositivo.ts: también lo usan las texturas). */
export { esTactil } from '../nucleo/dispositivo.ts';
import { t } from '../idiomas/idioma.ts';

export interface OpcionesTactil {
  /** El joystick: x de lado, y adelante (de −1 a 1). */
  mover(x: number, y: number): void;
  /** Lo que se ha arrastrado el dedo para girar la cámara (px, como el ratón). */
  mirar(dx: number, dy: number): void;
}

/** Lo que mide el joystick (px): el radio de la base y hasta dónde se aleja el mando. */
const RADIO = 62;
/** El dedo gira la cámara algo más que el ratón (la pantalla es pequeña). */
const GIRO_DEDO = 1.6;
/** Por debajo de esto (0-1), el joystick no mueve (el pulgar tiembla). */
const ZONA_MUERTA = 0.12;

/** Pulsa una tecla «de mentira» (su keydown y, enseguida, su keyup). */
function pulsar(codigo: string) {
  window.dispatchEvent(new KeyboardEvent('keydown', { code: codigo, key: codigo, bubbles: true }));
  window.dispatchEvent(new KeyboardEvent('keyup', { code: codigo, key: codigo, bubbles: true }));
}

function crear<K extends keyof HTMLElementTagNameMap>(tipo: K, clase: string, texto = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tipo);
  e.className = clase;
  if (texto) e.textContent = texto;
  return e;
}

/** ¿Se puede desplazar con el dedo lo que hay bajo él? (las cajas de la sala de espera y del menú) */
function desplazable(objetivo: EventTarget | null): boolean {
  return objetivo instanceof Element && objetivo.closest('.carrera-caja, .menu-caja, #menu') !== null;
}

/**
 * El iPhone (Safari) movía la página al mantener el dedo y arrastrarlo, o
 * sacaba y escondía sus barras: el joystick, pegado abajo, se quedaba fuera de
 * lo que se ve y «desaparecía» hasta girar el móvil (Gabi, decisión 069).
 * Ahora: el dedo no desplaza la página (salvo en las cajas que lo necesitan),
 * sin el menú de la pulsación larga, y los controles van siempre sobre lo que
 * de verdad se ve (`visualViewport`), también al cambiar las barras.
 */
function clavarLaPagina(raiz: HTMLElement) {
  document.addEventListener('touchmove', (e) => !desplazable(e.target) && e.preventDefault(), { passive: false });
  document.addEventListener('contextmenu', (e) => !desplazable(e.target) && e.preventDefault());
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  const vv = window.visualViewport;
  if (!vv) return;
  const colocar = () => {
    raiz.style.left = `${vv.offsetLeft}px`;
    raiz.style.top = `${vv.offsetTop}px`;
    raiz.style.width = `${vv.width}px`;
    raiz.style.height = `${vv.height}px`;
    // Si aun así la página se ha movido, a su sitio.
    if (window.scrollX !== 0 || window.scrollY !== 0) window.scrollTo(0, 0);
  };
  vv.addEventListener('resize', colocar);
  vv.addEventListener('scroll', colocar);
  window.addEventListener('orientationchange', () => setTimeout(colocar, 300));
  colocar();
}

/**
 * El sonido y la pantalla completa son de toda la página (salen también en el
 * menú, abajo a la derecha, y por encima de la pausa). Mientras se juega con
 * los dedos, el CSS (`.tactil-jugando`) los sube a la fila de arriba: entre
 * «Salir de la sala» y la pausa, que se corre lo que ocupen (`--botones-arriba`:
 * en el iPhone no hay pantalla completa, solo el sonido). Decisión 071.
 */
function subirBotonesDePagina(si: boolean) {
  const html = document.documentElement;
  html.classList.toggle('tactil-jugando', si);
  const visibles = ['#sonido', '#pantalla-completa'].filter((s) => document.querySelector<HTMLElement>(s)?.hidden === false).length;
  html.style.setProperty('--botones-arriba', String(visibles));
}

export function crearControlesTactiles(raiz: HTMLElement, op: OpcionesTactil) {
  raiz.hidden = false;
  raiz.replaceChildren();
  clavarLaPagina(raiz);
  // Toda la pantalla para mirar (por debajo de los botones).
  const mirar = crear('div', 'tactil-mirar');
  const base = crear('div', 'tactil-joystick');
  const pomo = crear('div', 'tactil-pomo');
  base.append(pomo);
  const saltar = crear('button', 'tactil-boton tactil-saltar', '⤒');
  saltar.setAttribute('aria-label', t('botonSaltar'));
  const piolets = crear('button', 'tactil-boton tactil-piolets', '⛏️');
  piolets.setAttribute('aria-label', t('botonPiolets'));
  piolets.hidden = true;
  // Mantenido: la tecla baja al poner el dedo y sube al quitarlo (o al perderlo).
  const teclaC = (tipo: 'keydown' | 'keyup') => window.dispatchEvent(new KeyboardEvent(tipo, { code: 'KeyC', key: 'KeyC', bubbles: true }));
  piolets.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    piolets.setPointerCapture(e.pointerId);
    teclaC('keydown');
  });
  for (const tipo of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) piolets.addEventListener(tipo, () => teclaC('keyup'));
  const arriba = crear('div', 'tactil-arriba');
  const pausa = crear('button', 'tactil-boton tactil-pequeno', '⏸');
  pausa.setAttribute('aria-label', t('pausa'));
  const ojo = crear('button', 'tactil-boton tactil-pequeno', '👁');
  ojo.setAttribute('aria-label', t('mirarALosDemas'));
  const reacciones = crear('div', 'tactil-reacciones');
  ['👏', '😂', '😱', '🔥'].forEach((r, i) => {
    const b = crear('button', 'tactil-boton tactil-pequeno', r);
    b.setAttribute('aria-label', t('reaccion', { n: i + 1 }));
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      pulsar(`Digit${i + 1}`);
    });
    reacciones.append(b);
  });
  arriba.append(pausa, ojo);
  raiz.append(mirar, base, saltar, piolets, arriba, reacciones);
  subirBotonesDePagina(true);
  ojo.hidden = true;
  reacciones.hidden = true;

  // Los botones: al tocarlos (pointerdown: sin esperar a levantar el dedo, que el salto va justo).
  for (const [b, codigo] of [[saltar, 'Space'], [pausa, 'KeyP'], [ojo, 'KeyC']] as const) {
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      pulsar(codigo);
    });
  }

  // El joystick: el dedo que lo toca lo lleva (aunque se salga de la base) hasta que se levanta.
  let dedoJoystick: number | null = null;
  /** El mismo dedo, como toque (Touch.identifier): para comprobar que de verdad sigue en la pantalla. */
  let toqueJoystick: number | null = null;
  const moverPomo = (e: PointerEvent) => {
    const r = base.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    if (d > RADIO) {
      dx *= RADIO / d;
      dy *= RADIO / d;
    }
    pomo.style.transform = `translate(${dx}px, ${dy}px)`;
    const fuerza = Math.min(d / RADIO, 1);
    op.mover(fuerza < ZONA_MUERTA ? 0 : dx / RADIO, fuerza < ZONA_MUERTA ? 0 : -dy / RADIO);
  };
  const soltarJoystick = () => {
    dedoJoystick = null;
    toqueJoystick = null;
    pomo.style.transform = '';
    op.mover(0, 0);
  };
  base.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    dedoJoystick = e.pointerId;
    base.setPointerCapture(e.pointerId);
    moverPomo(e);
  });
  base.addEventListener('pointermove', (e) => e.pointerId === dedoJoystick && moverPomo(e));
  base.addEventListener('pointerup', (e) => e.pointerId === dedoJoystick && soltarJoystick());
  base.addEventListener('pointercancel', (e) => e.pointerId === dedoJoystick && soltarJoystick());
  base.addEventListener('lostpointercapture', (e) => e.pointerId === dedoJoystick && soltarJoystick());
  // Si el dedo se levanta fuera de la base, el aviso puede llegar a la página y no a la base.
  window.addEventListener('pointerup', (e) => e.pointerId === dedoJoystick && soltarJoystick());
  window.addEventListener('pointercancel', (e) => e.pointerId === dedoJoystick && soltarJoystick());
  // El joystick se quedaba «enganchado» (Gabi): empujándolo hacia la izquierda un rato, el
  // dedo se sale por el borde de la pantalla y el iPhone a veces no avisa de que se ha
  // levantado; el escalador seguía andando solo hasta volver a tocarlo. Ahora, con
  // cada toque de cualquier dedo (poner, mover o levantar), se mira si el dedo del
  // joystick sigue en la pantalla (TouchEvent.touches); si no está, se suelta.
  base.addEventListener('touchstart', (e) => {
    if (toqueJoystick === null && e.changedTouches.length > 0) toqueJoystick = e.changedTouches[0].identifier;
  });
  const comprobarToque = (e: TouchEvent) => {
    if (dedoJoystick === null && toqueJoystick === null) return;
    const sigue = toqueJoystick !== null && Array.from(e.touches).some((t) => t.identifier === toqueJoystick);
    if (!sigue && (toqueJoystick !== null || e.touches.length === 0)) soltarJoystick();
  };
  for (const tipo of ['touchend', 'touchcancel', 'touchmove'] as const) {
    document.addEventListener(tipo, comprobarToque, { capture: true, passive: true });
  }
  // Al volver a la pestaña, al girar el móvil o si la página pierde el foco (la
  // persiana de notificaciones), el joystick suelto (si no, podía quedarse empujado).
  document.addEventListener('visibilitychange', soltarJoystick);
  window.addEventListener('blur', soltarJoystick);
  window.addEventListener('orientationchange', soltarJoystick);

  // Mirar: cada dedo que arrastra por la pantalla gira la cámara lo que se mueve.
  const dedos = new Map<number, { x: number; y: number }>();
  mirar.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    mirar.setPointerCapture(e.pointerId);
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  mirar.addEventListener('pointermove', (e) => {
    const antes = dedos.get(e.pointerId);
    if (!antes) return;
    op.mirar((e.clientX - antes.x) * GIRO_DEDO, (e.clientY - antes.y) * GIRO_DEDO);
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  const levantar = (e: PointerEvent) => dedos.delete(e.pointerId);
  mirar.addEventListener('pointerup', levantar);
  mirar.addEventListener('pointercancel', levantar);

  return {
    /** En la carrera: el botón de mirar a los demás y las reacciones. */
    enCarrera(si: boolean, conOjo = true) {
      ojo.hidden = !si || !conOjo;
      reacciones.hidden = !si;
    },
    /** El botón de los piolets (decisión 143): si se llevan puestos; `pared`, encendido: hay por dónde trepar. */
    conPiolets(si: boolean, pared: boolean) {
      if (piolets.hidden === si) piolets.hidden = !si;
      piolets.classList.toggle('listo', pared);
    },
    /** Se esconden (con un menú encima) o se enseñan. */
    mostrar(si: boolean) {
      raiz.hidden = !si;
      subirBotonesDePagina(si);
      if (!si) {
        soltarJoystick();
        teclaC('keyup');
        dedos.clear();
      }
    },
  };
}
