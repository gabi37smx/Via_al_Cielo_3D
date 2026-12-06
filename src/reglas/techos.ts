/*
 * LOS TECHOS DE LA SUBIDA (decisión 085). Los salientes chocan con la
 * cabeza (decisión 084): un saliente encima de otro, demasiado cerca, tapa
 * el salto y deja al escalador atascado. Esto revisa una subida entera, en
 * planta (cada saliente como un rectángulo con su cara de arriba y su
 * grosor), y dice qué salientes tapan el salto de cuál. Sirve para las
 * pruebas de cada pantalla y para diseñar las nuevas: una subida está bien
 * si `techosQueTapan` no devuelve nada. LÓGICA PURA.
 */
import { CONFIG } from '../config.ts';
import { ASOMA_BAJO_PARADA, CARA_DE_ABAJO_MAX } from './torre.ts';

const C = CONFIG.escalador;

/** Un saliente visto desde arriba: su rectángulo en planta (en el marco que sea) y sus alturas. */
export interface Losa {
  u0: number;
  u1: number;
  z0: number;
  z1: number;
  /** La cara de arriba (donde se pisa). */
  y: number;
  grosor: number;
  /** ¿Es una parada (el rellano, una plataforma, un balcón…; decisión 088)? Al final de su trozo. */
  parada?: boolean;
}

/** Una parada (decisión 088) en planta: su rectángulo (x → u), su cara de arriba y lo grueso que es. */
export function paradaEnPlanta(r: { x0: number; x1: number; z0: number; z1: number }, y: number, grosor: number): Losa {
  return { u0: r.x0, u1: r.x1, z0: r.z0, z1: r.z1, y, grosor, parada: true };
}

/** Lo grueso de la parada con la cara de arriba en `arriba` que haya en (x, z) (en su marco); 0 si ninguna. */
export function grosorEnParadas(paradas: readonly Losa[], x: number, z: number, arriba: number): number {
  for (const p of paradas) if (Math.abs(p.y - arriba) < 1e-6 && x >= p.u0 && x <= p.u1 && z >= p.z0 && z <= p.z1) return p.grosor;
  return 0;
}

/** Un saliente (`techo`) que tapa el salto desde otro (`desde`): cuánto queda libre y cuánto haría falta (m). */
export interface Tapon {
  desde: number;
  techo: number;
  libre: number;
  falta: number;
}

/**
 * Lo que tiene que quedar libre por encima de un saliente para saltar desde
 * él a uno que está `subida` m más arriba: el cuerpo entero, la subida y un
 * margen (los pies tienen que pasar por encima del borde del siguiente).
 */
export function libreParaSaltar(subida: number): number {
  return C.alto + Math.max(subida, 0) + 0.3;
}

/** ¿Se solapan en planta, con `m` de margen? (`vuelta`: en el pozo, u da la vuelta cada tantos metros) */
function solapan(a: Losa, b: Losa, m: number, vuelta?: number): boolean {
  if (!(a.z0 < b.z1 + m && b.z0 < a.z1 + m)) return false;
  const desplazamientos = vuelta ? [-vuelta, 0, vuelta] : [0];
  return desplazamientos.some((d) => a.u0 < b.u1 + d + m && b.u0 + d < a.u1 + m);
}

/** Lo que asoma `a` por fuera de `b` (m), por el lado que más asome (el de delante o los de los lados). */
function asoma(a: Losa, b: Losa): number {
  return Math.max(b.z0 - a.z0, b.u0 - a.u0, a.u1 - b.u1);
}

/**
 * Los salientes que tapan el salto de otro, en una subida en orden (de abajo
 * arriba; desde cada uno se salta al siguiente; desde el último, `subidaFinal`
 * m hasta la parada de encima). Vacío: se sube sin darse con la cabeza.
 */
export function techosQueTapan(losas: readonly Losa[], subidaFinal = 3, vuelta?: number): Tapon[] {
  const tapones: Tapon[] = [];
  losas.forEach((a, i) => {
    const subida = i + 1 < losas.length ? losas[i + 1]!.y - a.y : subidaFinal;
    const falta = libreParaSaltar(subida);
    losas.forEach((b, k) => {
      // El siguiente (al que se salta) solo si está encima de verdad: a su lado, su canto frena y se sube igual.
      // Los demás, con el cuerpo de margen (el borde del cuerpo también se da con ellos).
      if (k === i || b.y <= a.y || !solapan(a, b, k === i + 1 ? -0.01 : C.radio, vuelta)) return;
      // A la parada se sube por fuera (decisión 088): basta con que el saliente asome lo suyo por delante.
      if (k === i + 1 && b.parada && asoma(a, b) >= ASOMA_BAJO_PARADA - 1e-6) return;
      const libre = b.y - b.grosor - a.y;
      if (libre < falta) tapones.push({ desde: i, techo: k, libre, falta });
    });
  });
  return tapones;
}

/** Un saliente (`a`, el índice en la subida) bajo el que se cabe desde el anterior: su cara de abajo, `debajo` m por encima. */
export interface Hueco {
  a: number;
  debajo: number;
}

/**
 * Los salientes bajo los que se CABE saltando desde el anterior (decisión
 * 117): su cara de abajo queda a más de CARA_DE_ABAJO_MAX m de donde se
 * salta. Desde el borde, con la tecla de avanzar, el cuerpo se mete debajo y
 * se da con la cabeza: ni sube ni se agarra. Las paradas no cuentan (se
 * llega a ellas por encima de su borde, decisión 088). Una subida está bien
 * si no devuelve nada.
 */
export function salientesBajoLosQueSeCabe(losas: readonly Losa[]): Hueco[] {
  const hay: Hueco[] = [];
  for (let k = 1; k < losas.length; k++) {
    const antes = losas[k - 1]!;
    const s = losas[k]!;
    if (s.parada || s.y <= antes.y) continue;
    const debajo = s.y - s.grosor - antes.y;
    if (debajo > CARA_DE_ABAJO_MAX + 1e-9) hay.push({ a: k, debajo });
  }
  return hay;
}

