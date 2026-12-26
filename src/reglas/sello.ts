/*
 * LAS PIEZAS DEL SELLO DEL CIELO (La Expedición, Fase 3 paso 2; decisiones
 * 110 y 111). Una en cada pantalla, en el suelo de abajo, ESCONDIDA DETRÁS DE
 * ALGO que ya está construido, mirando desde donde se llega: que no se vea a
 * simple vista. Cada escondite tiene su PISTA (una tarjeta al empezar el
 * capítulo); si no se encuentra, el lobo ayuda.
 *
 * - En las CIUDADES, los escondites van a mano (en el marco de cada ciudad):
 *   detrás de la avioneta, del Museu, de una cabina roja, del toro, de un
 *   ciprés, entre las patas de la Esfinge… La semilla elige uno: todos los de
 *   la misma torre la tienen en el mismo sitio. Las pruebas miran que cada
 *   escondite se pise, se llegue andando desde la salida y quede tapado desde
 *   la llegada.
 * - En la CUEVA, detrás de una de las estalagmitas altas (salen de la torre).
 * - En la GRIETA y en AIRE LIBRE no hay nada detrás de lo que esconderla: se
 *   busca andando el sitio más lejano de la salida (decisión 110).
 *
 * El recorrido andando: desde la salida se recorre el suelo por casillas de
 * 1 m (como un relleno de pintura), pasando solo por donde se anda (escalones
 * de hasta medio metro, sin chocar con nada y sin bajar de la base de la
 * pantalla).
 *
 * LÓGICA PURA, con pruebas en sello.test.ts.
 */
import { CONFIG } from '../config.ts';
import type { Suelo } from '../jugador/control.ts';
import { adornosDelSuelo } from './adornosCueva.ts';
import { crearAzar, derivarSemilla } from './azar.ts';
import { CZ_ESFINGE, ESFINGE, ESTELA_ESFINGE, PUESTOS_EL_CAIRO } from './elCairo.ts';
import { aMundoElCairo } from './elCairoMarco.ts';
import { HONDO, KAMINARIMON, NAKAMISE } from './tokio.ts';
import { aMundoTokio } from './tokioMarco.ts';
import { ARCOS_LAPA, CARROZA, PILARES_LAPA, TRENCITO } from './rio.ts';
import { aMundoRio } from './rioMarco.ts';
import { ALFOMBRAS, CALESA, FUENTE_MARRAKECH } from './marrakech.ts';
import { aMundoMarrakech } from './marrakechMarco.ts';
import { CHOZA, CHOZAS, INTIHUATANA, TEMPLO_SOL } from './machuPicchu.ts';
import { aMundoMachuPicchu } from './machuPicchuMarco.ts';
import { ABETO, CASETA, CASETAS, MONUMENTO } from './rusia.ts';
import { aMundoRusia } from './rusiaMarco.ts';
import { ADRIANO, KAPNIKAREA, VIENTOS } from './grecia.ts';
import { aMundoGrecia } from './greciaMarco.ts';
import { BAMBU, BAMBUES, LEON, LEONES, TORRE_TAMBOR } from './china.ts';
import { aMundoChina } from './chinaMarco.ts';
import { ELEFANTE, PUERTA_ROSA, TUKTUK, TUKTUKS } from './india.ts';
import { aMundoIndia } from './indiaMarco.ts';
import { CALAVERAS, GUERREROS, PELOTA } from './mexico.ts';
import { aMundoMexico } from './mexicoMarco.ts';
import { FARO, FURGONETA, SOCORRISTA } from './sidney.ts';
import { aMundoSidney } from './sidneyMarco.ts';
import type { Limite } from './ladera.ts';
import { CABINAS_LONDRES, PORTAL_LLEGADA_LONDRES } from './londres.ts';
import { aMundoLondres } from './londresMarco.ts';
import { aMundoMadrid, OBELISCO, OSO } from './madrid.ts';
import { TORO_NUEVA_YORK } from './nuevaYork.ts';
import { aMundoNuevaYork } from './nuevaYorkMarco.ts';
import type { Pantalla } from './pantallas.ts';
import { aMundoParis, PATAS_EIFFEL, PORTAL_PARIS } from './paris.ts';
import { ARCO_CONSTANTINO, CIPRESES_ROMA, GRUA_ROMA } from './roma.ts';
import { aMundoRoma } from './romaMarco.ts';
import type { Tramo } from './torre.ts';
import { aMundoValencia, HEMISFERIC, PISTA_VALENCIA } from './valencia.ts';

export const SELLO = {
  /** Cuántas piezas tiene el Sello (una por pantalla). */
  piezas: 20,
  /** A qué altura sobre el suelo flota (m) y a qué distancia del centro del cuerpo se coge. */
  altura: 1,
  radio: 1.2,
  /** Lado de las casillas del recorrido (m) y hasta dónde se busca desde la salida. */
  casilla: 1,
  alcance: 48,
  /** Se elige entre las casillas más lejanas: las que están a más de esta parte de la más lejana. */
  lejos: 0.6,
  /** Cuánto puede subir o bajar el suelo respecto a la base de la pantalla (m): que sea «el suelo de abajo». */
  margenAltura: 1.5,
  /** En la cueva: solo detrás de las estalagmitas más altas que esto (m). */
  estalagmitaAlta: 1.6,
} as const;

/** De qué va la pista de cada escondite (el texto, `expPista_<pista>` en los idiomas). */
export type PistaSello =
  | 'tambor'
  | 'leon'
  | 'bambu'
  | 'elefante'
  | 'tuktuk'
  | 'puertarosa'
  | 'calaveras'
  | 'juegopelota'
  | 'guerreros'
  | 'vientos'
  | 'kapnikarea'
  | 'adriano'
  | 'estalagmita'
  | 'rellano'
  | 'colina'
  | 'avioneta'
  | 'museu'
  | 'hemisferic'
  | 'oso'
  | 'fuente'
  | 'torre'
  | 'pata'
  | 'portal'
  | 'cabina'
  | 'cabinas'
  | 'toro'
  | 'taxi'
  | 'autobus'
  | 'carrito'
  | 'arco'
  | 'cipres'
  | 'grua'
  | 'esfinge'
  | 'puesto'
  | 'farol'
  | 'nakamise'
  | 'templo'
  | 'lapa'
  | 'carroza'
  | 'trencito'
  | 'faro'
  | 'furgoneta'
  | 'socorrista'
  | 'alfombras'
  | 'azulejos'
  | 'calesa'
  | 'choza'
  | 'templosol'
  | 'intihuatana'
  | 'caseta'
  | 'abeto'
  | 'monumento';

export interface Pieza {
  /** La pantalla (0-15): también es el número de la pieza. */
  pantalla: number;
  x: number;
  y: number;
  z: number;
  pista: PistaSello;
}

/** Un escondite: dónde se deja la pieza (en el mundo) y de qué va su pista. */
export interface Escondite {
  pista: PistaSello;
  x: number;
  z: number;
}

type Sitio = readonly [PistaSello, number, number];

/*
 * Los escondites de las ciudades, a mano, en el marco de cada una. Cada sitio
 * queda DETRÁS de algo mirando desde la llegada (la avioneta en Valencia, el
 * andén en Madrid, el Portal de llegada en las demás), pegado a ello.
 */
const ESCONDITES_CIUDAD: Readonly<Record<number, { aMundo: (x: number, z: number) => { x: number; z: number }; sitios: readonly Sitio[] }>> = {
  // Valencia (se llega junto a la puerta de la avioneta, en el lado +z): al otro lado de la avioneta,
  // detrás del Museu (entre su fachada de atrás y el borde del jardín) y al otro lado del estanque del Hemisfèric.
  3: {
    aMundo: aMundoValencia,
    sitios: [
      ['avioneta', PISTA_VALENCIA.parada + 1, -2.6],
      ['museu', -48, 122],
      ['hemisferic', HEMISFERIC.x + 35, HEMISFERIC.z - 18],
    ],
  },
  // Madrid (se llega al andén, al sur de la plaza): detrás del oso, de la fuente del obelisco y de la otra torre.
  4: {
    aMundo: aMundoMadrid,
    sitios: [
      ['oso', OSO.x - 1.2, OSO.z + OSO.lado / 2 + 1.2],
      ['fuente', OBELISCO.x, OBELISCO.z + OBELISCO.radioFuente + 1.5],
      ['torre', 79, 26],
    ],
  },
  // París (se llega al pie de la rampa, mirando a la torre): detrás de una de las dos patas del lado del río y detrás del Portal de llegada.
  5: {
    aMundo: aMundoParis,
    sitios: [
      ['pata', (PATAS_EIFFEL[3]!.x0 + PATAS_EIFFEL[3]!.x1) / 2, PATAS_EIFFEL[3]!.z1 + 1.5],
      ['pata', (PATAS_EIFFEL[1]!.x0 + PATAS_EIFFEL[1]!.x1) / 2, PATAS_EIFFEL[1]!.z1 + 1.5],
      ['portal', PORTAL_PARIS.x, PORTAL_PARIS.z - 7],
    ],
  },
  // Londres (se llega al pie de la rampa): detrás de una cabina de las del Portal, de la fila de tres cabinas y del Portal de llegada.
  6: {
    aMundo: aMundoLondres,
    sitios: [
      ['cabina', CABINAS_LONDRES[1]![0], CABINAS_LONDRES[1]![1] - 1.7],
      ['cabinas', CABINAS_LONDRES[6]![0] + 0.4, CABINAS_LONDRES[6]![1] + 1.5],
      ['portal', PORTAL_LLEGADA_LONDRES.x, PORTAL_LLEGADA_LONDRES.z - 7],
    ],
  },
  // Nueva York: detrás del toro, de un taxi aparcado en la acera de la torre, del carrito de perritos y del autobús.
  7: {
    aMundo: aMundoNuevaYork,
    sitios: [
      ['toro', TORO_NUEVA_YORK.x + 3.4, TORO_NUEVA_YORK.z + 3.2],
      ['taxi', -40, -40.1],
      ['carrito', -24.5, -42.3],
      ['autobus', 72, -44.6],
    ],
  },
  // Roma: detrás del Arco de Constantino (tras su machón de la izquierda), de un ciprés y de la grúa.
  8: {
    aMundo: aMundoRoma,
    sitios: [
      ['arco', ARCO_CONSTANTINO.x - 16.3 * ARCO_CONSTANTINO.escala, ARCO_CONSTANTINO.z + 8],
      ['cipres', CIPRESES_ROMA[1]![0] + 0.9, CIPRESES_ROMA[1]![1] - 2.2],
      ['grua', GRUA_ROMA.x + 2.4, GRUA_ROMA.z + 1.9],
    ],
  },
  // El Cairo: entre las patas de la Esfinge (detrás de la estela, junto al pecho) y detrás de un puesto de alfombras.
  9: {
    aMundo: aMundoElCairo,
    sitios: [
      ['esfinge', (ESTELA_ESFINGE.x1 + ESFINGE.x0) / 2, CZ_ESFINGE],
      ['puesto', PUESTOS_EL_CAIRO[0]![0], PUESTOS_EL_CAIRO[0]![1] - 2.6],
    ],
  },
  // Tokio: detrás de la Puerta del Trueno (la del gran farol), de una tienda de la calle Nakamise y del templo.
  10: {
    aMundo: aMundoTokio,
    sitios: [
      ['farol', KAMINARIMON.hueco + 2.5, KAMINARIMON.z + KAMINARIMON.fondo + 1.4],
      ['nakamise', NAKAMISE.x1 + 1.3, (NAKAMISE.tramos[2]![0] + NAKAMISE.tramos[2]![1]) / 2],
      ['templo', (HONDO.cuerpo.x0 + HONDO.cuerpo.x1) / 2, HONDO.cuerpo.z1 + 1.6],
    ],
  },
  // Río: detrás de un pilar de los Arcos de Lapa, de la carroza de carnaval y del trencito del Corcovado.
  11: {
    aMundo: aMundoRio,
    sitios: [
      ['lapa', PILARES_LAPA[2]!, ARCOS_LAPA.z + ARCOS_LAPA.fondo + 1.4],
      ['carroza', CARROZA.x, CARROZA.z + CARROZA.base.mz + 1.5],
      ['trencito', TRENCITO.x, TRENCITO.z + TRENCITO.ancho / 2 + 1.5],
    ],
  },
  // Sídney: detrás del faro de rayas, de la furgoneta de surf y de la caseta de los socorristas.
  12: {
    aMundo: aMundoSidney,
    sitios: [
      ['faro', FARO.x, FARO.z + FARO.radio + 1.4],
      ['furgoneta', FURGONETA.x, FURGONETA.z + FURGONETA.mz + 1.4],
      ['socorrista', SOCORRISTA.x, SOCORRISTA.z + SOCORRISTA.m + 1.4],
    ],
  },
  // Marrakech: detrás del tendedero de alfombras, de la fuente de azulejos y de la calesa.
  13: {
    aMundo: aMundoMarrakech,
    sitios: [
      ['alfombras', ALFOMBRAS.x, ALFOMBRAS.z + ALFOMBRAS.mz + 1.4],
      ['azulejos', FUENTE_MARRAKECH.x, FUENTE_MARRAKECH.z + FUENTE_MARRAKECH.mz + 1.4],
      ['calesa', CALESA.x, CALESA.z + CALESA.mz + 1.4],
    ],
  },
  // Machu Picchu: detrás de una choza del camino inca, del Templo del Sol y del Intihuatana.
  14: {
    aMundo: aMundoMachuPicchu,
    sitios: [
      ['choza', CHOZAS[0]![0], CHOZAS[0]![1] + CHOZA.mz + 1.4],
      ['templosol', TEMPLO_SOL.x, TEMPLO_SOL.z + TEMPLO_SOL.r + 1.4],
      ['intihuatana', INTIHUATANA.x, INTIHUATANA.z + INTIHUATANA.m + 1.4],
    ],
  },
  // Rusia: detrás de una caseta del mercado de Navidad, del gran abeto y del monumento a Minin y Pozharski.
  15: {
    aMundo: aMundoRusia,
    sitios: [
      ['caseta', CASETAS[0]![0], CASETAS[0]![1] + CASETA.mz + 1.4],
      ['abeto', ABETO.x, ABETO.z + ABETO.r + 1.4],
      ['monumento', MONUMENTO.x, MONUMENTO.z + MONUMENTO.mz + 1.4],
    ],
  },
  // Grecia: detrás de la Torre de los Vientos, de la iglesia de Kapnikarea y de un pilar del Arco de Adriano.
  16: {
    aMundo: aMundoGrecia,
    sitios: [
      ['vientos', VIENTOS.x, VIENTOS.z + VIENTOS.r + 1.4],
      ['kapnikarea', KAPNIKAREA.cupula.x, KAPNIKAREA.z1 + 1.4],
      ['adriano', ADRIANO.x + (ADRIANO.hueco + ADRIANO.mx) / 2, ADRIANO.z + ADRIANO.mz + 1.4],
    ],
  },
  // China: detrás de la Torre del Tambor, de un león de piedra del arco y de la mata de bambú de junto al puente.
  17: {
    aMundo: aMundoChina,
    sitios: [
      ['tambor', (TORRE_TAMBOR.x0 + TORRE_TAMBOR.x1) / 2, TORRE_TAMBOR.z1 + 1.4],
      ['leon', LEONES[1]![0], LEONES[1]![1] + LEON.mz + 1.2],
      ['bambu', BAMBUES[4]![0], BAMBUES[4]![1] + BAMBU.r + 1.2],
    ],
  },
  // La India: detrás del elefante pintado, de un tuk-tuk y de una torre de la puerta rosa.
  18: {
    aMundo: aMundoIndia,
    sitios: [
      ['elefante', ELEFANTE.x, ELEFANTE.z + ELEFANTE.mz + 1.4],
      ['tuktuk', TUKTUKS[2]![0], TUKTUKS[2]![1] + TUKTUK.mz + 1.3],
      ['puertarosa', (PUERTA_ROSA.x0 + PUERTA_ROSA.x1) / 2, PUERTA_ROSA.z + PUERTA_ROSA.medio + 1.4],
    ],
  },
  // México: detrás del muro de las calaveras, de un muro del juego de pelota y del Templo de los Guerreros.
  19: {
    aMundo: aMundoMexico,
    sitios: [
      ['calaveras', CALAVERAS.x - 5, CALAVERAS.z + CALAVERAS.mz + 1.4],
      ['juegopelota', PELOTA.x + PELOTA.medio + 1.5, PELOTA.z + PELOTA.largo + 1.4],
      ['guerreros', GUERREROS.x1 + 1.8, (GUERREROS.z0 + GUERREROS.z1) / 2],
    ],
  },
};

/** Los escondites de una ciudad (en el mundo); en la cueva, la grieta y aire libre, ninguno. */
export function esconditesCiudad(indice: number): Escondite[] {
  const c = ESCONDITES_CIUDAD[indice];
  if (!c) return [];
  return c.sitios.map(([pista, x, z]) => ({ pista, ...c.aMundo(x, z) }));
}

/** ¿Se puede estar de pie en (x, z)? El suelo de abajo, sin chocar con nada (con algo de holgura). Su altura, o null. */
export function sueloLibre(x: number, z: number, base: number, suelo: Suelo, limite: Limite): number | null {
  const g = suelo(x, z, base + SELLO.margenAltura);
  if (!Number.isFinite(g) || Math.abs(g - base) > SELLO.margenAltura) return null;
  return libre(limite, x, z, g + 0.1) ? g : null;
}

// Los obstáculos se miran con el contorno del cuerpo: un poco más ancho que él.
const HOLGURA = CONFIG.escalador.radio + 0.15;
function libre(limite: Limite, x: number, z: number, y: number): boolean {
  return limite({ x, z }, y) === null && [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].every((a) => limite({ x: x + Math.cos(a) * HOLGURA, z: z + Math.sin(a) * HOLGURA }, y) === null);
}

/** Las casillas a las que se llega andando desde (x, z) a la altura y, hasta `alcance` m (cada una con la altura de su suelo). */
export function recorrerAndando(desde: { x: number; y: number; z: number }, base: number, suelo: Suelo, limite: Limite, alcance: number = SELLO.alcance, paso: number = SELLO.casilla) {
  const n = Math.ceil(alcance / paso);
  const clave = (i: number, j: number) => (i + n) * (2 * n + 1) + (j + n);
  const alturas = new Map<number, number>();
  const cola: [number, number][] = [[0, 0]];
  alturas.set(clave(0, 0), desde.y);
  const vecinos = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const;
  for (let k = 0; k < cola.length; k++) {
    const [i, j] = cola[k]!;
    const y = alturas.get(clave(i, j))!;
    for (const [di, dj] of vecinos) {
      const a = i + di;
      const b = j + dj;
      if (Math.abs(a) > n || Math.abs(b) > n || alturas.has(clave(a, b))) continue;
      const x = desde.x + a * paso;
      const z = desde.z + b * paso;
      // Andando: se sube un escalón como mucho; se baja, pero sin salir del suelo de abajo.
      const g = suelo(x, z, y + CONFIG.escalador.escalon);
      if (!Number.isFinite(g) || Math.abs(g - base) > SELLO.margenAltura) continue;
      // A medio camino tampoco puede haber nada (un poste fino entre dos casillas).
      if (!libre(limite, x, z, g + 0.1) || !libre(limite, desde.x + (i + di / 2) * paso, desde.z + (j + dj / 2) * paso, Math.max(g, y) + 0.1)) continue;
      alturas.set(clave(a, b), g);
      cola.push([a, b]);
    }
  }
  return {
    casillas: cola.map(([i, j]) => ({ x: desde.x + i * paso, z: desde.z + j * paso, y: alturas.get(clave(i, j))!, d: Math.hypot(i, j) * paso })),
    /** ¿Se llega a (x, z)? (a su casilla o a una de al lado) */
    llega(x: number, z: number): boolean {
      const i = Math.round((x - desde.x) / paso);
      const j = Math.round((z - desde.z) / paso);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (alturas.has(clave(i + a, j + b))) return true;
      return false;
    },
  };
}

type Punto3 = { x: number; y: number; z: number };
interface Nodo extends Punto3 {
  /** De qué nodo se llegó (−1: el de salida). */
  padre: number;
}
type Caja = { x0: number; x1: number; z0: number; z1: number };

/**
 * Un recorrido andando desde `desde`, a pasos de `paso` m, dentro de la
 * `caja` (escalones de medio metro arriba o abajo, sin chocar: lo que puede
 * andar el lobo), apuntando de dónde se llega a cada sitio. Avanza a trozos
 * (`avanzar(n)`: n sitios más), para no parar el juego. Si `parar` dice que
 * sí en un sitio, acaba ahí (`fin`).
 */
function recorrido(desde: Punto3, paso: number, caja: Caja, suelo: Suelo, limite: Limite, parar?: (x: number, z: number, y: number) => boolean) {
  const E = CONFIG.escalador;
  const nodos: Nodo[] = [{ ...desde, padre: -1 }];
  const ij: [number, number][] = [[0, 0]];
  const clave = (i: number, j: number) => (i + 1e5) * 3e5 + (j + 1e5);
  const vistos = new Set<number>([clave(0, 0)]);
  let k = 0;
  const r = { nodos, fin: parar?.(desde.x, desde.z, desde.y) ? 0 : -1, acabado: false };
  r.acabado = r.fin >= 0;
  return Object.assign(r, {
    /** Mira `n` sitios más (los vecinos de cada uno). Devuelve si ya ha acabado. */
    avanzar(n: number): boolean {
      for (let hechos = 0; !r.acabado && hechos < n; hechos++, k++) {
        if (k >= nodos.length || nodos.length >= MAX_NODOS) {
          r.acabado = true;
          break;
        }
        const nodo = nodos[k]!;
        const [i, j] = ij[k]!;
        for (const [di, dj] of VECINOS) {
          const a = i + di;
          const b = j + dj;
          const c = clave(a, b);
          if (vistos.has(c)) continue;
          const x = desde.x + a * paso;
          const z = desde.z + b * paso;
          if (x < caja.x0 || x > caja.x1 || z < caja.z0 || z > caja.z1) continue;
          const g = suelo(x, z, nodo.y + E.escalon);
          if (!Number.isFinite(g) || Math.abs(g - nodo.y) > E.escalon) continue;
          if (!libre(limite, x, z, g + 0.1) || !libre(limite, (x + nodo.x) / 2, (z + nodo.z) / 2, Math.max(g, nodo.y) + 0.1)) continue;
          vistos.add(c);
          nodos.push({ x, y: g, z, padre: k });
          ij.push([a, b]);
          if (parar?.(x, z, g)) {
            r.fin = nodos.length - 1;
            r.acabado = true;
            break;
          }
        }
      }
      return r.acabado;
    },
  });
}

const VECINOS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
/** Lo más que recorre buscando un camino. */
const MAX_NODOS = 120_000;
/** Cerca de la meta se busca a pasos finos (cabe por pasillos estrechos, como entre las patas de la Esfinge). */
const CERCA_FINO = 9;
/** Los rodeos que prueba (m alrededor de la recta): primero cerca de ella; si no hay camino, dando más vuelta. */
const RODEOS = [30, 110] as const;

/**
 * La BÚSQUEDA del camino andando de `desde` a `hasta`, a trozos: cada
 * `avanzar(n)` mira n sitios más y devuelve el camino (los sitios por los que
 * pasar) cuando lo tiene, null si no hay, o undefined si aún busca. La usa el
 * lobo para llevarte a la pieza (decisión 111): mientras busca, olfatea.
 *
 * Cerca de la meta busca a pasos de 25 cm (desde la meta hacia fuera); de
 * lejos, a pasos de 1 m, hasta tocar lo de cerca; y une los dos trozos.
 */
export function buscarCamino(desde: Punto3, hasta: Punto3, suelo: Suelo, limite: Limite) {
  const r = CERCA_FINO;
  const fino = recorrido(hasta, 0.25, { x0: hasta.x - r, x1: hasta.x + r, z0: hasta.z - r, z1: hasta.z + r }, suelo, limite);
  // Por cada metro cuadrado, los nodos finos que caen en él (el primero de cada altura: el más cercano a la meta andando).
  const metro = (x: number, z: number) => Math.round(x) * 1e6 + Math.round(z);
  const cerca = new Map<number, number[]>();
  /** El nodo fino con el que se une el trozo de lejos (en el mismo metro y a un escalón de altura, como mucho). */
  let union = -1;
  const tocaCerca = (x: number, z: number, y: number) => {
    union = cerca.get(metro(x, z))?.find((k) => Math.abs(fino.nodos[k]!.y - y) <= CONFIG.escalador.escalon) ?? -1;
    return union >= 0;
  };
  let rodeo = 0;
  let grueso: ReturnType<typeof recorrido> | null = null;
  let resultado: Punto3[] | null | undefined;

  function unir(g: ReturnType<typeof recorrido>): Punto3[] {
    const ida: Punto3[] = [];
    for (let k = g.fin; k >= 0; k = g.nodos[k]!.padre) ida.push(g.nodos[k]!);
    ida.reverse();
    for (let k = union; k >= 0; k = fino.nodos[k]!.padre) ida.push(fino.nodos[k]!);
    // Fuera los sitios intermedios de los tramos rectos.
    const camino: Punto3[] = [];
    for (let k = 0; k < ida.length; k++) {
      const a = camino[camino.length - 1];
      const b = ida[k]!;
      const c = ida[k + 1];
      if (a && c && Math.abs((b.x - a.x) * (c.z - b.z) - (b.z - a.z) * (c.x - b.x)) < 1e-6 && Math.abs(b.y - a.y) < 0.05) continue;
      camino.push({ x: b.x, y: b.y, z: b.z });
    }
    return camino.slice(1);
  }

  return {
    avanzar(n: number): Punto3[] | null | undefined {
      if (resultado !== undefined) return resultado;
      if (!fino.acabado) {
        if (!fino.avanzar(n)) return undefined;
        fino.nodos.forEach((nodo, k) => {
          const lista = cerca.get(metro(nodo.x, nodo.z)) ?? [];
          if (!lista.some((o) => Math.abs(fino.nodos[o]!.y - nodo.y) < 0.3)) lista.push(k);
          cerca.set(metro(nodo.x, nodo.z), lista);
        });
      }
      while (rodeo < RODEOS.length) {
        if (!grueso) {
          const m = RODEOS[rodeo]!;
          grueso = recorrido(desde, 1, { x0: Math.min(desde.x, hasta.x) - m, x1: Math.max(desde.x, hasta.x) + m, z0: Math.min(desde.z, hasta.z) - m, z1: Math.max(desde.z, hasta.z) + m }, suelo, limite, tocaCerca);
        }
        if (!grueso.avanzar(n)) return undefined;
        if (grueso.fin >= 0) return (resultado = unir(grueso));
        grueso = null;
        rodeo++;
      }
      return (resultado = null);
    },
  };
}

/** El camino andando de `desde` a `hasta`, de una vez (para las pruebas y las herramientas), o null si no hay. */
export function caminoAndando(desde: Punto3, hasta: Punto3, suelo: Suelo, limite: Limite): Punto3[] | null {
  const b = buscarCamino(desde, hasta, suelo, limite);
  let r: Punto3[] | null | undefined;
  while ((r = b.avanzar(1e9)) === undefined);
  return r;
}

/** Dónde dejar la pieza detrás de algo redondo (centro y radio) mirando desde `desde`: justo al otro lado, o un poco a un lado si ahí no se puede estar. */
function detrasDe(c: { x: number; z: number; r: number }, desde: { x: number; z: number }, base: number, suelo: Suelo, limite: Limite): { x: number; y: number; z: number } | null {
  const a0 = Math.atan2(c.z - desde.z, c.x - desde.x);
  for (const da of [0, 0.35, -0.35, 0.7, -0.7]) {
    for (const extra of [0.6, 1, 1.5]) {
      const x = c.x + Math.cos(a0 + da) * (c.r + extra);
      const z = c.z + Math.sin(a0 + da) * (c.r + extra);
      const g = sueloLibre(x, z, base, suelo, limite);
      if (g !== null) return { x, y: g, z };
    }
  }
  return null;
}

/** Elige con la semilla uno de los más lejanos (los que están a más de `lejos` del más lejano). */
function elegirLejano<T extends { d: number }>(azar: () => number, lista: readonly T[]): T | undefined {
  if (lista.length === 0) return undefined;
  const masLejos = Math.max(...lista.map((c) => c.d));
  const lejanos = lista.filter((c) => c.d >= masLejos * SELLO.lejos);
  return lejanos[Math.floor(azar() * lejanos.length)];
}

/**
 * Dónde está la pieza de una pantalla y su pista. `tramoCueva`: el primer
 * tramo de la torre (sus estalagmitas); sin él, la cueva usa el sitio más
 * lejano de la salida.
 */
export function sitioDePieza(semilla: number, p: Pick<Pantalla, 'indice' | 'base' | 'salida'>, suelo: Suelo, limite: Limite, tramoCueva?: Tramo): Pieza {
  const azar = crearAzar(derivarSemilla(semilla, 7000 + p.indice));
  const salida = p.salida(0);
  const pieza = (s: { x: number; y: number; z: number }, pista: PistaSello): Pieza => ({ pantalla: p.indice, x: s.x, y: s.y + SELLO.altura, z: s.z, pista });

  // Las ciudades: uno de sus escondites (si por lo que sea no se pudiera estar en él, el de al lado).
  const escondites = esconditesCiudad(p.indice);
  if (escondites.length > 0) {
    const primero = Math.floor(azar() * escondites.length);
    for (let k = 0; k < escondites.length; k++) {
      const e = escondites[(primero + k) % escondites.length]!;
      const g = sueloLibre(e.x, e.z, p.base, suelo, limite);
      if (g !== null) return pieza({ x: e.x, y: g, z: e.z }, e.pista);
    }
  }

  const andando = recorrerAndando(salida, p.base, suelo, limite);
  // La cueva: detrás de una estalagmita alta (mirando desde la salida), de las más lejanas a las que se llega.
  if (p.indice === 0 && tramoCueva) {
    const altas = adornosDelSuelo(tramoCueva)
      .estalagmitas.filter((e) => e.alto >= SELLO.estalagmitaAlta)
      .map((e) => ({ sitio: detrasDe({ x: e.x, z: e.z, r: e.radio }, salida, p.base, suelo, limite), d: Math.hypot(e.x - salida.x, e.z - salida.z) }))
      .filter((c): c is { sitio: { x: number; y: number; z: number }; d: number } => c.sitio !== null && andando.llega(c.sitio.x, c.sitio.z));
    const c = elegirLejano(azar, altas);
    if (c) return pieza(c.sitio, 'estalagmita');
  }
  // La grieta y aire libre (y por si acaso): una casilla lejana a la que se llega.
  const c = elegirLejano(azar, andando.casillas) ?? andando.casillas[0]!;
  return pieza(c, p.indice === 2 ? 'colina' : p.indice === 0 ? 'estalagmita' : 'rellano');
}

/** ¿Se coge la pieza? (el centro del cuerpo a menos de `radio`). */
export function tocaPieza(pieza: Pick<Pieza, 'x' | 'y' | 'z'>, cuerpo: { x: number; y: number; z: number }): boolean {
  return Math.hypot(pieza.x - cuerpo.x, pieza.y - cuerpo.y, pieza.z - cuerpo.z) <= SELLO.radio;
}
