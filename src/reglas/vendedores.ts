/*
 * LOS VENDEDORES de La Expedición (Fase 3; decisión 114; idea I13 de Gabi:
 * «el que vende la comida típica de cada ciudad»). En cada ciudad, a unos
 * pasos de donde se llega, un PNJ (personaje no jugador) con su puesto vende
 * lo típico de allí: horchata con fartons en Valencia, bocadillo de
 * calamares en Madrid, una crêpe en París, fish and chips en Londres, un
 * perrito caliente en Nueva York, una porción de pizza en Roma, falafel en
 * El Cairo, dango en Tokio, açaí en Río, meat pie en Sídney, tajín en Marrakech, picarones en Machu Picchu, blinis en Rusia, gyros en Grecia, baozi en China, samosas en la India y tacos de cochinita en México. Cuesta monedas (las de la cartera, decisión 109) y da vida.
 *
 * Es una AYUDA: solo en La Expedición (Gabi: las ayudas, solo ahí). En la
 * cueva, la grieta y la montaña no hay nadie que venda.
 *
 * El puesto (el vendedor y su mostrador, con el toldo) choca: no se
 * atraviesa ni se sube encima. Dónde va cada uno se ha buscado con un
 * recorrido andando desde la llegada: a un lado del camino hacia la torre,
 * sin tapar ningún escondite de las piezas (decisión 111). LÓGICA PURA, con
 * pruebas en vendedores.test.ts.
 */
import { CONFIG } from '../config.ts';
import { llegadaPortalElCairo } from './elCairo.ts';
import { aMundoElCairo } from './elCairoMarco.ts';
import { llegadaPortalTokio } from './tokio.ts';
import { aMundoTokio } from './tokioMarco.ts';
import { llegadaPortalRio } from './rio.ts';
import { aMundoRio } from './rioMarco.ts';
import { llegadaPortalMarrakech } from './marrakech.ts';
import { aMundoMarrakech } from './marrakechMarco.ts';
import { llegadaPortalMachuPicchu } from './machuPicchu.ts';
import { aMundoMachuPicchu } from './machuPicchuMarco.ts';
import { llegadaPortalRusia } from './rusia.ts';
import { aMundoRusia } from './rusiaMarco.ts';
import { llegadaPortalGrecia } from './grecia.ts';
import { aMundoChina, llegadaPortalChina } from './china.ts';
import { aMundoIndia, llegadaPortalIndia } from './india.ts';
import { aMundoMexico, llegadaPortalMexico } from './mexico.ts';
import { aMundoGrecia } from './greciaMarco.ts';
import { llegadaPortalSidney } from './sidney.ts';
import { aMundoSidney } from './sidneyMarco.ts';
import { llegadaPortalLondres } from './londres.ts';
import { aMundoLondres } from './londresMarco.ts';
import { aMundoMadrid, HUECO_ESCALERA } from './madrid.ts';
import { llegadaPortalNuevaYork } from './nuevaYork.ts';
import { aMundoNuevaYork } from './nuevaYorkMarco.ts';
import { aMundoParis } from './paris.ts';
import { llegadaPortalParis } from './portalParis.ts';
import { llegadaPortalRoma } from './roma.ts';
import { aMundoRoma } from './romaMarco.ts';
import { aMundoValencia, ESTANQUES } from './valencia.ts';

export type Comida = 'horchata' | 'calamares' | 'crepe' | 'fishchips' | 'perrito' | 'pizza' | 'falafel' | 'dango' | 'acai' | 'meatpie' | 'tajin' | 'picarones' | 'blinis' | 'gyros' | 'baozi' | 'samosa' | 'cochinita';

export const VENDEDORES = {
  /** Lo que cuesta cada comida (monedas: hay unas 20 por pantalla) y la vida que da. */
  precio: 10,
  vida: 30,
  /** A menos de esto del vendedor (m, en horizontal, a su altura) se le puede comprar; más lejos que `lejos`, vuelve a saludar. */
  cerca: 2.8,
  lejos: 6,
  /** Lo que tarda entre una compra y la siguiente (s): que no se gaste todo de un toque largo. */
  espera: 1,
  /** El puesto, en el marco del vendedor (él en el origen, mirando a +z): de `atras` a `delante` y `ancho` de lado a lado (m). */
  puesto: { atras: -0.5, delante: 1.35, ancho: 2.2 },
  /** El mostrador: dónde empieza delante del vendedor, su fondo y su alto (m); y lo alto del toldo. */
  mostrador: { desde: 0.6, fondo: 0.7, alto: 1.05 },
  toldo: 2.9,
  /** El vendedor, subido a un taburete (m): que se le vea bien la cara por encima del mostrador (Gabi). */
  taburete: 0.45,
} as const;

export interface Vendedor {
  /** La pantalla (3 = Valencia … 9 = El Cairo). */
  pantalla: number;
  comida: Comida;
  /** Dónde está de pie (en el mundo) y hacia dónde mira (rad, 0 = +z): hacia donde se llega. */
  x: number;
  y: number;
  z: number;
  orientacion: number;
}

type AMundo = (x: number, z: number) => { x: number; z: number };

/**
 * Cada ciudad: su comida, su marco, dónde va el vendedor (local) y hacia dónde mira (local): hacia donde se
 * llega o, en Valencia, al paseo entre los dos estanques que lleva al Hemisfèric (Gabi: «entre los dos lagos,
 * no tan cerca del avión»), a la orilla del de la derecha.
 */
const SITIOS: Record<number, { comida: Comida; aMundo: AMundo; x: number; z: number; mira: { x: number; z: number } }> = {
  3: { comida: 'horchata', aMundo: aMundoValencia, x: -62, z: ESTANQUES[1]!.z0 - 2, mira: { x: -62, z: 0 } },
  4: { comida: 'calamares', aMundo: aMundoMadrid, x: 3.5, z: -170.4, mira: { x: 0, z: HUECO_ESCALERA.z1 + 1.5 } },
  5: { comida: 'crepe', aMundo: aMundoParis, x: -6.1, z: -158.6, mira: llegadaPortalParis() },
  6: { comida: 'fishchips', aMundo: aMundoLondres, x: 6.1, z: -103.5, mira: llegadaPortalLondres() },
  7: { comida: 'perrito', aMundo: aMundoNuevaYork, x: -5.2, z: -109, mira: llegadaPortalNuevaYork() },
  8: { comida: 'pizza', aMundo: aMundoRoma, x: 6.1, z: -273.6, mira: llegadaPortalRoma() },
  9: { comida: 'falafel', aMundo: aMundoElCairo, x: -4.9, z: -282.1, mira: llegadaPortalElCairo() },
  10: { comida: 'dango', aMundo: aMundoTokio, x: -5.6, z: -151, mira: llegadaPortalTokio() },
  11: { comida: 'acai', aMundo: aMundoRio, x: 5.8, z: -176, mira: llegadaPortalRio() },
  12: { comida: 'meatpie', aMundo: aMundoSidney, x: 5.8, z: -190, mira: llegadaPortalSidney() },
  13: { comida: 'tajin', aMundo: aMundoMarrakech, x: 5.8, z: -155, mira: llegadaPortalMarrakech() },
  14: { comida: 'picarones', aMundo: aMundoMachuPicchu, x: 6, z: -146, mira: llegadaPortalMachuPicchu() },
  15: { comida: 'blinis', aMundo: aMundoRusia, x: 6, z: -156, mira: llegadaPortalRusia() },
  16: { comida: 'gyros', aMundo: aMundoGrecia, x: 6, z: -170, mira: llegadaPortalGrecia() },
  17: { comida: 'baozi', aMundo: aMundoChina, x: 6, z: -171, mira: llegadaPortalChina() },
  18: { comida: 'samosa', aMundo: aMundoIndia, x: 6, z: -171, mira: llegadaPortalIndia() },
  19: { comida: 'cochinita', aMundo: aMundoMexico, x: 6, z: -191, mira: llegadaPortalMexico() },
};

/** El vendedor de una pantalla, con los pies a la altura `base` de su suelo; null si allí no hay (la cueva, la grieta, la montaña). */
export function vendedorDe(pantalla: number, base: number): Vendedor | null {
  const s = SITIOS[pantalla];
  if (!s) return null;
  const p = s.aMundo(s.x, s.z);
  const l = s.aMundo(s.mira.x, s.mira.z);
  return { pantalla, comida: s.comida, x: p.x, y: base, z: p.z, orientacion: Math.atan2(l.x - p.x, l.z - p.z) };
}

/** Un punto del mundo en el marco del vendedor: `lado` (+ a su izquierda… da igual: simétrico) y `frente` (+ hacia donde mira). */
function enSuMarco(v: Vendedor, x: number, z: number): { lado: number; frente: number } {
  const dx = x - v.x;
  const dz = z - v.z;
  const s = Math.sin(v.orientacion);
  const c = Math.cos(v.orientacion);
  return { lado: dx * c - dz * s, frente: dx * s + dz * c };
}

/**
 * ¿Choca el cuerpo en (x, z) a la altura `y` con el puesto? Como los demás
 * límites (reglas/ladera.ts): SACA el punto `p` de dentro (lo deja tocando
 * el borde) y devuelve la normal (hacia fuera, en el mundo); si no choca, null.
 */
export function chocaPuesto(v: Vendedor, p: { x: number; z: number }, y: number): { nx: number; nz: number } | null {
  if (y >= v.y + VENDEDORES.toldo || y < v.y - 1) return null;
  const r = CONFIG.escalador.radio;
  const P = VENDEDORES.puesto;
  const { lado, frente } = enSuMarco(v, p.x, p.z);
  const medio = P.ancho / 2;
  // El punto más cercano del rectángulo y si el cuerpo (su círculo) lo toca.
  const cl = Math.min(Math.max(lado, -medio), medio);
  const cf = Math.min(Math.max(frente, P.atras), P.delante);
  const dl = lado - cl;
  const df = frente - cf;
  const d = Math.hypot(dl, df);
  if (d >= r) return null;
  // Dentro del todo: sale por el lado más cercano.
  let nl = dl;
  let nf = df;
  if (d < 1e-6) {
    const huecos = [medio - lado, lado + medio, P.delante - frente, frente - P.atras];
    const i = huecos.indexOf(Math.min(...huecos));
    [nl, nf] = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ][i]!;
  }
  const largo = Math.hypot(nl, nf);
  nl /= largo;
  nf /= largo;
  // Fuera: el punto del borde más cercano, a un radio del cuerpo (dentro del todo, el del lado por donde sale).
  const bl = d < 1e-6 ? (nl !== 0 ? nl * medio : lado) : cl;
  const bf = d < 1e-6 ? (nf > 0 ? P.delante : nf < 0 ? P.atras : frente) : cf;
  const fueraL = bl + nl * r;
  const fueraF = bf + nf * r;
  // Del marco del vendedor al mundo.
  const s = Math.sin(v.orientacion);
  const c = Math.cos(v.orientacion);
  p.x = v.x + fueraL * c + fueraF * s;
  p.z = v.z - fueraL * s + fueraF * c;
  return { nx: nl * c + nf * s, nz: -nl * s + nf * c };
}

/** ¿Está el jugador (sus pies en x, y, z) donde se le puede comprar? Delante del mostrador o a un lado, a su altura. */
export function aLaVenta(v: Vendedor, x: number, y: number, z: number, radio: number = VENDEDORES.cerca): boolean {
  return Math.abs(y - v.y) < 1 && Math.hypot(x - v.x, z - v.z) <= radio + VENDEDORES.mostrador.desde;
}

export type ResultadoComida = 'comido' | 'faltan' | 'lleno';

/** Comprar la comida con `monedas` y `vida` (de `vidaMaxima`): qué pasa, y las monedas y la vida que quedan. */
export function comprarComida(monedas: number, vida: number, vidaMaxima: number): { resultado: ResultadoComida; monedas: number; vida: number } {
  if (vida >= vidaMaxima) return { resultado: 'lleno', monedas, vida };
  if (monedas < VENDEDORES.precio) return { resultado: 'faltan', monedas, vida };
  return { resultado: 'comido', monedas: monedas - VENDEDORES.precio, vida: Math.min(vida + VENDEDORES.vida, vidaMaxima) };
}
