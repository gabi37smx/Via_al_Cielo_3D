/*
 * Los «RAT PENATS» del Palau de les Arts (decisión 054): los murciélagos de
 * Valencia (en el 2D, 16, que quitan 10). Gabi: «volando entre los salientes
 * del Palau, pero sin atravesar los salientes, para que sea realista».
 * LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * Cada uno vuela de lado a lado, en línea recta, a la altura del cuerpo
 * justo encima de un saliente (por donde pasa quien sube) y subiendo y
 * bajando un poco. Su recorrido se recorta para que, con su vaivén y su
 * tamaño, no toque ningún otro saliente ni se meta en la cáscara: va y
 * vuelve por el hueco libre. Como los de la cueva, salen solo de la semilla
 * y del tiempo: en una sala todos los ven igual, y también tocan a los
 * rivales del ordenador.
 */
import { crearAzar, derivarSemilla, entre } from './azar.ts';
import { SUELO_PALAU, zCara, zInterior, type Palau, type SalientePalau } from './palau.ts';
import type { Murcielago } from './partida.ts';
import { aMundoValencia } from './valencia.ts';

export const RAT_PENAT = {
  /** Cuántos (el 2D tenía 16). */
  cantidad: 16,
  /** Lo que ocupa uno con las alas (m): de ahí la distancia que guarda a los salientes. */
  radio: 0.45,
  /** Lo más que se aleja a cada lado del saliente donde empieza (m), y lo mínimo de recorrido para valer. */
  alcance: 9,
  recorridoMinimo: 3,
  /** Rapidez de lado (m/s). */
  rapidez: [2, 3.5] as const,
} as const;

/** ¿Choca un murciélago en (x, y, z) del marco de Valencia, con su vaivén, con este saliente? */
function tocaSaliente(t: SalientePalau, x: number, y: number, vaiven: number, z: number): boolean {
  const r = RAT_PENAT.radio;
  const dentro = zInterior(t);
  const enZ = z <= dentro + r && z >= dentro - t.fondo - r;
  const enY = y + vaiven + r >= t.y - t.grosor && y - vaiven - r <= t.y;
  const enX = Math.abs(x - t.u) <= t.ancho / 2 + r;
  return enZ && enY && enX;
}

/** ¿Se mete en la cáscara del Palau? (la cara está en z = −zCara; fuera es más negativo) */
function dentroDeLaCascara(x: number, y: number, vaiven: number, z: number): boolean {
  const r = RAT_PENAT.radio;
  for (const h of [y - vaiven, y + vaiven]) if (z + r > -zCara(x, h - SUELO_PALAU)) return true;
  return false;
}

/** Hasta dónde puede ir de lado (desde `x0`, en el sentido `paso`) sin tocar nada. */
function libreHasta(p: Palau, x0: number, y: number, vaiven: number, z: number, sentido: 1 | -1): number {
  const cerca = p.salientes.filter((t) => Math.abs(t.y - y) < 6);
  let x = x0;
  for (let d = 0; d <= RAT_PENAT.alcance; d += 0.25) {
    const xx = x0 + sentido * d;
    if (dentroDeLaCascara(xx, y, vaiven, z) || cerca.some((t) => tocaSaliente(t, xx, y, vaiven, z))) break;
    x = xx;
  }
  return x;
}

/**
 * Los rat penats del Palau: repartidos a lo alto de la subida, cada uno
 * encima de un saliente y en su hueco libre. Coordenadas del mundo.
 */
export function generarRatPenats(semilla: number, p: Palau, cantidad: number = RAT_PENAT.cantidad): Murcielago[] {
  const azar = crearAzar(derivarSemilla(semilla, 2000 + p.indice));
  // Ni en los primeros metros (el zócalo, tranquilo) ni junto al mirador de arriba.
  const salientes = p.salientes.filter((s) => s.y > p.base + 10 && s.y < p.rellano - 8 && s.tipo !== 'descansillo');
  const murcielagos: Murcielago[] = [];
  for (let i = 0; i < cantidad && salientes.length > 0; i++) {
    // Uno por franja de altura, para que no se amontonen; si su hueco es muy corto, se prueba con el de al lado.
    const desde = Math.floor((salientes.length * i) / cantidad);
    for (let intento = 0; intento < 6; intento++) {
      const s = salientes[(desde + intento) % salientes.length]!;
      const y = s.y + entre(azar, 0.85, 1.3);
      const vaiven = entre(azar, 0.12, Math.min(0.3, y - s.y - RAT_PENAT.radio - 0.1));
      const z = zInterior(s) - s.fondo * entre(azar, 0.35, 0.65);
      if (dentroDeLaCascara(s.u, y, vaiven, z) || p.salientes.some((t) => tocaSaliente(t, s.u, y, vaiven, z))) continue;
      const x0 = libreHasta(p, s.u, y, vaiven, z, -1);
      const x1 = libreHasta(p, s.u, y, vaiven, z, 1);
      if (x1 - x0 < RAT_PENAT.recorridoMinimo) continue;
      const a = aMundoValencia(x0, z);
      const b = aMundoValencia(x1, z);
      murcielagos.push({
        id: p.indice * 100 + i,
        y,
        radio: 0,
        fase: azar() * Math.PI * 2,
        velocidad: entre(azar, RAT_PENAT.rapidez[0], RAT_PENAT.rapidez[1]),
        vaiven,
        recta: { x0: a.x, x1: b.x, z: a.z },
      });
      break;
    }
  }
  return murcielagos;
}
