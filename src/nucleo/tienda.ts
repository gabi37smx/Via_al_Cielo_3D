/*
 * La TIENDA de aspectos y la cartera de monedas (Fase 3, paso 1; decisión
 * 109). Con las monedas que se cogen subiendo (reglas/monedas.ts) se compran
 * colores para la ropa, los pantalones y el casco (o el pelo), y una mochila
 * de escalada. Solo cambian cómo se te ve (también los rivales de la sala):
 * no dan ninguna ventaja.
 *
 * Los colores de la ropa se cambian como la ropa rosa de la escaladora
 * (jugador/paleta.ts): los vértices de esa parte apuntan a otra casilla de la
 * paleta de Kenney. Cada prenda dice, para cada modelo, qué casilla tiene de
 * serie y en qué huesos.
 *
 * Se guarda en el navegador (como los ajustes): las monedas, lo comprado y lo
 * puesto. La lectura es LÓGICA PURA (`leerCartera`), con pruebas.
 */
import type { Aspecto } from '../red/protocolo.ts';
import type { Casilla, CambioColor } from '../jugador/paleta.ts';

export type Parte = 'ropa' | 'pantalones' | 'cabeza' | 'mochila';
export const PARTES: readonly Parte[] = ['ropa', 'pantalones', 'cabeza', 'mochila'];

/** Un color de la paleta de Kenney (`casilla`) o, la mochila, uno cualquiera; `muestra`: el color para el botón de la tienda. */
interface Color {
  nombre: string;
  muestra: string;
  casilla: Casilla;
}

/** Los colores que se venden (su casilla de la paleta y cómo se ven en el botón). */
const COLORES = {
  rojo: { nombre: 'rojo', muestra: '#cf5250', casilla: { columna: 14, fila: 2 } },
  naranja: { nombre: 'naranja', muestra: '#ff7a40', casilla: { columna: 12, fila: 2 } },
  amarillo: { nombre: 'amarillo', muestra: '#ffbf40', casilla: { columna: 10, fila: 2 } },
  verde: { nombre: 'verde', muestra: '#5fcb8a', casilla: { columna: 8, fila: 2 } },
  esmeralda: { nombre: 'esmeralda', muestra: '#1f8a6a', casilla: { columna: 9, fila: 2 } },
  celeste: { nombre: 'celeste', muestra: '#6a98d8', casilla: { columna: 0, fila: 1 } },
  lila: { nombre: 'lila', muestra: '#a878e8', casilla: { columna: 4, fila: 1 } },
  rosa: { nombre: 'rosa', muestra: '#f478f0', casilla: { columna: 6, fila: 1 } },
  negro: { nombre: 'negro', muestra: '#3a383d', casilla: { columna: 6, fila: 3 } },
  gris: { nombre: 'gris', muestra: '#888b9c', casilla: { columna: 8, fila: 3 } },
  blanco: { nombre: 'blanco', muestra: '#f4f4f8', casilla: { columna: 14, fila: 3 } },
  marron: { nombre: 'marron', muestra: '#a85a3a', casilla: { columna: 2, fila: 2 } },
} as const satisfies Record<string, Color>;
type NombreColor = keyof typeof COLORES;

export interface Articulo {
  /** `parte-color`, p. ej. `ropa-rojo`. */
  id: string;
  parte: Parte;
  color: NombreColor;
  muestra: string;
  precio: number;
}

/** Lo que cuesta cada parte (en una subida entera se cogen unas 200 monedas). */
export const PRECIOS: Readonly<Record<Parte, number>> = { ropa: 40, pantalones: 30, cabeza: 50, mochila: 80 };

/** Qué colores se venden de cada parte. */
const EN_VENTA: Readonly<Record<Parte, readonly NombreColor[]>> = {
  // Sin celeste: en el escalador casi no se distingue de su mono azul de serie (Gabi: «pon otro que destaque»).
  ropa: ['rojo', 'naranja', 'amarillo', 'verde', 'esmeralda', 'lila', 'rosa', 'negro', 'blanco'],
  pantalones: ['rojo', 'verde', 'lila', 'negro', 'gris', 'marron'],
  cabeza: ['rojo', 'naranja', 'verde', 'celeste', 'lila', 'rosa', 'negro', 'blanco'],
  mochila: ['rojo', 'naranja', 'amarillo', 'verde', 'celeste', 'negro'],
};

export const CATALOGO: readonly Articulo[] = PARTES.flatMap((parte) =>
  EN_VENTA[parte].map((color) => ({ id: `${parte}-${color}`, parte, color, muestra: COLORES[color].muestra, precio: PRECIOS[parte] })),
);

export function articulo(id: string): Articulo | undefined {
  return CATALOGO.find((a) => a.id === id);
}

/** Lo que lleva puesto cada uno: un artículo por parte (o nada: el de serie). */
export type Look = Partial<Record<Parte, string>>;

/**
 * Dónde está cada parte en cada modelo (después de la ropa rosa de la
 * escaladora): en qué huesos y qué casillas tiene de serie (medido en los
 * .glb: el mono azul del escalador es la 1,1; la ropa de la escaladora, la 8,1, la 6,1 y la 7,1;
 * el casco, la 1,3 y su visera la 0,3; el pelo de la escaladora, la 3,2).
 */
const DE_SERIE: Readonly<Record<Aspecto, Readonly<Record<Exclude<Parte, 'mochila'>, { huesos: readonly string[]; casillas: readonly Casilla[] }>>>> = {
  escalador: {
    ropa: { huesos: ['torso', 'arm-left', 'arm-right'], casillas: [{ columna: 1, fila: 1 }] },
    pantalones: { huesos: ['leg-left', 'leg-right'], casillas: [{ columna: 1, fila: 1 }] },
    cabeza: { huesos: ['head'], casillas: [{ columna: 1, fila: 3 }, { columna: 0, fila: 3 }] },
  },
  escaladora: {
    // La ropa rosa (jugador/paleta.ts) usa tres casillas: el top (8,1), el cuello (6,1) y las mangas (7,1).
    ropa: { huesos: ['torso', 'arm-left', 'arm-right'], casillas: [{ columna: 8, fila: 1 }, { columna: 6, fila: 1 }, { columna: 7, fila: 1 }] },
    pantalones: { huesos: ['leg-left', 'leg-right'], casillas: [{ columna: 1, fila: 1 }] },
    cabeza: { huesos: ['head'], casillas: [{ columna: 3, fila: 2 }] },
  },
};

/** Los cambios de color de la paleta para vestir a `aspecto` con `look` (la mochila va aparte: es un objeto). */
export function cambiosDeLook(aspecto: Aspecto, look: Look): CambioColor[] {
  const cambios: CambioColor[] = [];
  for (const parte of ['ropa', 'pantalones', 'cabeza'] as const) {
    const a = look[parte] ? articulo(look[parte]) : undefined;
    if (!a || a.parte !== parte) continue;
    const { huesos, casillas } = DE_SERIE[aspecto][parte];
    for (const de of casillas) cambios.push({ huesos, de, a: COLORES[a.color].casilla });
  }
  return cambios;
}

/** El color de la mochila puesta (para dibujarla) o null si no lleva. */
export function colorMochila(look: Look): string | null {
  const a = look.mochila ? articulo(look.mochila) : undefined;
  return a && a.parte === 'mochila' ? a.muestra : null;
}

/** Lee un look que llega de fuera (la red, lo guardado): solo artículos que existen y en su parte. */
export function leerLook(d: unknown): Look {
  const look: Look = {};
  if (!d || typeof d !== 'object' || Array.isArray(d)) return look;
  for (const parte of PARTES) {
    const id = (d as Record<string, unknown>)[parte];
    if (typeof id === 'string' && articulo(id)?.parte === parte) look[parte] = id;
  }
  return look;
}

/* ---------- La cartera ---------- */

export interface Cartera {
  monedas: number;
  /** Los artículos comprados (sus id). */
  compradas: string[];
  puesto: Look;
}

export const CARTERA_VACIA: Readonly<Cartera> = { monedas: 0, compradas: [], puesto: {} };
/** Más monedas no caben (y así un número raro guardado no rompe nada). */
export const MAX_MONEDAS = 99_999;

/** La cartera de un texto guardado (JSON); lo que no valga, como vacía (LÓGICA PURA). */
export function leerCartera(texto: string | null): Cartera {
  let d: Record<string, unknown> = {};
  try {
    const leido: unknown = texto ? JSON.parse(texto) : {};
    if (leido && typeof leido === 'object' && !Array.isArray(leido)) d = leido as Record<string, unknown>;
  } catch {
    /* estropeada: vacía */
  }
  const monedas = typeof d.monedas === 'number' && Number.isFinite(d.monedas) ? Math.min(Math.max(Math.floor(d.monedas), 0), MAX_MONEDAS) : 0;
  const compradas = Array.isArray(d.compradas) ? [...new Set(d.compradas.filter((id): id is string => typeof id === 'string' && articulo(id) !== undefined))] : [];
  // Solo se puede llevar puesto lo comprado.
  const puesto = Object.fromEntries(Object.entries(leerLook(d.puesto)).filter(([, id]) => compradas.includes(id))) as Look;
  return { monedas, compradas, puesto };
}

export type ResultadoCompra = 'comprado' | 'faltan' | 'yaLoTienes' | 'noExiste';

/** Compra `id` si llegan las monedas, y se lo pone (devuelve la cartera nueva y qué ha pasado). */
export function comprar(c: Cartera, id: string): { cartera: Cartera; resultado: ResultadoCompra } {
  const a = articulo(id);
  if (!a) return { cartera: c, resultado: 'noExiste' };
  if (c.compradas.includes(id)) return { cartera: c, resultado: 'yaLoTienes' };
  if (c.monedas < a.precio) return { cartera: c, resultado: 'faltan' };
  return { cartera: { monedas: c.monedas - a.precio, compradas: [...c.compradas, id], puesto: { ...c.puesto, [a.parte]: id } }, resultado: 'comprado' };
}

/** Se pone `id` (si lo tiene) o, con `null`, se quita lo de esa parte y vuelve a lo de serie. */
export function ponerse(c: Cartera, parte: Parte, id: string | null): Cartera {
  const puesto = { ...c.puesto };
  if (id === null) delete puesto[parte];
  else if (c.compradas.includes(id) && articulo(id)?.parte === parte) puesto[parte] = id;
  return { ...c, puesto };
}

/** Suma monedas (al cogerlas). */
export function sumarMonedas(c: Cartera, n: number): Cartera {
  return { ...c, monedas: Math.min(c.monedas + Math.max(n, 0), MAX_MONEDAS) };
}

/* ---------- Guardada en el navegador ---------- */

const CLAVE = 'via-al-cielo-3d:cartera';

function cargar(): Cartera {
  try {
    return leerCartera(typeof localStorage === 'undefined' ? null : localStorage.getItem(CLAVE));
  } catch {
    return { ...CARTERA_VACIA };
  }
}

let actual: Cartera = cargar();
const avisos: ((c: Cartera) => void)[] = [];

/** La cartera de ahora. */
export function cartera(): Readonly<Cartera> {
  return actual;
}

/** Guarda una cartera nueva y avisa. */
export function guardarCartera(c: Cartera) {
  actual = leerCartera(JSON.stringify(c));
  try {
    localStorage.setItem(CLAVE, JSON.stringify(actual));
  } catch {
    /* sin almacenamiento: dura lo que la pestaña */
  }
  for (const a of avisos) a(actual);
}

/** `fn` cada vez que cambia (y una vez ya, con la de ahora). Devuelve cómo dejar de escuchar. */
export function alCambiarCartera(fn: (c: Cartera) => void): () => void {
  avisos.push(fn);
  fn(actual);
  return () => {
    const i = avisos.indexOf(fn);
    if (i >= 0) avisos.splice(i, 1);
  };
}
