/*
 * La gente de cada CIUDAD, de Valencia a México (decisiones 149 a 153): por
 * dónde anda, qué mira y dónde compra. La de Rusia, en genteRusia.ts. En la
 * cueva, la grieta y la montaña no hay nadie. LÓGICA PURA.
 *
 * El suelo y los límites son los del mundo entero (los mismos con los que
 * juega el jugador), vistos desde el marco de cada ciudad.
 */
import { CONFIG } from '../config.ts';
import type { Banco, Mirador, PuestoGente, SitioGente } from './gente.ts';
import type { Limite } from './ladera.ts';
import type { Mundo } from './mundo.ts';
import { VENDEDORES, chocaPuesto, vendedorDe } from './vendedores.ts';
import { sitioGenteRusia } from './genteRusia.ts';
import { AVIONETA_VALENCIA, BORDILLO, CENTRO_VALENCIA, ESTANQUES, HEMISFERIC, SENYERA, SUELO_VALENCIA } from './valencia.ts';
import { CENTRO_MADRID, OBELISCO, OSO, SUELO_MADRID } from './madrid.ts';
import { CENTRO_PARIS, SUELO_PARIS } from './paris.ts';
import { AUTOBUS_LONDRES, CENTRO_LONDRES, INDICE_LONDRES, SUELO_LONDRES } from './londres.ts';
import { CARRITO_NUEVA_YORK, CENTRO_NUEVA_YORK, INDICE_NUEVA_YORK, SUELO_NUEVA_YORK, TORO_NUEVA_YORK } from './nuevaYork.ts';
import { ARCO_CONSTANTINO, CENTRO_ROMA, COLISEO, FIAT_ROMA, INDICE_ROMA, SUELO_ROMA } from './roma.ts';
import { CENTRO_EL_CAIRO, CZ_ESFINGE, ESFINGE, INDICE_EL_CAIRO, PUESTOS_EL_CAIRO, SUELO_EL_CAIRO } from './elCairo.ts';
import { CENTRO_TOKIO, HONDO, INDICE_TOKIO, KAMINARIMON, NAKAMISE, SUELO_TOKIO, TORII } from './tokio.ts';
import { ARCOS_LAPA, CARROZA, CENTRO_RIO, INDICE_RIO, SUELO_RIO, TRENCITO } from './rio.ts';
import { CENTRO_SIDNEY, FARO, FURGONETA, INDICE_SIDNEY, SENAL_CANGURO, SOCORRISTA, SUELO_SIDNEY } from './sidney.ts';
import { ALFOMBRAS, CALESA, CENTRO_MARRAKECH, FUENTE_MARRAKECH, INDICE_MARRAKECH, PUERTA_MEDINA, PUESTOS_MARRAKECH, PUESTO_MARRAKECH, SUELO_MARRAKECH } from './marrakech.ts';
import { BANDERA_PERU, CENTRO_MACHU_PICCHU, INDICE_MACHU_PICCHU, INTIHUATANA, PORTADA, SUELO_MACHU_PICCHU, TEMPLO_SOL } from './machuPicchu.ts';
import { CENTRO_RUSIA } from './rusia.ts';
import { ADRIANO, BANCO_GRECIA, BANCOS_GRECIA, CENTRO_GRECIA, INDICE_GRECIA, KAPNIKAREA, PORTAL_LLEGADA_GRECIA, PUESTO_GRECIA, PUESTOS_GRECIA, SUELO_GRECIA, VIENTOS } from './grecia.ts';
import { BANCO_CHINA, BANCOS_CHINA, CENTRO_CHINA, INCENSARIO, INDICE_CHINA, PABELLON_CHINA, PAIFANG, PORTAL_LLEGADA_CHINA, PUESTO_CHINA, PUESTOS_CHINA, SUELO_CHINA, TORRE_TAMBOR } from './china.ts';
import { BANCO_INDIA, BANCOS_INDIA, CENTRO_INDIA, ELEFANTE, ESTANQUE_INDIA, INDICE_INDIA, PORTAL_LLEGADA_INDIA, PUERTA_ROSA, PUESTO_INDIA, PUESTOS_INDIA, SUELO_INDIA, TEMPLETE_INDIA } from './india.ts';
import { ALTARES, BANCO_MEXICO, BANCOS_MEXICO, CALAVERAS, CEIBA, CENOTE, CENTRO_MEXICO, INDICE_MEXICO, PORTAL_LLEGADA_MEXICO, PUESTO_MEXICO, PUESTOS_MEXICO, SUELO_MEXICO } from './mexico.ts';

type Punto = { x: number; z: number };

/** Lo que cambia de una ciudad a otra (lo demás se saca del mundo). */
interface Ciudad {
  indice: number;
  centro: Punto;
  y: number;
  zona: SitioGente['zona'];
  miradores: readonly Mirador[];
  corrillos: readonly Punto[];
  bancos?: readonly Banco[];
  puestos?: readonly PuestoGente[];
  puesteros?: SitioGente['puesteros'];
  /** La parte de los turistas que lleva algo en la cabeza (los de allí, con su ropa típica, lo llevan siempre). */
  gorros: number;
}

/** A qué distancia del centro de un mostrador se pone el primero de la cola, si asoma `medio` m. */
const delanteDe = (medio: number) => medio + CONFIG.escalador.radio + 0.45;
/** Varios sitios desde los que se mira lo mismo. */
const mirando = (mira: Punto, ...desde: readonly (readonly [number, number])[]): Mirador[] => desde.map(([x, z]) => ({ x, z, mira: { x: mira.x, z: mira.z } }));
/** El edificio que se sube: en todas, en el origen. */
const TORRE: Punto = { x: 0, z: 0 };
const aLaIzquierda = -Math.PI / 2;
const aLaDerecha = Math.PI / 2;

const BORDE = BORDILLO.ancho / 2 - 0.12;
const CIUDADES: Partial<Record<string, Ciudad>> = {
  // Valencia: el paseo entre los estanques, la plaza del Palau y los dos lados.
  valencia: {
    indice: 3,
    centro: CENTRO_VALENCIA,
    y: SUELO_VALENCIA,
    zona: { x0: -112, x1: 40, z0: -74, z1: 74 },
    miradores: [
      ...mirando({ x: HEMISFERIC.x, z: HEMISFERIC.z }, [-34, -5], [-54, -5], [-84, -36]),
      ...mirando({ x: 60, z: 0 }, [-10, 4], [-24, -4], [-6, 32], [-8, -46]),
      ...mirando(SENYERA, [-12, -5]),
      ...mirando({ x: (AVIONETA_VALENCIA.x0 + AVIONETA_VALENCIA.x1) / 2, z: 0 }, [-94, 13], [-86, -14]),
      ...mirando({ x: -80, z: 100 }, [-86, 58], [-10, 60]),
    ],
    corrillos: [{ x: -11, z: 16 }, { x: -85, z: 26 }, { x: -10, z: -30 }],
    // Sentados en el bordillo de los estanques, de cara al paseo.
    bancos: [
      { x: -40, z: ESTANQUES[0]!.z1 + BORDE, rumbo: 0, medio: 0.9, alto: BORDILLO.alto },
      { x: -30, z: ESTANQUES[1]!.z0 - BORDE, rumbo: Math.PI, medio: 0.9, alto: BORDILLO.alto },
      { x: -52, z: ESTANQUES[0]!.z1 + BORDE, rumbo: 0, medio: 0.9, alto: BORDILLO.alto },
    ],
    gorros: 0.45,
  },
  // Madrid: la glorieta del obelisco, entre la escalera del tren y las torres.
  madrid: {
    indice: 4,
    centro: CENTRO_MADRID,
    y: SUELO_MADRID,
    zona: { x0: -56, x1: 56, z0: -186, z1: -46 },
    miradores: [
      ...mirando(OSO, [-7, -158], [-22, -157], [-14, -172]),
      ...mirando(OBELISCO, [0, -142], [28, -122], [-28, -104], [8, -84]),
      ...mirando({ x: -60, z: 0 }, [-14, -78], [-24, -66], [4, -64]),
      ...mirando({ x: 60, z: 0 }, [16, -74], [22, -60]),
    ],
    // Sentados en el borde de la fuente, de espaldas al agua.
    bancos: [200, 320, 90].map((g) => {
      const a = (g * Math.PI) / 180;
      return { x: OBELISCO.x + Math.sin(a) * (OBELISCO.radioFuente - 0.25), z: OBELISCO.z + Math.cos(a) * (OBELISCO.radioFuente - 0.25), rumbo: a, medio: 0.9, alto: 1.05 };
    }),
    corrillos: [{ x: 20, z: -154 }, { x: -32, z: -136 }, { x: 30, z: -86 }],
    gorros: 0.35,
  },
  // París: el Campo de Marte.
  paris: {
    indice: 5,
    centro: CENTRO_PARIS,
    y: SUELO_PARIS,
    zona: { x0: -54, x1: 54, z0: -190, z1: -62 },
    miradores: [...mirando(TORRE, [0, -76], [-18, -84], [20, -90], [6, -104], [-10, -116], [24, -122], [-26, -130], [10, -138], [-38, -98], [38, -108]), ...mirando({ x: 0, z: -175 }, [14, -160], [-16, -162])],
    corrillos: [{ x: 18, z: -148 }, { x: -20, z: -146 }, { x: -30, z: -76 }],
    gorros: 0.35,
  },
  // Londres: la plaza de The Shard, con sus cabinas.
  londres: {
    indice: INDICE_LONDRES,
    centro: CENTRO_LONDRES,
    y: SUELO_LONDRES,
    zona: { x0: -52, x1: 52, z0: -166, z1: -46 },
    miradores: [
      ...mirando(TORRE, [0, -62], [-14, -68], [14, -72], [-6, -84], [20, -88], [-24, -92]),
      ...mirando({ x: 34, z: -70 }, [34, -78], [28, -64]),
      ...mirando({ x: -34, z: -70 }, [-34, -78], [-28, -64]),
      ...mirando(AUTOBUS_LONDRES, [-46, -58]),
      ...mirando({ x: 0, z: -120 }, [-16, -108], [18, -112]),
    ],
    corrillos: [{ x: 18, z: -104 }, { x: -20, z: -112 }, { x: 28, z: -56 }],
    gorros: 0.3,
  },
  // Nueva York: la avenida, con el toro y el carrito de los perritos.
  nuevayork: {
    indice: INDICE_NUEVA_YORK,
    centro: CENTRO_NUEVA_YORK,
    y: SUELO_NUEVA_YORK,
    zona: { x0: -58, x1: 58, z0: -170, z1: -44.5 },
    miradores: [
      ...mirando(TORRE, [2, -58], [-12, -64], [14, -70], [-4, -82], [24, -86], [-28, -90]),
      ...mirando(TORO_NUEVA_YORK, [6, -95], [20, -94], [12, -110]),
      ...mirando({ x: -34, z: -42 }, [-38, -52]),
      ...mirando({ x: 0, z: -125 }, [16, -118], [-16, -116]),
    ],
    corrillos: [{ x: 26, z: -108 }, { x: -20, z: -104 }, { x: 32, z: -58 }],
    // El carrito, por el lado de la avenida (su letrero rojo).
    puestos: [{ ...CARRITO_NUEVA_YORK, orientacion: Math.PI, delante: delanteDe(0.65) }],
    // El que vende, a un lado (detrás no se le vería).
    puesteros: [{ x: CARRITO_NUEVA_YORK.x + 1.65, z: CARRITO_NUEVA_YORK.z - 0.2, rumbo: Math.PI, alza: 0 }],
    gorros: 0.45,
  },
  // Roma: la plaza del Coliseo, con el Arco de Constantino.
  roma: {
    indice: INDICE_ROMA,
    centro: CENTRO_ROMA,
    y: SUELO_ROMA,
    zona: { x0: -84, x1: 74, z0: -340, z1: -210 },
    miradores: [
      ...mirando({ x: 0, z: -COLISEO.b }, [0, -224], [-18, -230], [20, -234], [8, -248], [-14, -256], [32, -222], [-32, -218]),
      ...mirando(ARCO_CONSTANTINO, [-44, -272], [-60, -276], [-66, -234], [-48, -238]),
      ...mirando(FIAT_ROMA, [62, -338]),
      ...mirando({ x: 0, z: -290 }, [18, -276], [-18, -280]),
    ],
    corrillos: [{ x: 20, z: -262 }, { x: -22, z: -268 }, { x: 40, z: -240 }],
    gorros: 0.5,
  },
  // El Cairo: el desierto delante de la Gran Pirámide, con la Esfinge y los puestos.
  elcairo: {
    indice: INDICE_EL_CAIRO,
    centro: CENTRO_EL_CAIRO,
    y: SUELO_EL_CAIRO,
    zona: { x0: -88, x1: 64, z0: -345, z1: -190 },
    miradores: [
      ...mirando(TORRE, [0, -206], [-20, -214], [18, -220], [4, -236], [-14, -246], [28, -240], [-34, -232]),
      ...mirando({ x: ESFINGE.x1, z: CZ_ESFINGE }, [-80, -322], [-78, -336], [-70, -312]),
      ...mirando({ x: 0, z: -300 }, [20, -280], [-20, -274]),
    ],
    corrillos: [{ x: 20, z: -268 }, { x: -24, z: -262 }, { x: 40, z: -256 }],
    // Los puestos de alfombras y cacharros: la alfombra colgada, detrás; se compra por el otro lado.
    puestos: [1, 2].map((n) => ({ x: PUESTOS_EL_CAIRO[n]![0], z: PUESTOS_EL_CAIRO[n]![1], orientacion: Math.PI, delante: delanteDe(1.4) })),
    puesteros: PUESTOS_EL_CAIRO.map(([x, z]) => ({ x: x - 0.05, z: z + 1.72, rumbo: Math.PI, alza: 0.25 })),
    gorros: 0.65,
  },
  // Tokio: la Puerta del Trueno, la calle de tiendas y el patio de la pagoda.
  tokio: {
    indice: INDICE_TOKIO,
    centro: CENTRO_TOKIO,
    y: SUELO_TOKIO,
    zona: { x0: -62, x1: 56, z0: -200, z1: -38 },
    miradores: [
      ...mirando({ x: 0, z: KAMINARIMON.z }, [0, -140], [-14, -142], [15, -138]),
      ...mirando(TORRE, [2, -52], [-14, -56], [16, -54], [-28, -48], [26, -62], [0, -64]),
      ...mirando(TORII, [-56, -42]),
      ...mirando({ x: HONDO.cuerpo.x0, z: -5 }, [42, -44], [50, -52]),
      ...mirando({ x: 0, z: -170 }, [16, -158], [-18, -160]),
    ],
    corrillos: [{ x: 24, z: -146 }, { x: -26, z: -128 }, { x: 28, z: -80 }],
    // Dos tiendas de Nakamise, una a cada lado de la calle.
    puestos: [
      { x: NAKAMISE.x0, z: -96, orientacion: aLaIzquierda, delante: delanteDe(0) },
      { x: -NAKAMISE.x0, z: -84, orientacion: aLaDerecha, delante: delanteDe(0) },
    ],
    gorros: 0.3,
  },
  // Río: la plaza del pie del Corcovado, con los Arcos da Lapa y la carroza.
  rio: {
    indice: INDICE_RIO,
    centro: CENTRO_RIO,
    y: SUELO_RIO,
    zona: { x0: -52, x1: 52, z0: -225, z1: -56 },
    miradores: [
      ...mirando(TORRE, [0, -66], [-10, -74], [10, -80], [-4, -94], [6, -106]),
      ...mirando({ x: 0, z: ARCOS_LAPA.z }, [-6, -140], [10, -138], [-26, -136]),
      ...mirando(CARROZA, [17, -146], [34, -150], [17, -160]),
      ...mirando(TRENCITO, [-32, -69]),
      ...mirando({ x: 0, z: -195 }, [18, -180], [-18, -182]),
    ],
    corrillos: [{ x: 18, z: -170 }, { x: -22, z: -158 }, { x: 22, z: -64 }],
    gorros: 0.45,
  },
  // Sídney: el muelle, con el faro, la furgoneta y la torre del socorrista.
  sidney: {
    indice: INDICE_SIDNEY,
    centro: CENTRO_SIDNEY,
    y: SUELO_SIDNEY,
    zona: { x0: -52, x1: 52, z0: -245, z1: -88 },
    miradores: [
      ...mirando(TORRE, [0, -98], [-14, -102], [14, -106], [-6, -118], [20, -122], [-26, -108]),
      ...mirando(FARO, [34, -158], [36, -138]),
      ...mirando(FURGONETA, [-16, -162]),
      ...mirando(SOCORRISTA, [-34, -130]),
      ...mirando(SENAL_CANGURO, [12, -170]),
      ...mirando({ x: 0, z: -215 }, [18, -200], [-18, -204]),
    ],
    corrillos: [{ x: 20, z: -184 }, { x: -20, z: -184 }, { x: 22, z: -140 }],
    gorros: 0.55,
  },
  // Marrakech: la plaza, la puerta de la medina y la calle de los puestos.
  marrakech: {
    indice: INDICE_MARRAKECH,
    centro: CENTRO_MARRAKECH,
    y: SUELO_MARRAKECH,
    zona: { x0: -50, x1: 50, z0: -210, z1: -36 },
    miradores: [
      ...mirando({ x: 0, z: PUERTA_MEDINA.z }, [0, -130], [-16, -128], [16, -132]),
      ...mirando(TORRE, [0, -44], [-14, -42], [16, -44], [2, -58]),
      ...mirando(ALFOMBRAS, [33, -90], [26, -74]),
      ...mirando({ x: FUENTE_MARRAKECH.x, z: FUENTE_MARRAKECH.z }, [-33, -84], [-26, -86]),
      ...mirando(CALESA, [-18, -148]),
      ...mirando({ x: 0, z: -180 }, [18, -166], [-18, -168]),
    ],
    corrillos: [{ x: 18, z: -118 }, { x: -22, z: -120 }, { x: 26, z: -56 }],
    puestos: [
      { x: PUESTOS_MARRAKECH[3]![0], z: PUESTOS_MARRAKECH[3]![1], orientacion: aLaIzquierda, delante: delanteDe(PUESTO_MARRAKECH.mx) },
      { x: PUESTOS_MARRAKECH[6]![0], z: PUESTOS_MARRAKECH[6]![1], orientacion: aLaDerecha, delante: delanteDe(PUESTO_MARRAKECH.mx) },
    ],
    puesteros: [3, 6, 0, 9].map((n) => {
      const [x, z] = PUESTOS_MARRAKECH[n]!;
      return { x: x + Math.sign(x) * (PUESTO_MARRAKECH.mx + 0.4), z, rumbo: x > 0 ? aLaIzquierda : aLaDerecha, alza: 0 };
    }),
    gorros: 0.6,
  },
  // Machu Picchu: el camino inca y la plaza entre los recintos.
  machupicchu: {
    indice: INDICE_MACHU_PICCHU,
    centro: CENTRO_MACHU_PICCHU,
    y: SUELO_MACHU_PICCHU,
    zona: { x0: -48, x1: 48, z0: -212, z1: -42 },
    miradores: [
      ...mirando(TORRE, [0, -54], [-8, -62], [9, -66], [-4, -78], [6, -90]),
      ...mirando(TEMPLO_SOL, [22, -50], [26, -56]),
      ...mirando(INTIHUATANA, [-22, -50], [-26, -56]),
      ...mirando({ x: 0, z: PORTADA.z }, [0, -124], [8, -136]),
      ...mirando(BANDERA_PERU, [-3, -122]),
      ...mirando({ x: 0, z: -180 }, [16, -168], [-18, -174]),
    ],
    corrillos: [{ x: -10, z: -152 }, { x: 8, z: -100 }, { x: -12, z: -94 }],
    gorros: 0.6,
  },
  // Grecia: Plaka, al pie de la Acrópolis.
  grecia: {
    indice: INDICE_GRECIA,
    centro: CENTRO_GRECIA,
    y: SUELO_GRECIA,
    zona: { x0: -45, x1: 45, z0: PORTAL_LLEGADA_GRECIA.z - 24, z1: -58 },
    miradores: [
      ...mirando(TORRE, [0, -64], [-6, -76], [6, -86], [-4, -104], [4, -120]),
      ...mirando(VIENTOS, [-16, -112], [-20, -106]),
      ...mirando(KAPNIKAREA.cupula, [27, -142], [16, -126]),
      ...mirando(ADRIANO, [-22, -88], [-30, -90]),
      ...mirando({ x: 0, z: PORTAL_LLEGADA_GRECIA.z }, [13, -184], [-14, -186]),
    ],
    corrillos: [{ x: 14, z: -156 }, { x: -20, z: -150 }, { x: 22, z: -64 }],
    // Sentados en los bancos de mármol, de cara al medio de la calle.
    bancos: BANCOS_GRECIA.map(([x, z]) => ({ x: x + Math.sign(-x) * 0.06, z, rumbo: x < 0 ? aLaDerecha : aLaIzquierda, medio: BANCO_GRECIA.mz, alto: BANCO_GRECIA.alto })),
    // Los puestos de recuerdos: el mostrador da al medio de la calle.
    puestos: [1, 3].map((n) => ({ x: PUESTOS_GRECIA[n]![0], z: PUESTOS_GRECIA[n]![1], orientacion: PUESTOS_GRECIA[n]![0] < 0 ? aLaDerecha : aLaIzquierda, delante: delanteDe(PUESTO_GRECIA.mx) })),
    puesteros: PUESTOS_GRECIA.map(([x, z]) => ({ x: x + Math.sign(x) * (PUESTO_GRECIA.mx + 0.4), z, rumbo: x < 0 ? aLaDerecha : aLaIzquierda, alza: 0 })),
    gorros: 0.6,
  },
  // China: el pueblo del pie de la Muralla, la noche de la Fiesta de los Faroles.
  china: {
    indice: INDICE_CHINA,
    centro: CENTRO_CHINA,
    y: SUELO_CHINA,
    zona: { x0: -45, x1: 45, z0: PORTAL_LLEGADA_CHINA.z - 24, z1: -52 },
    miradores: [
      ...mirando(TORRE, [2, -62], [-7, -84], [8, -86], [-4, -98], [5, -139]),
      ...mirando({ x: 0, z: -118 }, [-24, -112], [24.5, -112], [-18, -131]),
      ...mirando(PABELLON_CHINA, [26, -131], [38, -128]),
      ...mirando({ x: (TORRE_TAMBOR.x0 + TORRE_TAMBOR.x1) / 2, z: TORRE_TAMBOR.z0 }, [-31, -106]),
      ...mirando({ x: 0, z: PAIFANG.z }, [13, -178]),
    ],
    corrillos: [{ x: 13, z: -152 }, { x: -20, z: -152 }, { x: INCENSARIO.x + 5, z: INCENSARIO.z }],
    // Sentados en los bancos, de cara al medio de la calle.
    bancos: BANCOS_CHINA.map(([x, z]) => ({ x: x + Math.sign(-x) * 0.06, z, rumbo: x < 0 ? aLaDerecha : aLaIzquierda, medio: BANCO_CHINA.mz, alto: BANCO_CHINA.alto })),
    // Los puestos de la fiesta: el mostrador da al medio de la calle.
    puestos: [1, 3].map((n) => ({ x: PUESTOS_CHINA[n]![0], z: PUESTOS_CHINA[n]![1], orientacion: PUESTOS_CHINA[n]![0] < 0 ? aLaDerecha : aLaIzquierda, delante: delanteDe(PUESTO_CHINA.mx) })),
    puesteros: PUESTOS_CHINA.map(([x, z]) => ({ x: x + Math.sign(x) * (PUESTO_CHINA.mx + 0.4), z, rumbo: x < 0 ? aLaDerecha : aLaIzquierda, alza: 0 })),
    gorros: 0.4,
  },
  // La India: el bazar del pie del Hawa Mahal, la mañana de Holi.
  india: {
    indice: INDICE_INDIA,
    centro: CENTRO_INDIA,
    y: SUELO_INDIA,
    zona: { x0: -45, x1: 45, z0: PORTAL_LLEGADA_INDIA.z - 24, z1: -52 },
    miradores: [
      ...mirando(TORRE, [3, -64], [-6, -82], [8, -100], [-4, -104], [5, -136]),
      ...mirando({ x: (ESTANQUE_INDIA.x0 + ESTANQUE_INDIA.x1) / 2, z: (ESTANQUE_INDIA.z0 + ESTANQUE_INDIA.z1) / 2 }, [-11, -120], [-25, -134], [-25, -105]),
      ...mirando(TEMPLETE_INDIA, [24, -113], [36, -131]),
      ...mirando(ELEFANTE, [20, -99], [14, -91]),
      ...mirando({ x: 0, z: PUERTA_ROSA.z }, [14, -174]),
    ],
    corrillos: [{ x: 13, z: -154 }, { x: -12, z: -142 }, { x: 6, z: -76 }],
    // Sentados en los bancos, de cara al medio de la calle.
    bancos: BANCOS_INDIA.map(([x, z]) => ({ x: x + Math.sign(-x) * 0.06, z, rumbo: x < 0 ? aLaDerecha : aLaIzquierda, medio: BANCO_INDIA.mz, alto: BANCO_INDIA.alto })),
    // Los puestos del bazar: el mostrador da al medio de la calle.
    puestos: [1, 4].map((n) => ({ x: PUESTOS_INDIA[n]![0], z: PUESTOS_INDIA[n]![1], orientacion: PUESTOS_INDIA[n]![0] < 0 ? aLaDerecha : aLaIzquierda, delante: delanteDe(PUESTO_INDIA.mx) })),
    puesteros: PUESTOS_INDIA.map(([x, z]) => ({ x: x + Math.sign(x) * (PUESTO_INDIA.mx + 0.4), z, rumbo: x < 0 ? aLaDerecha : aLaIzquierda, alza: 0 })),
    gorros: 0.3,
  },
  // México: la explanada de Chichén Itzá, la tarde del Hanal Pixán.
  mexico: {
    indice: INDICE_MEXICO,
    centro: CENTRO_MEXICO,
    y: SUELO_MEXICO,
    zona: { x0: -34, x1: 40, z0: PORTAL_LLEGADA_MEXICO.z - 24, z1: -80 },
    miradores: [
      ...mirando(TORRE, [3, -94], [-6, -104], [8, -120], [-4, -134], [5, -156]),
      ...mirando({ x: ALTARES[0]![0], z: ALTARES[0]![1] }, [-15, -181], [-13, -180.5]),
      ...mirando({ x: ALTARES[1]![0], z: ALTARES[1]![1] }, [16, -172], [18, -171.5]),
      ...mirando({ x: ALTARES[2]![0], z: ALTARES[2]![1] }, [-17, -150]),
      ...mirando({ x: ALTARES[3]![0], z: ALTARES[3]![1] }, [15, -132]),
      ...mirando(CEIBA, [-14, -112], [-22, -121]),
      ...mirando(CENOTE, [-31, -96], [-31.5, -88]),
      ...mirando(CALAVERAS, [36, -106], [31, -97]),
    ],
    corrillos: [{ x: 12, z: -198 }, { x: -10, z: -152 }, { x: 8, z: -108 }],
    // Sentados en los bancos, de cara al medio.
    bancos: BANCOS_MEXICO.map(([x, z]) => ({ x: x + Math.sign(-x) * 0.06, z, rumbo: x < 0 ? aLaDerecha : aLaIzquierda, medio: BANCO_MEXICO.mz, alto: BANCO_MEXICO.alto })),
    // Los puestos del mercado: el mostrador da al medio.
    puestos: [1, 4].map((n) => ({ x: PUESTOS_MEXICO[n]![0], z: PUESTOS_MEXICO[n]![1], orientacion: PUESTOS_MEXICO[n]![0] < 0 ? aLaDerecha : aLaIzquierda, delante: delanteDe(PUESTO_MEXICO.mx) })),
    puesteros: PUESTOS_MEXICO.map(([x, z]) => ({ x: x + Math.sign(x) * (PUESTO_MEXICO.mx + 0.4), z, rumbo: x < 0 ? aLaDerecha : aLaIzquierda, alza: 0 })),
    gorros: 0.25,
  },
};

/** Dónde está el origen de la ciudad en el mundo; null si en ese lugar no hay gente (la montaña). */
export function centroGente(lugar: string): Punto | null {
  return lugar === 'rusia' ? CENTRO_RUSIA : (CIUDADES[lugar]?.centro ?? null);
}

/** Los lugares con gente, en el orden de las pantallas. */
export const LUGARES_CON_GENTE: readonly string[] = Object.keys(CIUDADES).flatMap((c) => (c === 'grecia' ? ['rusia', c] : [c]));

/** Lo que hace falta para poner a la gente de un lugar; null si allí no hay (la cueva, la grieta y la montaña). */
export function sitioGente(lugar: string, m: Mundo): SitioGente | null {
  if (lugar === 'rusia') return sitioGenteRusia(m.sanBasilio);
  const c = CIUDADES[lugar];
  if (!c) return null;
  const { centro, y } = c;
  const v = vendedorDe(c.indice, y)!;
  // El puesto del vendedor está solo en La Expedición, pero no se cruza nunca.
  const limite: Limite = (p, h, a) => {
    const w = { x: p.x + centro.x, z: p.z + centro.z };
    const choque = m.limite(w, h, a) ?? chocaPuesto(v, w, h);
    p.x = w.x - centro.x;
    p.z = w.z - centro.z;
    return choque;
  };
  const suelo = Object.assign((x: number, z: number, techo: number) => m.suelo(x + centro.x, z + centro.z, techo), {
    grosor: (x: number, z: number, arriba: number) => m.suelo.grosor!(x + centro.x, z + centro.z, arriba),
  });
  return {
    indice: c.indice,
    y,
    entorno: { suelo, limite },
    zona: c.zona,
    miradores: c.miradores,
    corrillos: c.corrillos,
    bancos: c.bancos ?? [],
    puestos: c.puestos ?? [],
    puesteros: c.puesteros ?? [],
    vendedor: { x: v.x - centro.x, z: v.z - centro.z, orientacion: v.orientacion, delante: delanteDe(VENDEDORES.puesto.delante) },
    gorros: c.gorros,
  };
}
