/*
 * Los IDIOMAS del juego (decisión 072; Gabi: «haces los idiomas», como en el
 * juego 2D): castellano (es), valencià (val) e inglés (en).
 *
 * - Los textos están en es.ts, val.ts y en.ts, con las mismas claves: si a
 *   uno le falta una, TypeScript no compila (y las pruebas miran que tengan
 *   los mismos huecos `{así}`).
 * - El idioma se guarda en el navegador con la clave `language`, la misma del
 *   portfolio y del juego 2D: si ya lo elegiste allí, aquí sale igual. Si
 *   nunca se eligió, el del navegador (ca → valencià, en → inglés; si no,
 *   castellano). `?idioma=en` lo fuerza sin guardarlo (para las capturas).
 * - `t('clave', { n: 3 })` da el texto en el idioma de ahora, con sus huecos
 *   rellenos. Cambiar de idioma (en el menú) avisa a quien lo pida
 *   (`alCambiarIdioma`): los botones de sonido y pantalla completa, el menú…
 *
 * Las claves de las reglas (los nombres de ESCENARIOS, los ids de los tipos de
 * partida) siguen en castellano: son nombres internos; lo que se ve sale de aquí.
 */
import { ES } from './es.ts';
import { EN } from './en.ts';
import { VAL } from './val.ts';

export type Idioma = 'es' | 'val' | 'en';
export const IDIOMAS: readonly Idioma[] = ['es', 'val', 'en'];
/** Lo que pone el selector del menú (como en el 2D). */
export const SIGLAS: Record<Idioma, string> = { es: 'ES', val: 'VA', en: 'EN' };

export type Clave = keyof typeof ES;
export type Textos = Record<Clave, string>;
const TEXTOS: Record<Idioma, Textos> = { es: ES, val: VAL, en: EN };

/** La clave del navegador: la misma que el portfolio y el juego 2D. */
const CLAVE = 'language';

function esIdioma(v: unknown): v is Idioma {
  return v === 'es' || v === 'val' || v === 'en';
}

/** El idioma que toca: el forzado (`?idioma=`), el guardado o el del navegador (LÓGICA PURA). */
export function elegirIdioma(forzado: string | null, guardado: string | null, navegador: readonly string[]): Idioma {
  if (esIdioma(forzado)) return forzado;
  if (esIdioma(guardado)) return guardado;
  for (const n of navegador) {
    const l = n.toLowerCase();
    if (l.startsWith('ca') || l.startsWith('val')) return 'val';
    if (l.startsWith('es')) return 'es';
    if (l.startsWith('en')) return 'en';
  }
  return 'es';
}

function detectar(): Idioma {
  if (typeof window === 'undefined') return 'es';
  let guardado: string | null = null;
  try {
    guardado = localStorage.getItem(CLAVE);
  } catch {
    /* sin almacenamiento */
  }
  const forzado = new URLSearchParams(location.search).get('idioma');
  return elegirIdioma(forzado, guardado, navigator.languages ?? [navigator.language]);
}

let actual: Idioma = detectar();
const avisos: (() => void)[] = [];

export function idioma(): Idioma {
  return actual;
}

/** Cambia el idioma, lo guarda y avisa a quien lo pidió. */
export function ponerIdioma(i: Idioma) {
  actual = i;
  try {
    localStorage.setItem(CLAVE, i);
  } catch {
    /* sin almacenamiento: dura lo que la pestaña */
  }
  aplicarALaPagina();
  for (const a of avisos) a();
}

export function alCambiarIdioma(fn: () => void) {
  avisos.push(fn);
}

/** El idioma de la página (`<html lang>`, para los lectores de pantalla) y su título. */
export function aplicarALaPagina() {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = actual === 'val' ? 'ca' : actual;
  document.title = `${t('juego')} 3D`;
}

/** Un texto en ese idioma, con sus huecos `{nombre}` rellenos (LÓGICA PURA). */
export function textoEn(i: Idioma, clave: Clave, datos: Record<string, string | number> = {}): string {
  const texto = TEXTOS[i][clave] ?? ES[clave];
  return texto.replace(/\{(\w+)\}/g, (todo, k: string) => (k in datos ? String(datos[k]) : todo));
}

/** Un texto en el idioma de ahora. */
export function t(clave: Clave, datos?: Record<string, string | number>): string {
  return textoEn(actual, clave, datos);
}

/** El puesto: 3.º (es), 3r (val), 3rd (en). */
export function ordinalEn(i: Idioma, n: number): string {
  if (i === 'es') return `${n}.º`;
  if (i === 'val') return `${n}${n === 1 || n === 3 ? 'r' : n === 2 ? 'n' : n === 4 ? 't' : 'é'}`;
  const resto = n % 100;
  if (resto >= 11 && resto <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
}

export function ordinal(n: number): string {
  return ordinalEn(actual, n);
}

/** Todos los textos de un idioma (para las pruebas). */
export function textosDe(i: Idioma): Textos {
  return TEXTOS[i];
}

/** ¿Es una clave de los textos? */
function esClave(c: string): c is Clave {
  return c in ES;
}

/** El nombre de la pantalla `i` (0 = la cueva) en el idioma de ahora. */
export function nombreEscenario(i: number): string {
  const c = `escenario${i}`;
  return esClave(c) ? t(c) : String(i + 1);
}

/** Lo que hay en la pantalla `i`, en una línea (su animal y su salida), para «Cómo se juega». */
export function descripcionPantalla(i: number): string {
  const c = `pantalla${i}`;
  return esClave(c) ? t(c) : '';
}

/** El nombre del bloque `i` (0 = Naturaleza). */
export function nombreBloque(i: number): string {
  const c = `bloque${i}`;
  return esClave(c) ? t(c) : t('bloque', { n: i + 1 });
}

/** El nombre de un tipo de partida por su id (`rapida-0`, `copa-origen`, `maraton`…); si no se conoce, `porDefecto`. */
export function nombreTipoPartida(id: string, porDefecto: string): string {
  const rapida = /^rapida-(\d+)$/.exec(id);
  if (rapida) return t('rapida', { bloque: nombreBloque(Number(rapida[1])) });
  const fijos: Record<string, Clave> = { 'copa-origen': 'copaOrigen', 'copa-continentes': 'copaContinentes', 'copa-mundial': 'copaMundial', maraton: 'maraton' };
  const c = fijos[id];
  return c ? t(c) : porDefecto;
}
