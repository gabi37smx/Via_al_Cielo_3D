/*
 * Los PAVOS REALES de la India (decisión 152; el pavo real es su ave nacional).
 * LÓGICA PURA: sin Three.js, sin DOM y sin red.
 *
 * Están posados en sus repisas, a los lados de la subida. Cuando pasas cerca,
 * uno GRITA y ABRE LA COLA en abanico (el aviso, un segundo entero) y se lanza
 * en un vuelo corto a por ti: más despacio que un búho, pero con la cola
 * abierta ocupa más. Al principio te sigue; luego ya no tuerce. −20. El vuelo
 * es el mismo de los búhos (buhos.ts), con sus números y en esta subida.
 */
import { type Aire, type Buho, type ComoPica, type SitioPicado } from './buhos.ts';
import { PARADAS_INDIA, SUELO_INDIA, aLocalIndia, aMundoIndia, caraHawa, parteHawaEn, zCaraSalienteHawa, MIRADOR, MIRADORES, type HawaMahal } from './india.ts';

export const PAVOS = {
  /** Vida que quita. */
  danio: 20,
  vista: 10,
  desnivel: 4.5,
  /** Lo que tarda en abrir la cola (s): el aviso. */
  aviso: 1,
  rapidez: 10,
  vuelta: 5,
  sigue: 0.55,
  radio: 0.4,
  golpea: 0.85,
  espera: 2.4,
  descansa: 7,
  alto: 0.6,
} as const satisfies ComoPica & { danio: number };

export type Pavo = Buho;

/** Por dónde se lanzan: el Hawa Mahal. */
export const EN_LA_INDIA: SitioPicado = { como: PAVOS, suelo: SUELO_INDIA, paradas: PARADAS_INDIA, pared: (y) => aMundoIndia(0, caraHawa(y).z).z, parte: (y) => parteHawaEn(y - SUELO_INDIA) };

/** Los pavos: uno en cada repisa. */
export function generarPavos(t: HawaMahal): Pavo[] {
  return t.repisas.map((r, i) => {
    const w = aMundoIndia(r.x, r.z - 0.42);
    return { id: t.indice * 100 + i, x: w.x, y: r.y, z: w.z, lado: r.x > 0 ? 1 : -1 };
  });
}

/** ¿Puede estar ahí un pavo volando (mundo)? Ni dentro de la pared ni tocando un saliente o un mirador (con su tamaño). */
export function aireDelHawa(t: HawaMahal): Aire {
  const r = PAVOS.radio;
  return (x, y, z) => {
    const l = aLocalIndia(x, z);
    if (l.z + r > caraHawa(y).z || l.z + r > caraHawa(y - r).z) return false;
    const h = y - SUELO_INDIA;
    if (Math.abs(l.x) > 14 && MIRADORES.some((m) => Math.abs(l.x - m.x) < MIRADOR.medio + r && h + r > m.h && h - r < m.h + MIRADOR.alto + MIRADOR.cupula && l.z + r > m.z - MIRADOR.sale)) return false;
    return t.salientes.every((s) => {
      if (Math.abs(l.x - s.u) >= s.ancho / 2 + r || y - r >= s.y || y + r <= s.y - s.grosor) return true;
      return l.z + r <= zCaraSalienteHawa(s) - s.fondo;
    });
  };
}
