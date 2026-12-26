/*
 * CÓMO VISTE la gente de cada ciudad (decisión 149): en Rusia, de abrigo; en
 * El Cairo, de camiseta y algunos con túnica y turbante… Los turistas van con
 * su ropa; los de allí (los que compran, venden, charlan o pasean), algunos
 * con la típica. Las piezas se dibujan en gente.ts.
 */
import type { Pieza } from './gente.ts';

/** Algo para la cabeza. */
export interface Tocado {
  pieza: Pieza;
  /** Le toca a quien saque menos que esto (0-1): se mira en orden, y el último tiene 1. */
  hasta: number;
  colores: readonly number[];
  /** Deja ver el pelo (los gorros lo tapan entero). */
  conPelo?: boolean;
  /** Los niños no lo llevan. */
  adultos?: boolean;
}
export interface Traje {
  cuerpo: Pieza;
  colores: readonly number[];
  /** De manga corta: los brazos, al aire. */
  corta?: boolean;
  /** Las piernas al aire (el vestido) o con pantalón. */
  piernas: 'pantalon' | 'piel';
  tocados: readonly Tocado[];
}
export interface RopaGente {
  hombre: Traje;
  mujer: Traje;
  /** La ropa de allí, y qué parte de los que no son turistas la lleva (0-1). */
  tipico?: { parte: number; hombre: Traje; mujer: Traje };
  guantes?: boolean;
  /** La parte de los que van solos que lleva paraguas (en pareja, uno de los dos). */
  paraguas?: number;
  pantalones?: readonly number[];
}

const ABRIGOS = [0xb03a36, 0x2f5d8a, 0x3f6b4a, 0xc98a2e, 0x6a4a78, 0x8a5a3a, 0xd8cfc0, 0x34506a, 0xc25a7a, 0x46484e, 0x2f7f86];
const OTONO = [0x8a5a3a, 0x3a4a62, 0xc9b48c, 0x6a3434, 0x4f5a48, 0x2f3238, 0xb8863a, 0x7a6a8a, 0x9a4a3a, 0x5a7a8a];
const VERANO = [0xe8574a, 0x3f9ad6, 0xf2c23e, 0xf4f1ea, 0x4fb58a, 0xf08a3c, 0xd86aa0, 0x5a6fc0, 0xf4f1ea, 0x7ec8d8];
const CLAROS = [0x9c8a6a, 0x4a6a94, 0xc8b890, 0x5a6470, 0x7a6a54, 0x3a4c6e];
const PAJA = [0xe8cf8c, 0xdcbc74, 0xf0dca4];
const GORRAS = [0xc83a34, 0x2f5f9a, 0xf2f0ea, 0x2f3338, 0x3f8a5a];

const paja = (hasta: number, colores: readonly number[] = PAJA): Tocado => ({ pieza: 'paja', hasta, colores, conPelo: true });
const gorra = (hasta: number, colores: readonly number[] = GORRAS): Tocado => ({ pieza: 'gorra', hasta, colores, conPelo: true });

/** De calor: camiseta y vestido, con gorra o sombrero de paja (`sombreros`: qué parte es de paja). */
const deCalor = (sombreros: number, colores: readonly number[] = VERANO, ala: readonly number[] = PAJA): RopaGente => ({
  hombre: { cuerpo: 'camiseta', colores, corta: true, piernas: 'pantalon', tocados: [paja(sombreros, ala), gorra(1)] },
  mujer: { cuerpo: 'vestido', colores, corta: true, piernas: 'piel', tocados: [paja(Math.max(sombreros, 0.75), ala), gorra(1)] },
  pantalones: CLAROS,
});
/** De entretiempo: gabardinas y abrigos finos. */
const deOtono = (tocados: readonly Tocado[]): RopaGente => ({
  hombre: { cuerpo: 'abrigo', colores: OTONO, piernas: 'pantalon', tocados },
  mujer: { cuerpo: 'abrigoLargo', colores: OTONO, piernas: 'pantalon', tocados },
});

const GORROS_PIEL = [0x6a5140, 0x8c7660, 0xc8c0b4];
const GORROS_LANA = [0xc8c0b4, 0xa83232, 0x2d5f94, 0xe0a63a, 0x4a4a50, 0x7a3f6a];
const DE_FRIO: readonly Tocado[] = [
  { pieza: 'ushanka', hasta: 0.45, colores: GORROS_PIEL, adultos: true },
  { pieza: 'lana', hasta: 1, colores: GORROS_LANA },
];
export const ROPA_INVIERNO: RopaGente = {
  hombre: { cuerpo: 'abrigo', colores: ABRIGOS, piernas: 'pantalon', tocados: DE_FRIO },
  mujer: { cuerpo: 'abrigoLargo', colores: ABRIGOS, piernas: 'pantalon', tocados: DE_FRIO },
  guantes: true,
};

const LANA: Tocado = { pieza: 'lana', hasta: 1, colores: GORROS_LANA };
const BOINA: Tocado = { pieza: 'boina', hasta: 1, colores: [0x23262c, 0xb8322e, 0x2b3a5a, 0x7a2a3a], conPelo: true };
const tunica = (colores: readonly number[], tocados: readonly Tocado[]): Traje => ({ cuerpo: 'tunica', colores, piernas: 'pantalon', tocados });
const TURBANTE: Tocado = { pieza: 'turbante', hasta: 1, colores: [0xf4f0e6, 0xf4f0e6, 0xd8c49a, 0x9a3a34, 0x2f5f8a] };

/** La ropa de cada lugar (los mismos nombres que en reglas/genteCiudades.ts). */
export const ROPA: Readonly<Record<string, RopaGente>> = {
  valencia: deCalor(0.55),
  madrid: deCalor(0.3),
  // París: gabardinas y, los de allí, con boina.
  paris: {
    ...deOtono([{ ...BOINA, hasta: 0.5 }, LANA]),
    tipico: { parte: 0.7, hombre: { cuerpo: 'abrigo', colores: [0x2b3a5a, 0x3a3c42, 0x8a6a4a], piernas: 'pantalon', tocados: [BOINA] }, mujer: { cuerpo: 'abrigoLargo', colores: [0xb8322e, 0xd8c8a8, 0x2b3a5a], piernas: 'pantalon', tocados: [BOINA] } },
  },
  // Londres: lluvia, así que paraguas; y algún señor con bombín.
  londres: {
    ...deOtono([gorra(0.45, [0x5a5a52, 0x7a6a54, 0x3a4a5a]), LANA]),
    tipico: { parte: 0.45, hombre: { cuerpo: 'abrigo', colores: [0x23262c, 0x34383f, 0x2b3242], piernas: 'pantalon', tocados: [{ pieza: 'bombin', hasta: 1, colores: [0x1c1e22], conPelo: true }] }, mujer: { cuerpo: 'abrigoLargo', colores: [0xc9b48c, 0xb8322e, 0x2b4a7a], piernas: 'pantalon', tocados: [BOINA] } },
    paraguas: 0.6,
  },
  nuevayork: deOtono([gorra(0.6), LANA]),
  roma: deCalor(0.55),
  elcairo: { ...deCalor(0.6), tipico: { parte: 0.85, hombre: tunica([0xf0ece0, 0x8fb0c8, 0xd8c8a0, 0x7a8a9a, 0xf0ece0], [TURBANTE]), mujer: tunica([0x2f6f8a, 0x8a3a5a, 0x3f7a5a, 0x6a4a8a], [{ ...TURBANTE, colores: [0xe8c85a, 0xf4f0e6, 0xd87a9a, 0x7ac0c8] }]) } },
  tokio: {
    ...deCalor(0.35, [0xf4f1ea, 0xf0b8c8, 0x8ab8d8, 0x5a6fa0, 0xe8dcc4, 0x7aa88a, 0xd86a6a]),
    tipico: {
      parte: 0.7,
      hombre: { cuerpo: 'kimono', colores: [0x2f3f62, 0x4a5a4a, 0x3a3a42, 0x6a5a7a], piernas: 'pantalon', tocados: [] },
      mujer: { cuerpo: 'kimono', colores: [0xe08aa8, 0xc8483e, 0x6a8ac8, 0x8a5aa0, 0x5aa08a], piernas: 'pantalon', tocados: [] },
    },
  },
  rio: deCalor(0.6, [0xf6d32e, 0x2fa85a, 0xf08a2c, 0xe84a7a, 0x2f8ad6, 0xf4f1ea, 0xa04ac0, 0x24c0b0]),
  sidney: deCalor(0.8, VERANO, [0x8a6242, 0xa87c52, 0xe0c488]),
  marrakech: {
    ...deCalor(0.6),
    tipico: { parte: 0.85, hombre: tunica([0xb86a3a, 0x3a5a9a, 0xe0d4b8, 0x6a7a4a, 0x8a3a34], [{ pieza: 'fez', hasta: 0.55, colores: [0xa8282c], conPelo: true }, TURBANTE]), mujer: tunica([0xc84a7a, 0x2f8a8a, 0xe09a3a, 0x6a4aa0], [{ ...TURBANTE, colores: [0xf0c85a, 0xf4f0e6, 0x7ac0a8, 0xe08a6a] }]) },
  },
  machupicchu: {
    ...deOtono([paja(0.5), { pieza: 'chullo', hasta: 1, colores: [0xc83a3a, 0x3a6ab8, 0x3f9a5a, 0xd87a2a] }]),
    tipico: {
      parte: 0.85,
      hombre: { cuerpo: 'poncho', colores: [0xc83a3a, 0xb8522a, 0x8a2f4a, 0x2f6a8a], piernas: 'pantalon', tocados: [{ pieza: 'chullo', hasta: 1, colores: [0xc83a3a, 0x3a6ab8, 0x3f9a5a, 0xd87a2a] }] },
      mujer: { cuerpo: 'poncho', colores: [0xd8427a, 0xd87a2a, 0x7a3a9a, 0xc83a3a], piernas: 'pantalon', tocados: [{ pieza: 'bombin', hasta: 1, colores: [0x5a3a26, 0x2c2826], conPelo: true }] },
    },
  },
  rusia: ROPA_INVIERNO,
  // Grecia: el verano de Atenas, de blanco y azul; y sombreros de paja.
  grecia: deCalor(0.7, [0xf6f4ee, 0x2f6fc0, 0xf6f4ee, 0x7ab8e0, 0xe8dcc0, 0xd87a4a, 0x3f8a8a, 0xe8b84a], [0xe0c488, 0xf0e6cc, 0xc8a060]),
  // China: la noche fresca de la fiesta, de rojo y dorado; y sombreros de paja de ala ancha.
  china: {
    hombre: { cuerpo: 'abrigo', colores: [0xb0281e, 0x2c3c5e, 0x8a5a2c, 0x3a5a4c, 0xc8923a, 0x5a2a4a], piernas: 'pantalon', tocados: [paja(0.4, [0xd8b878, 0xc8a060]), gorra(1)] },
    mujer: { cuerpo: 'vestido', colores: [0xc8281e, 0xe0a83a, 0xb83a5a, 0x2f7a6a, 0x3a5a9a, 0xd8604a], piernas: 'pantalon', tocados: [paja(0.35, [0xe0c488, 0xc8a060]), gorra(1)] },
  },
  // La India: la mañana de Holi, de todos los colores; los de allí, con túnica y turbante, y ellas con saris vivos.
  india: {
    ...deCalor(0.4, [0xf6f4ee, 0xf6f4ee, 0xe84a8a, 0xf0a42c, 0x3aa8c8, 0x6ab84a, 0x8a5ac8]),
    tipico: {
      parte: 0.85,
      hombre: tunica([0xf6f0e2, 0xf6f0e2, 0xf0c060, 0xe08a4a, 0x7ab0d0], [{ ...TURBANTE, colores: [0xe8502c, 0xf0a020, 0xd82a6a, 0xf4d03a, 0xc82a2a] }]),
      mujer: tunica([0xd82a6a, 0xf0781e, 0x1f9a8a, 0x8a3ab0, 0xe8b820, 0xc8242c], [{ ...TURBANTE, colores: [0xf0a83a, 0xe84a7a, 0x3ab8a0, 0xf4d03a] }]),
    },
  },
  // México: la tarde del Hanal Pixán; los de allí, ellas con su huipil blanco bordado de flores y ellos de guayabera y sombrero de paja.
  mexico: {
    ...deCalor(0.6, [0xf6f1e6, 0xe8574a, 0x2f9a8a, 0xf08a3c, 0xd84a8a, 0xf2c23e, 0x5a6fc0]),
    tipico: {
      parte: 0.85,
      hombre: { cuerpo: 'camiseta', colores: [0xf8f4ea, 0xf8f4ea, 0xe8f0f0, 0xf4e8d0], corta: true, piernas: 'pantalon', tocados: [paja(0.85, [0xe8cf8c, 0xf0dca4])] },
      mujer: { cuerpo: 'huipil', colores: [0xfaf6ee, 0xfaf6ee, 0xfaf6ee, 0xf6ece0], corta: true, piernas: 'piel', tocados: [{ pieza: 'flores', hasta: 0.7, colores: [0xff8a1e, 0xe83a7a, 0xffc22e], conPelo: true }] },
    },
  },
};
