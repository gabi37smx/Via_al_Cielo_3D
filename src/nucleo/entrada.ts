/*
 * Entrada: teclado, ratón y mando acaban en la MISMA estructura (`Mando`),
 * así el resto del juego no sabe ni le importa con qué se juega.
 *
 * La lógica la lee una vez por paso fijo con `leer()`. Las pulsaciones
 * (saltar) solo valen en el paso en que se leen: si se pulsa entre dos pasos,
 * se guarda hasta el siguiente y luego se borra.
 */
export interface Mando {
  /** −1 (izquierda) a 1 (derecha). */
  moverX: number;
  /** −1 (atrás) a 1 (adelante). */
  moverY: number;
  /** Manteniendo la E (o el botón ⛏️, o la X del mando): trepar con los piolets (decisión 143). */
  escalar: boolean;
  /** Giro de cámara analógico (Q/E, stick derecho), de −1 a 1. */
  girarX: number;
  girarY: number;
  /** Píxeles que se ha movido el ratón (capturado) desde la última lectura. */
  ratonX: number;
  ratonY: number;
  saltar: boolean;
  /** Corriendo solo (manteniendo W, A, S o D por el suelo, hasta pulsar cualquier tecla): se mueve sin pulsar nada. */
  correrSolo: boolean;
}

export interface Entrada {
  leer(): Mando;
  /** Deja de correr solo (al subir a la avioneta, al acabar la partida…). */
  pararCorrer(): void;
  /** ¿Se puede empezar a correr solo? (solo con los pies en el suelo de la pantalla, decisión 068) */
  permitirCorrer(si: boolean): void;
  /** Llama a `accion` una vez cada vez que se pulsa la tecla (p. ej. F3). */
  alPulsar(codigo: string, accion: () => void): void;
  /** Con los piolets puestos, la E es para trepar y no gira la cámara. */
  conPiolets(si: boolean): void;
  /** El joystick táctil (decisión 069): x de lado, y adelante (de −1 a 1). */
  ponerJoystick(x: number, y: number): void;
  /** El dedo que arrastra para mirar: como el ratón (px). */
  mirar(dx: number, dy: number): void;
}

import { DIRECCION, comprobarCorrer, crearCorrerSolo, pararCorrer, pulsarTecla, soltarTecla } from './correrSolo.ts';

const ZONA_MUERTA = 0.15;
const muerta = (v: number) => (Math.abs(v) < ZONA_MUERTA ? 0 : v);
const limitar = (v: number) => Math.max(-1, Math.min(1, v));

export function crearEntrada(lienzo: HTMLCanvasElement): Entrada {
  const pulsadas = new Set<string>();
  const acciones = new Map<string, () => void>();
  let saltoPendiente = false;
  let ratonX = 0;
  let ratonY = 0;
  let botonSaltoAntes = false;
  const correr = crearCorrerSolo();
  let correrPermitido = true;
  let joystick = { x: 0, y: 0 };
  let conPiolets = false;

  window.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if (!e.repeat) {
      // El instante en que se pulsó (e.timeStamp, en el mismo reloj que
      // performance.now()), no en el que llega el aviso.
      pulsarTecla(correr, e.code, e.timeStamp / 1000);
      acciones.get(e.code)?.();
      if (e.code === 'Space') saltoPendiente = true;
    }
    pulsadas.add(e.code);
    if (acciones.has(e.code) || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    pulsadas.delete(e.code);
    soltarTecla(correr, e.code);
  });
  // Al cambiar de ventana no llega el keyup: se sueltan todas.
  window.addEventListener('blur', () => {
    pulsadas.clear();
    correr.sujetando = null;
  });

  // Ratón: clic en el juego para capturarlo (Esc lo suelta).
  lienzo.addEventListener('click', () => {
    if (document.pointerLockElement !== lienzo) lienzo.requestPointerLock?.();
  });
  document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement !== lienzo) return;
    ratonX += e.movementX;
    ratonY += e.movementY;
  });

  const tecla = (...codigos: string[]) => (codigos.some((c) => pulsadas.has(c)) ? 1 : 0);

  return {
    leer() {
      let moverX = tecla('KeyD', 'ArrowRight') - tecla('KeyA', 'ArrowLeft') + joystick.x;
      let moverY = tecla('KeyW', 'ArrowUp') - tecla('KeyS', 'ArrowDown') + joystick.y;
      let girarX = (conPiolets ? 0 : tecla('KeyE')) - tecla('KeyQ');
      let escalar = tecla('KeyE') === 1;
      let girarY = 0;
      let saltar = saltoPendiente;

      // Mando (mapeo estándar): stick izquierdo mueve, derecho gira, A salta.
      for (const m of navigator.getGamepads?.() ?? []) {
        if (!m) continue;
        moverX += muerta(m.axes[0] ?? 0);
        moverY -= muerta(m.axes[1] ?? 0);
        girarX += muerta(m.axes[2] ?? 0);
        girarY += muerta(m.axes[3] ?? 0);
        const boton = m.buttons[0]?.pressed ?? false;
        if (boton && !botonSaltoAntes) saltar = true;
        botonSaltoAntes = boton;
        if (m.buttons[2]?.pressed) escalar = true;
      }

      // Manteniendo una tecla de moverse por el suelo, sale corriendo; y
      // corriendo solo, va hacia ese lado (según la cámara) sin pulsar nada.
      comprobarCorrer(correr, performance.now() / 1000, correrPermitido);
      if (correr.activo) ({ moverX, moverY } = DIRECCION[correr.activo]);
      const mando: Mando = {
        moverX: limitar(moverX),
        moverY: limitar(moverY),
        girarX: limitar(girarX),
        girarY: limitar(girarY),
        ratonX,
        ratonY,
        saltar,
        escalar,
        correrSolo: correr.activo !== null,
      };
      saltoPendiente = false;
      ratonX = ratonY = 0;
      return mando;
    },
    alPulsar: (codigo, accion) => acciones.set(codigo, accion),
    pararCorrer: () => pararCorrer(correr),
    conPiolets: (si) => (conPiolets = si),
    ponerJoystick: (x, y) => {
      joystick = { x, y };
      // Con el joystick también se para de correr solo (como con cualquier tecla).
      if (x !== 0 || y !== 0) pararCorrer(correr);
    },
    mirar: (dx, dy) => {
      ratonX += dx;
      ratonY += dy;
    },
    permitirCorrer: (si) => {
      correrPermitido = si;
      // Fuera del suelo deja de correr, pero la tecla que se mantiene sigue
      // contando al volver al suelo (comprobarCorrer reinicia la cuenta).
      if (!si) correr.activo = null;
    },
  };
}
