/*
 * LOS ANIMALES QUE VUELAN ESQUIVAN (decisión 086; Gabi: «que los animales no
 * los atraviesen sino que los esquiven, para que quede real»). Las águilas,
 * los gallos, los cuervos y los murciélagos de la cueva van de lado a lado
 * por delante de la cara que se sube, a su distancia de ella; los salientes
 * y las plataformas salen más que eso y los atravesaban. Ahora, al llegar a
 * uno, se abren hacia fuera poco a poco, lo rodean por delante y vuelven.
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
