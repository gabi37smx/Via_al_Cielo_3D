/*
 * LOS ANIMALES QUE VUELAN ESQUIVAN (decisión 086; Gabi: «que los animales no
 * los atraviesen sino que los esquiven, para que quede real»). Los
 * murciélagos de la cueva dan vueltas al pozo a su distancia de la pared; los
 * salientes salen más que eso y los atravesaban. Ahora, al llegar a uno, se
 * abren hacia fuera poco a poco, lo rodean por delante y vuelven (el PERFIL).
 * Las águilas, los gallos y los cuervos también lo hacían, pero así ya no
 * tocaban a nadie: desde la decisión 099 van ENTRE LOS PELDAÑOS (abajo).
 *
 * Como el resto del animal, sale solo de la semilla: el PERFIL (lo más cerca
 * de la cara que puede ir en cada punto de su recorrido) se calcula una vez
 * al crearlo y su posición sigue saliendo del tiempo, así que en una sala
 * todos los ven igual. LÓGICA PURA.
 *
 * Coordenadas: `u` a lo largo de su recorrido y `z` hacia la cara (cuanto
 * más grande, más cerca de ella): el animal tiene que ir en `z <= fuera - radio`
 * de todo lo que le pille a su altura.
 */

/** Algo que estorba: de `u0` a `u1` a lo largo del recorrido, de `y0` a `y1` de alto, y hasta dónde sale (`fuera`). */
export interface Estorbo {
  u0: number;
  u1: number;
  y0: number;
  y1: number;
  fuera: number;
}

/** Lo más cerca de la cara (z) que puede ir en cada punto, cada `paso` m desde `u0` (`vuelta`: en el pozo, da la vuelta). */
export interface Perfil {
  u0: number;
  paso: number;
  z: readonly number[];
  vuelta?: number;
}

export const ESQUIVA = {
  /** Cada cuánto se mira (m). */
  paso: 0.25,
  /** Lo que se abre hacia fuera por cada metro que avanza (m/m): no da latigazos. */
  pendiente: 0.7,
  /** Lo que se deja de más entre el animal y lo que esquiva (m). */
  margen: 0.15,
} as const;

/**
 * El perfil de un animal de `radio` m que va de `u0` a `u1`; `banda(u)`, de
 * qué altura a cuál ocupa en cada punto (con su vaivén). Sin nada que
 * esquivar, undefined.
 */
export function perfilEsquiva(estorbos: readonly Estorbo[], u0: number, u1: number, banda: (u: number) => readonly [number, number], radio: number, vuelta?: number): Perfil | undefined {
  const { paso, pendiente, margen } = ESQUIVA;
  const n = Math.ceil((u1 - u0) / paso) + 1;
  const bandas = Array.from({ length: n }, (_, i) => banda(u0 + i * paso));
  // Solo lo que está a alguna de sus alturas (los demás salientes de la torre, ni mirarlos).
  const bajo = Math.min(...bandas.map((b) => b[0]));
  const alto = Math.max(...bandas.map((b) => b[1]));
  const cerca = estorbos.filter((e) => e.y1 > bajo && e.y0 < alto);
  const bruto: number[] = new Array(n).fill(Infinity);
  let alguno = false;
  for (let i = 0; i < n; i++) {
    const u = u0 + i * paso;
    const [b0, b1] = bandas[i]!;
    for (const e of cerca) {
      if (e.y1 <= b0 || e.y0 >= b1) continue;
      const pilla = (vuelta ? [-vuelta, 0, vuelta] : [0]).some((d) => u >= e.u0 + d - radio && u <= e.u1 + d + radio);
      if (!pilla) continue;
      bruto[i] = Math.min(bruto[i]!, e.fuera - radio - margen);
      alguno = true;
    }
  }
  if (!alguno) return undefined;
  // Suavizado: en cada punto, lo que pide cualquier otro más lo que se puede abrir hasta llegar a él.
  // Se hace en dos pasadas (de ida y de vuelta); en el pozo, dos vueltas de cada, porque da la vuelta.
  const z = [...bruto];
  const abre = paso * pendiente;
  const vueltas = vuelta ? 2 : 1;
  for (let v = 0; v < vueltas; v++) {
    for (let i = 0; i < n; i++) {
      const antes = i > 0 ? z[i - 1]! : vuelta ? z[n - 1]! : Infinity;
      z[i] = Math.min(z[i]!, antes + abre);
    }
    for (let i = n - 1; i >= 0; i--) {
      const despues = i < n - 1 ? z[i + 1]! : vuelta ? z[0]! : Infinity;
      z[i] = Math.min(z[i]!, despues + abre);
    }
  }
  return { u0, paso, z, vuelta };
}

/** Lo más cerca de la cara que puede ir en `u` (Infinity: nada que esquivar). */
export function zEsquiva(p: Perfil | undefined, u: number): number {
  if (!p) return Infinity;
  let t = (u - p.u0) / p.paso;
  const n = p.z.length;
  if (p.vuelta) {
    const m = p.vuelta / p.paso;
    t = ((t % m) + m) % m;
  }
  if (t <= 0) return p.z[0]!;
  if (t >= n - 1) return p.z[n - 1]!;
  const i = Math.floor(t);
  const f = t - i;
  return p.z[i]! * (1 - f) + p.z[Math.min(i + 1, n - 1)]! * f;
}

/* ---------- Entre los peldaños (decisión 099) ---------- */

/*
 * Gabi (4-dic): al esquivar, las águilas, los gallos y los cuervos pasaban
 * por DELANTE de los salientes y ya no tocaban a nadie: solo adornaban. Los
 * rat penats del Palau (decisión 054) sí hacían su trabajo, porque vuelan a
 * la altura del cuerpo justo encima de un saliente, por donde pasa quien
 * sube. Ahora todos los que vuelan delante de una cara lo hacen así: cada uno
 * elige un peldaño y va y viene por encima de él, a la altura del cuerpo y a
 * media profundidad, por el hueco libre (sin tocar ningún otro saliente ni la
 * cara, con su tamaño y su vaivén).
 *
 * Mismas coordenadas que arriba: `u` de lado y `z` hacia la cara (más grande,
 * más cerca); lo que sale, de `fuera` hasta la cara.
 */

export const CARRIL = {
  /** A qué altura sobre el peldaño va (m): la del cuerpo de quien está de pie en él (su centro, a 0,9). */
  altura: [0.85, 1.3] as const,
  /** Lo que se deja como mínimo entre el animal (con su tamaño y su vaivén) y el peldaño de debajo (m). */
  holgura: 0.05,
  /** Por dónde de lo que sale el peldaño (0, su borde de fuera; 1, la cara). */
  fondo: [0.35, 0.65] as const,
  /** Cuánto mira de lado, desde el peldaño, buscando el hueco (m), si el animal no dice otra cosa. */
  alcance: 9,
  /** Cada cuánto mira (m). */
  paso: 0.25,
} as const;

/** Por dónde va un animal entre los peldaños: de `u0` a `u1` (pasando por `u`, el peldaño), a la altura `y` (±`vaiven`) y en `z`. */
export interface Carril {
  u: number;
  u0: number;
  u1: number;
  y: number;
  z: number;
  vaiven: number;
}

/** Dónde está la cara (z) en `u` a la altura `y`. */
export type Cara = (u: number, y: number) => number;

/** ¿Un animal de `radio` m en (u, y, z), subiendo y bajando ±`vaiven`, toca algo de lo que sale o la cara? */
export function tocaAlgo(estorbos: readonly Estorbo[], cara: Cara, u: number, y: number, z: number, radio: number, vaiven = 0): boolean {
  if (z + radio > cara(u, y - vaiven) || z + radio > cara(u, y + vaiven)) return true;
  for (const e of estorbos) {
    if (z <= e.fuera - radio) continue; // va por delante de él
    if (u < e.u0 - radio || u > e.u1 + radio) continue;
    if (y - vaiven - radio >= e.y1 || y + vaiven + radio <= e.y0) continue;
    return true;
  }
  return false;
}

/** Hasta dónde se puede ir de lado desde `u` (en el `sentido` dado, sin pasar de `limite`) sin tocar nada. */
function libreHasta(estorbos: readonly Estorbo[], cara: Cara, u: number, y: number, z: number, radio: number, vaiven: number, sentido: 1 | -1, limite: number, alcance: number): number {
  let hasta = u;
  for (let d = CARRIL.paso; d <= alcance + 1e-9; d += CARRIL.paso) {
    const uu = u + sentido * d;
    if (sentido > 0 ? uu > limite : uu < limite) break;
    if (tocaAlgo(estorbos, cara, uu, y, z, radio, vaiven)) break;
    hasta = uu;
  }
  return hasta;
}

/**
 * El carril de un animal de `radio` m por encima de `peldano` (uno de
 * `estorbos`), con su hueco libre a cada lado (como mucho de `limites[0]` a
 * `limites[1]`). Sin sitio (algo justo encima o el hueco más corto que
 * `minimo`), undefined. Gasta siempre 3 números de `azar` (así, probar otro
 * peldaño no cambia los demás animales).
 */
export function carrilSobre(peldano: Estorbo, estorbos: readonly Estorbo[], cara: Cara, radio: number, azar: () => number, minimo: number, limites: readonly [number, number] = [-Infinity, Infinity], alcance: number = CARRIL.alcance): Carril | undefined {
  const r1 = azar();
  const r2 = azar();
  const r3 = azar();
  const u = (peldano.u0 + peldano.u1) / 2;
  // Más alto si es grande (un águila con las alas abiertas), para no rozar el peldaño.
  const bajo = Math.max(CARRIL.altura[0], radio + CARRIL.holgura + 0.1);
  const y = peldano.y1 + bajo + (CARRIL.altura[1] - CARRIL.altura[0]) * r1;
  const vaiven = Math.min(0.1 + 0.2 * r2, y - peldano.y1 - radio - CARRIL.holgura);
  const dentro = cara(u, peldano.y1);
  const z = peldano.fuera + (dentro - peldano.fuera) * (CARRIL.fondo[0] + (CARRIL.fondo[1] - CARRIL.fondo[0]) * r3);
  if (vaiven < 0.05 || tocaAlgo(estorbos, cara, u, y, z, radio, vaiven)) return undefined;
  const u0 = libreHasta(estorbos, cara, u, y, z, radio, vaiven, -1, limites[0], alcance);
  const u1 = libreHasta(estorbos, cara, u, y, z, radio, vaiven, 1, limites[1], alcance);
  if (u1 - u0 < minimo) return undefined;
  return { u, u0, u1, y, z, vaiven };
}

/**
 * Para cada animal, el peldaño donde va: uno por franja de altura (para que
 * no se amontonen) y, si no cabe encima o su hueco es corto, el de al lado.
 * Se queda con el hueco más largo de los `intentos` probados que llegue a
 * `bueno` m; si ninguno, con el más largo que llegue a `minimo`.
 */
export function elegirCarril(peldanos: readonly Estorbo[], franja: number, estorbos: readonly Estorbo[], cara: Cara, radio: number, azar: () => number, opciones: { minimo: number; bueno: number; intentos?: number; limites?: readonly [number, number]; alcance?: number }): Carril | undefined {
  const intentos = opciones.intentos ?? 6;
  let mejor: Carril | undefined;
  for (let k = 0; k < intentos && peldanos.length > 0; k++) {
    const p = peldanos[(franja + k) % peldanos.length]!;
    const c = carrilSobre(p, estorbos, cara, radio, azar, opciones.minimo, opciones.limites, opciones.alcance);
    if (!c) continue;
    if (!mejor || c.u1 - c.u0 > mejor.u1 - mejor.u0) mejor = c;
    if (mejor.u1 - mejor.u0 >= opciones.bueno) break;
  }
  return mejor;
}

/** Ida y vuelta de `u0` a `u1` a `rapidez` m/s: dónde está en `tiempo` y hacia qué lado va. */
export function idaYVuelta(u0: number, u1: number, fase: number, rapidez: number, tiempo: number): { u: number; sentido: 1 | -1 } {
  const largo = Math.max(u1 - u0, 1e-6);
  const vuelta = 2 * largo;
  const p = (((fase * vuelta + rapidez * tiempo) % vuelta) + vuelta) % vuelta;
  return p < largo ? { u: u0 + p, sentido: 1 } : { u: u1 - (p - largo), sentido: -1 };
}
