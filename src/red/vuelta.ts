/*
 * VOLVER TRAS RECARGAR LA PÁGINA (decisión 122). Antes, quien recargaba la
 * página (o la cerraba y volvía) entraba en la sala como alguien nuevo: otro
 * id, así que miraba la etapa en curso y jugaba desde la siguiente, sin sus
 * puntos (decisión 067). Ahora el navegador guarda quién eras en la sala (tu
 * id, el código, tu nombre y por dónde ibas) y, al volver, entras con el
 * MISMO id: la sala te trata como a quien vuelve de un corte (decisión 119).
 *
 * Dónde se guarda:
 * - En la PESTAÑA (sessionStorage): aguanta las recargas. Si se recarga sin
 *   `?sala=` en la dirección (se entró desde el menú), se vuelve a la sala
 *   sola, sin pasar por el menú.
 * - En el NAVEGADOR (localStorage): para quien cierra la pestaña y vuelve. El
 *   menú trae el código ya escrito y, al entrar en esa sala, se es el mismo.
 * Las dos caducan (`VUELTA_VALE`) y se borran al salir de la sala a propósito.
 *
 * Dos pestañas no pueden ser el mismo jugador (al duplicar una pestaña se
 * copia también lo de la pestaña; y dos pestañas del mismo navegador en la
 * misma sala leen lo mismo del navegador). Antes de usar un id guardado se
 * pregunta a las otras pestañas si alguna lo está usando (`idLibre`, con un
 * BroadcastChannel: funciona también sin HTTPS, como en clase); si alguna
 * contesta, se entra con uno nuevo.
 *
 * La lectura y las reglas son LÓGICA PURA (con pruebas, vuelta.test.ts); lo
 * de abajo del todo toca el navegador.
 */

/** Cuánto vale lo guardado desde la última vez que se apuntó (ms): una etapa larga y un rato para volver. */
export const VUELTA_VALE = 10 * 60_000;
/** Cuánto se espera a que otra pestaña diga «ese id es mío» (ms). */
export const ESPERA_PESTANAS = 300;

/** Dónde estaba el jugador en la carrera, para volver allí mismo (no a la salida de la etapa). */
export interface Sitio {
  ronda: number;
  etapa: number;
  x: number;
  y: number;
  z: number;
}

export interface Vuelta {
  /** El código de la sala. */
  codigo: string;
  /** El id con el que se estaba en la sala (la clave de la presencia). */
  id: string;
  nombre: string;
  /** Cuándo se apuntó por última vez (ms desde 1970). */
  hora: number;
  /** Por dónde iba en la etapa en curso (si jugaba). */
  sitio?: Sitio;
  /** Era una sala de La Expedición (decisión 135): el capítulo en el que estaba (su `sitio` lleva ronda 0 y el capítulo de etapa). */
  capitulo?: number;
}

const esTexto = (v: unknown, max: number): v is string => typeof v === 'string' && v.length > 0 && v.length <= max;
const esNumero = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Lee lo guardado; null si no hay o no tiene buena pinta (otra versión, alguien que lo ha tocado). */
export function leerVuelta(texto: string | null): Vuelta | null {
  if (!texto) return null;
  let v: unknown;
  try {
    v = JSON.parse(texto);
  } catch {
    return null;
  }
  if (typeof v !== 'object' || v === null) return null;
  const { codigo, id, nombre, hora, sitio, capitulo } = v as Record<string, unknown>;
  if (!esTexto(codigo, 4) || !/^[A-Z]{4}$/.test(codigo) || !esTexto(id, 64) || typeof nombre !== 'string' || nombre.length > 12 || !esNumero(hora)) return null;
  const vuelta: Vuelta = { codigo, id, nombre, hora };
  if (Number.isInteger(capitulo) && (capitulo as number) >= 0 && (capitulo as number) < 27) vuelta.capitulo = capitulo as number;
  if (typeof sitio === 'object' && sitio !== null) {
    const { ronda, etapa, x, y, z } = sitio as Record<string, unknown>;
    if (Number.isInteger(ronda) && Number.isInteger(etapa) && esNumero(x) && esNumero(y) && esNumero(z)) {
      vuelta.sitio = { ronda: ronda as number, etapa: etapa as number, x, y, z };
    }
  }
  return vuelta;
}

/** ¿Sigue valiendo? (apuntada hace menos de `VUELTA_VALE`; una hora futura, de otro reloj, no vale) */
export function vueltaVigente(v: Vuelta | null, ahora: number): v is Vuelta {
  return v !== null && ahora - v.hora >= 0 && ahora - v.hora < VUELTA_VALE;
}

/**
 * Con qué id entrar en la sala `codigo`: el guardado en la pestaña o, si no,
 * el del navegador, si son de esa sala y siguen valiendo. null: uno nuevo.
 */
export function idParaVolver(codigo: string, pestana: Vuelta | null, navegador: Vuelta | null, ahora: number): string | null {
  for (const v of [pestana, navegador]) if (vueltaVigente(v, ahora) && v.codigo === codigo) return v.id;
  return null;
}

/** Dónde ponerse al volver: solo si es la misma etapa de la misma carrera. */
export function sitioParaVolver(v: Vuelta | null, ronda: number, etapa: number): Sitio | null {
  const s = v?.sitio;
  return s && s.ronda === ronda && s.etapa === etapa ? s : null;
}

/* ---------- En el navegador ---------- */

const CLAVE = 'via-al-cielo-3d:vuelta';
const CANAL = 'via-al-cielo-3d:jugadores';

function leer(almacen: () => Storage): Vuelta | null {
  try {
    return leerVuelta(almacen().getItem(CLAVE));
  } catch {
    return null; // sin almacenamiento (modo privado estricto)
  }
}

/** Lo guardado en esta pestaña (aguanta las recargas). */
export const vueltaDeLaPestana = () => leer(() => sessionStorage);
/** Lo guardado en el navegador (para quien cierra y vuelve). */
export const vueltaDelNavegador = () => leer(() => localStorage);

/** El código de la última sala, si aún vale: para traerlo escrito en el menú. */
export function codigoReciente(ahora = Date.now()): string {
  const v = vueltaDeLaPestana() ?? vueltaDelNavegador();
  return vueltaVigente(v, ahora) ? v.codigo : '';
}

/**
 * Ya se ha salido de la sala a propósito: no se vuelve a apuntar nada. (Hasta
 * que cambia la página, el juego sigue unos fotogramas y lo volvía a guardar.)
 */
let olvidada = false;

/** Apunta quién eres en la sala (y por dónde vas) en la pestaña y en el navegador. */
export function guardarVuelta(v: Vuelta) {
  if (olvidada) return;
  const texto = JSON.stringify(v);
  for (const almacen of [() => sessionStorage, () => localStorage]) {
    try {
      almacen().setItem(CLAVE, texto);
    } catch {
      /* sin almacenamiento: al recargar se entra como alguien nuevo, como antes */
    }
  }
}

/** Se sale de la sala a propósito: al volver ya no se es el mismo. */
export function olvidarVuelta() {
  olvidada = true;
  for (const almacen of [() => sessionStorage, () => localStorage]) {
    try {
      almacen().removeItem(CLAVE);
    } catch {
      /* nada que borrar */
    }
  }
}

/** Contesta «es mío» a las otras pestañas que pregunten por `id` (mientras dure la página). */
export function defenderId(id: string) {
  if (typeof BroadcastChannel === 'undefined') return;
  const canal = new BroadcastChannel(CANAL);
  canal.onmessage = (ev) => {
    if (ev.data?.pregunta === id) canal.postMessage({ mio: id });
  };
}

/** ¿Ninguna otra pestaña de este navegador está usando `id`? (sin BroadcastChannel, se da por libre) */
export function idLibre(id: string, espera = ESPERA_PESTANAS): Promise<boolean> {
  if (typeof BroadcastChannel === 'undefined') return Promise.resolve(true);
  return new Promise((resolver) => {
    const canal = new BroadcastChannel(CANAL);
    const acabar = (libre: boolean) => {
      clearTimeout(plazo);
      canal.close();
      resolver(libre);
    };
    const plazo = setTimeout(() => acabar(true), espera);
    canal.onmessage = (ev) => {
      if (ev.data?.mio === id) acabar(false);
    };
    canal.postMessage({ pregunta: id });
  });
}
