/*
 * Los COFRES con monedas (decisión 142; idea I19 de Gabi): uno o dos abiertos
 * en cada pantalla, APARTADOS DEL CAMINO, con 15-25 monedas cada uno. Al
 * acercarse se cogen todas de golpe y van a la cartera, como las monedas
 * sueltas (decisión 109): valen en todos los modos, cada uno coge los suyos y
 * no viajan por la red.
 *
 * - En la CUEVA son los que ya había en los descansillos (decisión 088).
 * - En las demás, en los DESCANSOS de la subida (las terrazas, los miradores,
 *   lo alto), contra la pared si la hay y a más de 8 m de por donde se sube.
 *   Ninguno abajo, en la salida: se cogerían empezando una y otra vez.
 *
 * Chocan y se pisan, como todo (decisión 083). Dónde van lo decide la semilla:
 * en la misma torre, todos ven los mismos. LÓGICA PURA, con pruebas.
 */
import { CONFIG } from '../config.ts';
import type { Suelo } from '../jugador/control.ts';
import { adornosDelSuelo, cajasDeCofre, type Cofre } from './adornosCueva.ts';
import { crearAzar, derivarSemilla } from './azar.ts';
import { posicionCamello } from './camellos.ts';
import { posicionCanguro } from './canguros.ts';
import { PORTAL_MACHU_PICCHU } from './marrakech.ts';
import { aMundoMarrakech } from './marrakechMarco.ts';
import { posicionMono } from './monos.ts';
import { PORTAL_RUSIA } from './machuPicchu.ts';
import { aMundoMachuPicchu } from './machuPicchuMarco.ts';
import { posicionLlama } from './llamas.ts';
import { PORTAL_GRECIA } from './rusia.ts';
import { aMundoRusia } from './rusiaMarco.ts';
import { PORTAL_CHINA } from './grecia.ts';
import { aMundoGrecia } from './greciaMarco.ts';
import { PORTAL_INDIA } from './china.ts';
import { PORTAL_MEXICO } from './india.ts';
import { PORTAL_CANADA } from './mexico.ts';
import { aMundoChina } from './chinaMarco.ts';
import { aMundoIndia } from './indiaMarco.ts';
import { aMundoMexico } from './mexicoMarco.ts';
import { posicionZorro } from './zorros.ts';
import { posicionPanda } from './pandas.ts';
import { posicionJaguar } from './jaguares.ts';
import { posicionGato } from './gatos.ts';
import type { Limite } from './ladera.ts';
import type { Mundo } from './mundo.ts';
import { fueraDeObstaculos, grosorObstaculos, sueloObstaculos, type Obstaculos } from './obstaculos.ts';
import type { Pantalla } from './pantallas.ts';
import { posicionRata } from './ratas.ts';
import { recorrerAndando, sueloLibre } from './sello.ts';
import { avionetaEnCima } from './vuelo.ts';
import { aMundoMadrid } from './madrid.ts';
import { PORTAL } from './puerta.ts';
import { aMundoParis } from './paris.ts';
import { PORTAL_LONDRES } from './eiffel.ts';
import { aMundoLondres } from './londresMarco.ts';
import { PORTAL_NUEVA_YORK } from './londres.ts';
import { aMundoNuevaYork } from './nuevaYorkMarco.ts';
import { PORTAL_ROMA } from './nuevaYork.ts';
import { aMundoRoma } from './romaMarco.ts';
import { PORTAL_EL_CAIRO } from './roma.ts';
import { aMundoElCairo } from './elCairoMarco.ts';
import { PORTAL_TOKIO } from './elCairo.ts';
import { aMundoTokio } from './tokioMarco.ts';
import { PORTAL_RIO } from './tokio.ts';
import { aMundoRio } from './rioMarco.ts';
import { PORTAL_SIDNEY } from './rio.ts';
import { aMundoSidney } from './sidneyMarco.ts';
import { PORTAL_MARRAKECH } from './sidney.ts';

export const COFRES = {
  /** Lo que lleva cada uno (monedas). */
  min: 15,
  max: 25,
  /** A qué distancia (en horizontal) y con cuánta diferencia de altura se cogen (m). */
  radio: 1.5,
  alto: 1.4,
  /** Lo lejos que quedan de por donde se sube (m) y hasta dónde se busca desde el descanso. */
  apartado: 8,
  alcance: 16,
  /** Un descanso es un sitio con al menos estas casillas de 1 m; y a más de esta altura de la salida (m). */
  casillas: 40,
  sobreLaSalida: 8,
  /** Lejos de los fragmentos y de por donde corren los animales (m). */
  deFragmentos: 2.5,
  deAnimales: 1.4,
  /** Lejos de la rampa de los Portales y de la avioneta de la cima (m): no estorban al irse. */
  deSalidas: 5,
  deAvioneta: 11,
} as const;

export interface CofreDeMonedas extends Cofre {
  /** pantalla × 10 + orden: único en la torre. */
  id: number;
  pantalla: number;
  monedas: number;
}

/** El Portal de salida de cada ciudad y su marco: delante de él no va ningún cofre. */
const PORTALES: Readonly<Record<number, readonly [(x: number, z: number) => { x: number; z: number }, { x: number; z: number }]>> = {
  4: [aMundoMadrid, PORTAL],
  5: [aMundoParis, PORTAL_LONDRES],
  6: [aMundoLondres, PORTAL_NUEVA_YORK],
  7: [aMundoNuevaYork, PORTAL_ROMA],
  8: [aMundoRoma, PORTAL_EL_CAIRO],
  9: [aMundoElCairo, PORTAL_TOKIO],
  10: [aMundoTokio, PORTAL_RIO],
  11: [aMundoRio, PORTAL_SIDNEY],
  12: [aMundoSidney, PORTAL_MARRAKECH],
  13: [aMundoMarrakech, PORTAL_MACHU_PICCHU],
  14: [aMundoMachuPicchu, PORTAL_RUSIA],
  15: [aMundoRusia, PORTAL_GRECIA],
  16: [aMundoGrecia, PORTAL_CHINA],
  17: [aMundoChina, PORTAL_INDIA],
  18: [aMundoIndia, PORTAL_MEXICO],
  19: [aMundoMexico, PORTAL_CANADA],
};

type Punto = { x: number; y: number; z: number };
const { radio: CUERPO } = CONFIG.escalador;
/** Las ocho direcciones en las que se mira si hay una pared al lado. */
const DIRECCIONES = Array.from({ length: 8 }, (_, i) => ({ x: Math.cos((i * Math.PI) / 4), z: Math.sin((i * Math.PI) / 4) }));

/** De (x, z) al trozo recto de `a` a `b`, en planta (m). */
function aTrozo(x: number, z: number, a: Punto, b: Punto): number {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const l2 = dx * dx + dz * dz;
  const t = l2 > 0 ? Math.min(Math.max(((x - a.x) * dx + (z - a.z) * dz) / l2, 0), 1) : 0;
  return Math.hypot(a.x + dx * t - x, a.z + dz * t - z);
}

/** Por dónde pasan los animales del suelo a la altura `y` (una vuelta de cada uno, a trocitos). */
function pasosDeAnimales(m: Mundo, y: number): Punto[] {
  const { ratas, gatos, camellos, canguros, monos, llamas, zorros, pandas, jaguares } = m.peligros;
  const pasos: Punto[] = [];
  for (const [lista, posicion] of [
    [ratas, posicionRata],
    [gatos, posicionGato],
    [camellos, posicionCamello],
    [canguros, posicionCanguro],
    [monos, posicionMono],
    [llamas, posicionLlama],
    [zorros, posicionZorro],
    [pandas, posicionPanda],
    [jaguares, posicionJaguar],
  ] as const) {
    for (const a of lista) if (Math.abs(a.y - y) < 1) for (let t = 0; t < 40; t += 0.25) pasos.push((posicion as (a: unknown, t: number) => Punto)(a, t));
  }
  return pasos;
}

/** Lo que hay que dejar libre arriba: la rampa del Portal con 6 m por delante, o la avioneta de la cima. */
function estorbaLaSalida(m: Mundo, p: Pantalla, x: number, z: number): boolean {
  if (p.transicion === 'avioneta') {
    const a = avionetaEnCima(m.ladera);
    return Math.hypot(a.x - x, a.z - z) < COFRES.deAvioneta;
  }
  const portal = PORTALES[p.indice];
  if (!portal) return false;
  const [aMundo, q] = portal;
  const punta = (dz: number) => ({ ...aMundo(q.x, q.z + dz), y: 0 });
  return aTrozo(x, z, punta(3), punta(-PORTAL.rampa.largo - 6)) < COFRES.deSalidas;
}

/** Un sitio para un cofre en el descanso `d` de la pantalla, o null si no hay. */
function sitioEn(m: Mundo, p: Pantalla, d: Punto, azar: () => number): Cofre | null {
  // De un vistazo: si a 4 m no sigue el suelo por ningún lado, es un saliente y no un descanso.
  if (!DIRECCIONES.some((n) => Math.abs(m.suelo(d.x + n.x * 4, d.z + n.z * 4, d.y + 0.6) - d.y) < 0.6)) return null;
  const r = recorrerAndando(d, d.y, m.suelo, m.limite, COFRES.alcance);
  const llanas = r.casillas.filter((c) => Math.abs(c.y - d.y) < 0.6);
  if (llanas.length < COFRES.casillas) return null;
  // Por donde se sube: del último saliente de antes al primero de después (o, arriba del todo, a la meta).
  const antes = p.apoyos.filter((a) => a.y < d.y - 0.3).at(-1) ?? d;
  const despues = p.apoyos.find((a) => a.y > d.y + 0.3) ?? p.puntoDeMeta;
  const animales = pasosDeAnimales(m, d.y);
  const libre = (x: number, z: number, y: number) => m.limite({ x, z }, y + 0.05) === null;
  const llano = (x: number, z: number, y: number) => Math.abs(m.suelo(x, z, y + 0.4) - y) < 0.2;

  const conPared: Cofre[] = [];
  const sinPared: Cofre[] = [];
  for (const c of llanas) {
    if (aTrozo(c.x, c.z, antes, despues) < COFRES.apartado || Math.hypot(c.x - p.puntoDeMeta.x, c.z - p.puntoDeMeta.z) < 3) continue;
    // La pared de al lado, si la hay: el cofre se le arrima, de espaldas a ella.
    const pared = DIRECCIONES.filter((n) => !libre(c.x + n.x, c.z + n.z, c.y)).reduce((s, n) => ({ x: s.x + n.x, z: s.z + n.z }), { x: 0, z: 0 });
    const l = Math.hypot(pared.x, pared.z);
    let { x, z } = c;
    let frente = { x: d.x - x, z: d.z - z };
    if (l > 0.5) {
      const n = { x: pared.x / l, z: pared.z / l };
      for (let k = 0; k < 20 && libre(x + n.x * 0.05, z + n.z * 0.05, c.y); k++) {
        x += n.x * 0.05;
        z += n.z * 0.05;
      }
      frente = { x: -n.x, z: -n.z };
    }
    const f = Math.hypot(frente.x, frente.z) || 1;
    const ux = frente.x / f;
    const uz = frente.z / f;
    // Que quepa entero en lo llano (a los lados y delante) y que se pueda pasar por delante (no corta un pasillo).
    const cabe = [-0.6, 0, 0.6].every((u) => [0, 0.5].every((v) => llano(x + uz * u + ux * v, z - ux * u + uz * v, c.y))) && llano(x + ux * 1.3, z + uz * 1.3, c.y) && libre(x + ux * (0.45 + CUERPO), z + uz * (0.45 + CUERPO), c.y) && sueloLibre(x + ux * 1.4, z + uz * 1.4, c.y, m.suelo, m.limite) !== null;
    if (!cabe) continue;
    // Ni al lado de un borde por el que se pueda trepar: al subir, se metería uno en el cofre.
    if (DIRECCIONES.some((n) => libre(x + n.x * 1.3, z + n.z * 1.3, c.y) && !llano(x + n.x * 1.3, z + n.z * 1.3, c.y))) continue;
    if (d.y >= p.meta - 0.5 && estorbaLaSalida(m, p, x, z)) continue;
    if (m.peligros.fragmentos.some((q) => Math.hypot(q.x - x, q.y - c.y, q.z - z) < COFRES.deFragmentos)) continue;
    if (animales.some((q) => Math.hypot(q.x - x, q.z - z) < COFRES.deAnimales)) continue;
    (l > 0.5 ? conPared : sinPared).push({ x, z, y: c.y, giro: Math.atan2(ux, uz) });
  }
  const sitios = conPared.length > 0 ? conPared : sinPared;
  return sitios[Math.floor(azar() * sitios.length)] ?? null;
}

/** Los cofres de la torre: uno o dos por pantalla. */
export function generarCofres(m: Mundo, pantallas: readonly Pantalla[]): CofreDeMonedas[] {
  return pantallas.flatMap((p) => {
    const azar = crearAzar(derivarSemilla(m.semilla, 9000 + p.indice));
    let sitios: Cofre[] = p.indice === 0 ? adornosDelSuelo(m.tramos[0]!).cofres : [];
    if (sitios.length === 0) {
      const cuantos = azar() < 0.5 ? 1 : 2;
      // Los descansos, sin orden: el primero con sitio y, si toca, otro más.
      const quedan = [...p.apoyos.filter((a) => a.y > p.base + COFRES.sobreLaSalida && a.y < p.meta - 0.3), p.puntoDeMeta];
      sitios = [];
      while (quedan.length > 0 && sitios.length < cuantos) {
        const s = sitioEn(m, p, quedan.splice(Math.floor(azar() * quedan.length), 1)[0]!, azar);
        if (s) sitios.push(s);
      }
      sitios.sort((a, b) => a.y - b.y);
    }
    return sitios.map((s, k) => ({ ...s, id: p.indice * 10 + k, pantalla: p.indice, monedas: COFRES.min + Math.floor(azar() * (COFRES.max - COFRES.min + 1)) }));
  });
}

/** Lo que chocan los cofres, para añadirlo al mundo (los de la cueva ya están en él, con las estalagmitas). */
export function choquesDeCofres(cofres: readonly CofreDeMonedas[]) {
  const o: Obstaculos = { cajas: cofres.filter((c) => c.pantalla > 0).flatMap((c) => cajasDeCofre(c)), postes: [] };
  return {
    suelo: (x: number, z: number, techo: number) => sueloObstaculos(o, x, z, techo),
    grosor: (x: number, z: number, arriba: number) => grosorObstaculos(o, x, z, arriba),
    limite: ((p, y) => fueraDeObstaculos(o, p, y)) as Limite,
  };
}

/** El suelo y el límite del mundo, con los cofres puestos (para las pruebas). */
export function conCofres(m: Mundo, cofres: readonly CofreDeMonedas[]): { suelo: Suelo; limite: Limite } {
  const k = choquesDeCofres(cofres);
  return {
    suelo: Object.assign((x: number, z: number, techo: number) => Math.max(m.suelo(x, z, techo), k.suelo(x, z, techo)), m.suelo, {
      grosor: (x: number, z: number, arriba: number) => k.grosor(x, z, arriba) || (m.suelo.grosor?.(x, z, arriba) ?? 0),
    }),
    limite: (p, y, a) => {
      const c = k.limite(p, y, a);
      return m.limite(p, y, a) ?? c;
    },
  };
}

/** Los cofres que se cogen ahora (con los pies en `pies`) y no estaban ya en `cogidos` (los apunta ahí). */
export function cogerCofres(cofres: readonly CofreDeMonedas[], cogidos: Set<number>, pies: Punto): CofreDeMonedas[] {
  const nuevos = cofres.filter((c) => !cogidos.has(c.id) && Math.abs(c.y - pies.y) < COFRES.alto && Math.hypot(c.x - pies.x, c.z - pies.z) < COFRES.radio);
  for (const c of nuevos) cogidos.add(c.id);
  return nuevos;
}
