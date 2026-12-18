/*
 * Los AJUSTES del jugador (decisión 076; en el curso, la sesión 7 pide
 * «ajustes»): el volumen de la música y el de los efectos, la sensibilidad
 * de la cámara (ratón y dedo), invertir su eje vertical, enseñar los fps, el
 * lobo compañero, el temblor de la cámara al recibir un golpe (decisión 105),
 * la caída lenta jugando solo (decisión 127) y la calidad gráfica (decisión 106).
 * Se guardan en el navegador y se aplican al momento (main.ts los escucha).
 * La lectura de lo guardado es LÓGICA PURA (`leerAjustes`), con pruebas: si
 * está estropeado o viene de otra versión, lo que no valga se queda como de
 * fábrica.
 */
import { CALIDADES, type Calidad } from './calidad.ts';

export interface Ajustes {
  /** Volumen de la música y de los efectos (0-1). */
  musica: number;
  efectos: number;
  /** Cuánto gira la cámara con el ratón o el dedo (0,5-2; 1 = como siempre). */
  sensibilidad: number;
  /** Mover hacia arriba mira hacia abajo (como en los aviones). */
  invertirY: boolean;
  /** El contador de fotogramas por segundo, arriba a la izquierda. */
  mostrarFps: boolean;
  /** El lobo compañero, jugando solo (decisión 094). */
  lobo: boolean;
  /** La cámara tiembla al recibir un golpe (decisión 105); se quita si marea. */
  temblor: boolean;
  /** Jugando solo, las caídas grandes van despacio y da tiempo a agarrarse (decisión 127). */
  caidaLenta: boolean;
  /** La calidad gráfica (decisión 106): `auto`, `baja`, `media` o `alta`. */
  calidad: Calidad;
}

export const DE_FABRICA: Readonly<Ajustes> = { musica: 1, efectos: 1, sensibilidad: 1, invertirY: false, mostrarFps: true, lobo: true, temblor: true, caidaLenta: true, calidad: 'auto' };
export const LIMITES = { sensibilidad: [0.5, 2] } as const;

const CLAVE = 'via-al-cielo-3d:ajustes';

function numero(v: unknown, min: number, max: number, siNo: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(Math.max(v, min), max) : siNo;
}

/** Los ajustes de un texto guardado (JSON); lo que falte o no valga, de fábrica (LÓGICA PURA). */
export function leerAjustes(texto: string | null): Ajustes {
  let datos: Record<string, unknown> = {};
  try {
    const leido: unknown = texto ? JSON.parse(texto) : {};
    if (leido && typeof leido === 'object' && !Array.isArray(leido)) datos = leido as Record<string, unknown>;
  } catch {
    /* estropeado: de fábrica */
  }
  const F = DE_FABRICA;
  return {
    musica: numero(datos.musica, 0, 1, F.musica),
    efectos: numero(datos.efectos, 0, 1, F.efectos),
    sensibilidad: numero(datos.sensibilidad, LIMITES.sensibilidad[0], LIMITES.sensibilidad[1], F.sensibilidad),
    invertirY: typeof datos.invertirY === 'boolean' ? datos.invertirY : F.invertirY,
    mostrarFps: typeof datos.mostrarFps === 'boolean' ? datos.mostrarFps : F.mostrarFps,
    lobo: typeof datos.lobo === 'boolean' ? datos.lobo : F.lobo,
    temblor: typeof datos.temblor === 'boolean' ? datos.temblor : F.temblor,
    caidaLenta: typeof datos.caidaLenta === 'boolean' ? datos.caidaLenta : F.caidaLenta,
    calidad: CALIDADES.includes(datos.calidad as Calidad) ? (datos.calidad as Calidad) : F.calidad,
  };
}

function cargar(): Ajustes {
  try {
    return leerAjustes(typeof localStorage === 'undefined' ? null : localStorage.getItem(CLAVE));
  } catch {
    return { ...DE_FABRICA };
  }
}

let actuales: Ajustes = cargar();
const avisos: ((a: Ajustes) => void)[] = [];

/** Los ajustes de ahora. */
export function ajustes(): Readonly<Ajustes> {
  return actuales;
}

/** Cambia uno o varios ajustes, los guarda y avisa. */
export function cambiarAjustes(cambio: Partial<Ajustes>) {
  actuales = leerAjustes(JSON.stringify({ ...actuales, ...cambio }));
  try {
    localStorage.setItem(CLAVE, JSON.stringify(actuales));
  } catch {
    /* sin almacenamiento: duran lo que la pestaña */
  }
  for (const a of avisos) a(actuales);
}

/** Vuelve a los de fábrica. */
export function restablecerAjustes() {
  cambiarAjustes({ ...DE_FABRICA });
}

/** `fn` cada vez que cambian (y una vez ya, con los de ahora). */
export function alCambiarAjustes(fn: (a: Ajustes) => void) {
  avisos.push(fn);
  fn(actuales);
}
