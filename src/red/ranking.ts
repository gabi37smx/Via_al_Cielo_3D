/*
 * El RANKING (decisión 070; Gabi: «lo mismo que en el juego 2D: el menú, cómo
 * se juega, el score o ranking»; eligió un ranking APARTE del 2D).
 *
 * - El MUNDIAL: la API de Vía al Cielo (la del 2D, en Render), con su propio
 *   top 10 para el 3D (`?juego=3d`). Al empezar una partida (jugando solo) se
 *   pide un token; al acabar, se envían las iniciales (de 3 a 6, A-Z y 0-9),
 *   los metros y la pantalla. La API comprueba que cuadren y que no se haya
 *   subido más deprisa de lo posible (14 m/s desde el token).
 * - El de ESTE DISPOSITIVO: los 10 mejores guardados en el navegador.
 *
 * Arriba, lo que no necesita red (con pruebas); abajo, las peticiones.
 */

/** Una fila del ranking: iniciales, metros, pantalla (1 = la cueva) y cuándo (ms). */
export interface FilaRanking {
  n: string;
  p: number;
  s: number;
  t: number;
}

export const TAM_RANKING = 10;
/** La API del ranking (la del juego 2D); se puede cambiar con VITE_RANKING_URL. */
const URL_API: string = (import.meta.env?.VITE_RANKING_URL as string | undefined) ?? 'https://api-via-al-cielo.onrender.com/api';
/** El servidor gratuito de Render se duerme: la primera petición puede tardar casi un minuto. */
const ESPERA_MAX_MS = 70_000;
const CLAVE_LOCAL = 'via-al-cielo-3d:ranking';
const CLAVE_INICIALES = 'via-al-cielo-3d:iniciales';

/** Las iniciales como las quiere la API: mayúsculas, solo letras y números, de 3 a 6; o null si no valen. */
export function limpiarIniciales(texto: string): string | null {
  const n = texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
  return n.length >= 3 ? n : null;
}

/** ¿Entra `metros` en este ranking? (si hay hueco, o si mejora al último) */
export function entraEnRanking(lista: readonly FilaRanking[], metros: number): boolean {
  if (metros < 1) return false;
  if (lista.length < TAM_RANKING) return true;
  return metros > Math.min(...lista.map((f) => f.p));
}

/** El puesto (1 = el primero) que tendría `metros` en la lista. */
export function puestoEnRanking(lista: readonly FilaRanking[], metros: number): number {
  return lista.filter((f) => f.p >= metros).length + 1;
}

/** Ordena como la API: más metros primero y, si empatan, el que llegó antes. */
export function ordenarRanking(lista: FilaRanking[]): FilaRanking[] {
  return [...lista].sort((a, b) => b.p - a.p || a.t - b.t).slice(0, TAM_RANKING);
}

/**
 * Los metros y la pantalla de una partida tal como los valida la API: metros
 * enteros (al menos 1) y una pantalla con la que cuadren (de (s − 2)·220 a
 * s·220). `tramo` es la pantalla del juego (0 = la cueva).
 */
export function puntuacion(altura: number, tramo: number): { p: number; s: number } {
  const p = Math.max(Math.floor(altura), 1);
  let s = Math.max(tramo + 1, 1);
  // Que cuadre siempre: si la pantalla se queda corta para los metros, la que toca por ellos.
  if (p > s * 220) s = Math.ceil(p / 220);
  if (p < (s - 2) * 220) s = Math.ceil(p / 220) + 1;
  return { p, s };
}

/* ---------- En este dispositivo ---------- */

export function rankingLocal(): FilaRanking[] {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE_LOCAL) ?? '[]') as unknown;
    if (!Array.isArray(datos)) return [];
    return ordenarRanking(datos.filter((f): f is FilaRanking => typeof f?.n === 'string' && Number.isFinite(f?.p) && Number.isFinite(f?.s) && Number.isFinite(f?.t)));
  } catch {
    return [];
  }
}

/** Apunta la partida en el ranking de este dispositivo; devuelve su puesto (o null si no entra). */
export function guardarEnLocal(fila: FilaRanking): number | null {
  const lista = rankingLocal();
  if (!entraEnRanking(lista, fila.p)) return null;
  const nueva = ordenarRanking([...lista, fila]);
  try {
    localStorage.setItem(CLAVE_LOCAL, JSON.stringify(nueva));
  } catch {
    /* sin almacenamiento */
  }
  return nueva.indexOf(fila) + 1;
}

export function inicialesGuardadas(): string {
  try {
    return localStorage.getItem(CLAVE_INICIALES) ?? '';
  } catch {
    return '';
  }
}

export function guardarIniciales(n: string) {
  try {
    localStorage.setItem(CLAVE_INICIALES, n);
  } catch {
    /* sin almacenamiento */
  }
}

/* ---------- El mundial (la API) ---------- */

async function pedir<T>(ruta: string, opciones: RequestInit = {}): Promise<T> {
  const control = new AbortController();
  const plazo = setTimeout(() => control.abort(), ESPERA_MAX_MS);
  try {
    const r = await fetch(`${URL_API}${ruta}`, { ...opciones, signal: control.signal });
    const cuerpo = (await r.json().catch(() => ({}))) as T & { error?: string };
    if (!r.ok) throw new Error(cuerpo.error ?? `error ${r.status}`);
    return cuerpo;
  } finally {
    clearTimeout(plazo);
  }
}

/** El top 10 mundial del 3D. */
export function rankingMundial(): Promise<FilaRanking[]> {
  return pedir<FilaRanking[]>('/ranking?juego=3d');
}

/** Un token de partida (se pide al empezar a jugar: la API mira cuánto se ha tardado desde él). */
export async function pedirToken(): Promise<string | null> {
  try {
    return (await pedir<{ token: string }>('/inicio')).token;
  } catch {
    return null;
  }
}

/** Envía la partida al ranking mundial del 3D; devuelve el top 10 nuevo. */
export async function enviarAlMundial(n: string, p: number, s: number, tk: string): Promise<FilaRanking[]> {
  const r = await pedir<{ ok: boolean; ranking: FilaRanking[] }>('/ranking', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ n, p, s, tk, j: '3d' }),
  });
  return r.ranking;
}

/** Un error de la API, en castellano para quien juega. */
export function explicarError(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e);
  const textos: Record<string, string> = {
    puntuacion_imposible: 'la API no se lo cree: has subido más deprisa de lo posible',
    token_caducado: 'la partida empezó hace más de 6 horas',
    token_usado: 'esta partida ya está guardada',
    demasiados_envios: 'demasiados envíos seguidos: espera un poco',
    incoherente: 'los metros no cuadran con la pantalla',
    nombre_invalido: 'las iniciales tienen que ser de 3 a 6 letras o números',
    AbortError: 'el servidor no contesta',
  };
  return textos[m] ?? (e instanceof DOMException && e.name === 'AbortError' ? textos.AbortError! : `no se ha podido (${m})`);
}
