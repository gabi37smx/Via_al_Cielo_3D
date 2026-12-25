/*
 * LA GENTE de las ciudades (decisión 148; Gabi, 25-dic: «las pantallas se
 * quedan muy vacías… gente que va de compras o de visita»). LÓGICA PURA: sin
 * Three.js, sin DOM y sin red.
 *
 * Cada ciudad dice por dónde se anda, qué se mira y dónde se compra (su
 * `SitioGente`); aquí se reparten los GRUPOS: la cola del puesto, las
 * familias, los turistas, los que charlan, los sentados y los que pasean.
 * Cada grupo da vueltas por su RUTA (una lista de pasos: andar o estar parado
 * haciendo algo), que sale de la semilla y del tiempo: en una sala, todos ven
 * a la misma gente en el mismo sitio.
 *
 * No son un peligro ni un obstáculo: no quitan vida, no empujan y no se choca
 * con ellos. Son ellos los que SE APARTAN (`pasoMultitud`): del jugador, de
 * los demás, de los animales y entre sí. Lo que se apartan es de cada
 * pantalla (no va por la red): solo es adorno.
 */
import { crearAzar, derivarSemilla, entre, type Azar } from './azar.ts';
import { cabeAnimal, type Entorno } from './caminos.ts';

export const GENTE = {
  /** Lo que ocupa una persona (para no meterse en nada): radio y alto (m). */
  cuerpo: { radio: 0.35, alto: 1.8 },
  /** Lo rápido que andan (m/s): de paseo; con niños, más despacio. */
  anda: { min: 1.05, max: 1.35, familia: 0.95 },
  /** Lo que tardan en girarse al cambiar de paso (s, a cada lado del cambio). */
  gira: 0.7,
  /** La cola: cuánta gente va dando la vuelta, cuántos esperan a la vez y lo que tarda cada uno en el mostrador (s). */
  cola: { personas: 6, puestos: 3, turno: 9 },
  /** El retrato: cuánto se aleja quien hace la foto (m) y lo que tarda en ir y en volver (s). */
  retrato: { lejos: 2.4, va: 2.2 },
  /**
   * APARTARSE: a cuánto se apartan de quien viene (m) y de otra persona (o de
   * alguien de su grupo), cuánto se adelantan a por dónde va (s), lo rápido
   * que se apartan y que vuelven (m/s) y lo mínimo que dejan (m).
   */
  aparta: { deTi: 1.25, deOtro: 0.75, deLosSuyos: 0.5, antes: 0.6, rapidez: 5, entreEllos: 1.4, vuelve: 1, minimo: 0.6, tope: 5 },
} as const;

type Punto = { x: number; z: number };

/** Lo que hace alguien parado. */
export type Gesto = 'mira' | 'foto' | 'retrato' | 'mapa' | 'senala' | 'selfi' | 'cola' | 'compra' | 'come' | 'charla' | 'sentado' | 'vende';
export type TipoGrupo = 'cola' | 'familia' | 'turistas' | 'charla' | 'sentados' | 'paseo' | 'vendedor';

/** Un paso de la ruta: de `a` a `b` andando, o quieto (a = b) haciendo `gesto`. `desde`: en qué segundo de la vuelta empieza. */
export interface PasoRuta {
  desde: number;
  dura: number;
  a: Punto;
  b: Punto;
  /** Hacia dónde mira (rad, 0 = +z). */
  rumbo: number;
  /** null: andando. */
  gesto: Gesto | null;
  /** Anda (o está) con la comida en la mano. */
  comida: boolean;
}
export interface Ruta {
  pasos: PasoRuta[];
  /** Lo que dura la vuelta entera (s). */
  dura: number;
}

export interface Persona {
  id: number;
  /** Mujer u hombre (cambia el peinado y el abrigo), y si es un niño. */
  mujer: boolean;
  nino: boolean;
  /** Lo alta que es (1 = lo normal). */
  escala: number;
  /** Para elegir sus colores y su ropa al dibujarla (0-1). */
  aire: readonly number[];
  gorro: boolean;
  /** Lleva una bolsa de la compra. */
  bolsa: boolean;
  /** Su sitio en el grupo: a su lado y hacia delante (m), según mira el grupo; y lo que gira respecto a él (rad). */
  lado: number;
  frente: number;
  giro: number;
}
export interface Grupo {
  tipo: TipoGrupo;
  personas: Persona[];
  ruta: Ruta;
  /** En La Expedición, con el puesto del vendedor abierto: la suya (solo la cola). */
  rutaPuesto?: Ruta;
  /** En qué segundo de su vuelta está al empezar. */
  fase: number;
  /** A qué altura están los sentados y los que venden (m sobre el suelo); 0, los que andan por él. Los de arriba no se apartan. */
  asiento: number;
}

/** Un puesto donde se compra: dónde está el que vende, hacia dónde mira y a cuánto queda el primero de la cola (m). */
export interface PuestoGente extends Punto {
  orientacion: number;
  delante: number;
}
/** Un sitio desde el que se mira algo: dónde se ponen y qué miran. */
export interface Mirador extends Punto {
  mira: Punto;
}
/** Un banco: su centro, hacia dónde mira, su medio largo y lo alto del asiento (m). */
export interface Banco extends Punto {
  rumbo: number;
  medio: number;
  alto: number;
}

/** Lo que cada ciudad dice de su gente (todo en su marco local). */
export interface SitioGente {
  /** Para la semilla (el índice de la pantalla). */
  indice: number;
  entorno: Entorno;
  /** La altura del suelo por el que andan (m del juego). */
  y: number;
  /** Por dónde se mueven. */
  zona: { x0: number; x1: number; z0: number; z1: number };
  miradores: readonly Mirador[];
  bancos: readonly Banco[];
  /** Dónde charlan los corrillos. */
  corrillos: readonly Punto[];
  /**
   * Donde compran: una cola en cada uno. Y, si la ciudad tiene vendedor, su
   * puesto: en La Expedición, la primera cola va a él (sin caseta, fuera de La
   * Expedición, esos pasean).
   */
  puestos: readonly PuestoGente[];
  vendedor?: PuestoGente;
  /** Los que venden dentro de las casetas: dónde están, hacia dónde miran y lo subidos que están (m). Los de `alza` 0 están de pie en la calle y se apartan, como todos. */
  puesteros: readonly (Punto & { rumbo: number; alza: number })[];
  /** La parte de la gente que lleva gorro (0-1): en el frío, casi toda. */
  gorros: number;
}

/* ---------- Por dónde se puede andar ---------- */

const CELDA = 0.5;
/** ¿Está libre todo lo que hay a `radio` m de (x, z)? */
export type Libre = (x: number, z: number, radio?: number) => boolean;

/**
 * Por dónde se puede andar: con el MISMO suelo y los mismos límites que el
 * jugador, en casillas de medio metro que se miran una sola vez (buscar rutas
 * pregunta miles de veces por los mismos sitios).
 */
export function crearLibre(s: Pick<SitioGente, 'entorno' | 'y' | 'zona'>): Libre {
  const { zona: Z } = s;
  const nx = Math.ceil((Z.x1 - Z.x0) / CELDA);
  const nz = Math.ceil((Z.z1 - Z.z0) / CELDA);
  const visto = new Int8Array(nx * nz); // 0: sin mirar; 1: libre; −1: no
  const celda = (i: number, k: number) => {
    if (i < 0 || k < 0 || i >= nx || k >= nz) return false;
    const n = k * nx + i;
    if (visto[n] === 0) visto[n] = cabeAnimal(s.entorno, Z.x0 + (i + 0.5) * CELDA, Z.z0 + (k + 0.5) * CELDA, s.y, GENTE.cuerpo) ? 1 : -1;
    return visto[n] === 1;
  };
  // ¿Libre con holgura (las 3 casillas de alrededor)? Entonces cabe cualquiera de hasta 1 m, sin mirar una a una.
  const holgado = new Int8Array(nx * nz);
  const HOLGURA = 3;
  const holgada = (i: number, k: number) => {
    const n = k * nx + i;
    if (holgado[n] === 0) {
      holgado[n] = 1;
      for (let a = i - HOLGURA; a <= i + HOLGURA && holgado[n] === 1; a++) for (let b = k - HOLGURA; b <= k + HOLGURA; b++) if (!celda(a, b)) holgado[n] = -1;
    }
    return holgado[n] === 1;
  };
  return (x, z, radio) => {
    const ci = Math.floor((x - Z.x0) / CELDA);
    const ck = Math.floor((z - Z.z0) / CELDA);
    if (!celda(ci, ck)) return false;
    if (radio === undefined || (radio <= 1 && holgada(ci, ck))) return true;
    // Todas las casillas que toca el círculo.
    const n = Math.ceil(radio / CELDA) + 1;
    for (let i = ci - n; i <= ci + n; i++) {
      for (let k = ck - n; k <= ck + n; k++) {
        const dx = Math.max(Math.abs(x - (Z.x0 + (i + 0.5) * CELDA)) - CELDA / 2, 0);
        const dz = Math.max(Math.abs(z - (Z.z0 + (k + 0.5) * CELDA)) - CELDA / 2, 0);
        if (Math.hypot(dx, dz) <= radio && !celda(i, k)) return false;
      }
    }
    return true;
  };
}

function rectaLibre(libre: Libre, a: Punto, b: Punto, radio: number): boolean {
  const n = Math.max(Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / CELDA), 1);
  for (let i = 0; i <= n; i++) if (!libre(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, radio)) return false;
  return true;
}

/** La red para buscar caminos: un punto por metro, mirado una sola vez para cada `libre` y cada radio. */
const RED = 1;
interface RedDePaso {
  /** 0: sin mirar; 1: se pasa; −1: no. */
  pasa: Int8Array;
  /** Los trozos cerrados que ya se han encontrado (0: ninguno): de uno no se llega a los demás, y no hay que volver a buscarlo. */
  trozo: Uint8Array;
  trozos: number;
}
const redes = new WeakMap<Libre, Map<number, RedDePaso>>();

/**
 * Por dónde ir de `a` a `b` sin tocar nada: recto, si se puede; si no, el
 * camino más corto por una red de puntos de metro en metro (A*), quitándole
 * luego las vueltas que sobran. null si no hay paso. (Antes se probaban
 * esquinas al azar: en una plaza bien, pero por las calles estrechas de
 * Marrakech o Machu Picchu tardaba segundos y a veces no salía.)
 */
function camino(libre: Libre, zona: SitioGente['zona'], a: Punto, b: Punto, radio: number): Punto[] | null {
  if (rectaLibre(libre, a, b, radio)) return [a, b];
  const nx = Math.floor((zona.x1 - zona.x0) / RED) + 1;
  const nz = Math.floor((zona.z1 - zona.z0) / RED) + 1;
  const deEsta = redes.get(libre) ?? new Map<number, RedDePaso>();
  redes.set(libre, deEsta);
  const red = deEsta.get(radio) ?? { pasa: new Int8Array(nx * nz), trozo: new Uint8Array(nx * nz), trozos: 0 };
  deEsta.set(radio, red);
  const punto = (n: number): Punto => ({ x: zona.x0 + (n % nx) * RED, z: zona.z0 + Math.floor(n / nx) * RED });
  const pasa = (n: number) => {
    if (red.pasa[n] === 0) {
      const p = punto(n);
      red.pasa[n] = libre(p.x, p.z, radio) ? 1 : -1;
    }
    return red.pasa[n] === 1;
  };
  /** Los puntos de la red a los que se llega recto desde `p` (los de alrededor). */
  const cerca = (p: Punto) => {
    const ci = Math.round((p.x - zona.x0) / RED);
    const ck = Math.round((p.z - zona.z0) / RED);
    const lista: number[] = [];
    for (let k = Math.max(ck - 1, 0); k <= Math.min(ck + 1, nz - 1); k++) {
      for (let i = Math.max(ci - 1, 0); i <= Math.min(ci + 1, nx - 1); i++) if (pasa(k * nx + i) && rectaLibre(libre, p, punto(k * nx + i), radio)) lista.push(k * nx + i);
    }
    return lista;
  };
  const salidas = cerca(a);
  const metas = new Set(cerca(b));
  // Sin sitio alrededor, o en trozos que ya se sabe que no se tocan.
  if (![...metas].some((n) => salidas.some((q) => red.trozo[n] === red.trozo[q]))) return null;
  const falta = (n: number) => {
    const p = punto(n);
    return Math.hypot(b.x - p.x, b.z - p.z);
  };
  const coste = new Map<number, number>();
  const de = new Map<number, number>();
  // Lo pendiente, por lo que promete medir (al metro): el primer montón que no esté vacío, el mejor.
  const montones: number[][] = [];
  const apuntar = (n: number, c: number, desde: number) => {
    if (c >= (coste.get(n) ?? Infinity) - 1e-9) return;
    coste.set(n, c);
    de.set(n, desde);
    (montones[Math.floor(c + falta(n))] ??= []).push(n);
  };
  for (const n of salidas) apuntar(n, Math.hypot(punto(n).x - a.x, punto(n).z - a.z), -1);
  const hechos = new Set<number>();
  let fin = -1;
  for (let q = 0; q < montones.length && fin < 0; q++) {
    for (let n = montones[q]?.pop(); n !== undefined; n = montones[q]!.pop()) {
      if (hechos.has(n)) continue;
      if (metas.has(n)) {
        fin = n;
        break;
      }
      hechos.add(n);
      const i = n % nx;
      const k = Math.floor(n / nx);
      const c = coste.get(n)!;
      for (let dk = -1; dk <= 1; dk++) {
        for (let di = -1; di <= 1; di++) {
          if ((di === 0 && dk === 0) || i + di < 0 || i + di >= nx || k + dk < 0 || k + dk >= nz) continue;
          const m = n + dk * nx + di;
          if (hechos.has(m) || !pasa(m)) continue;
          // En diagonal, sin rozar la esquina.
          if (di !== 0 && dk !== 0 && (!pasa(n + di) || !pasa(n + dk * nx))) continue;
          apuntar(m, c + Math.hypot(di, dk) * RED, n);
        }
      }
      // Lo que promete puede bajar un pelo por el redondeo: vuelve al montón que toque.
      while (q > 0 && montones[q - 1]?.length) q--;
    }
  }
  if (fin < 0) {
    if (red.trozos < 255) {
      red.trozos++;
      for (const n of hechos) red.trozo[n] = red.trozos;
    }
    return null;
  }
  const todos: Punto[] = [b];
  for (let n = fin; n >= 0; n = de.get(n)!) todos.unshift(punto(n));
  todos.unshift(a);
  // De cada punto, al más lejano al que se llega recto.
  const r: Punto[] = [a];
  for (let i = 0; i < todos.length - 1; ) {
    let k = todos.length - 1;
    while (k > i + 1 && !rectaLibre(libre, todos[i]!, todos[k]!, radio)) k--;
    if (k === i + 1 && !rectaLibre(libre, todos[i]!, todos[k]!, radio)) return null;
    r.push(todos[k]!);
    i = k;
  }
  return r;
}

/* ---------- Las rutas ---------- */

const rumboDe = (a: Punto, b: Punto) => Math.atan2(b.x - a.x, b.z - a.z);

function crearRuta(): Ruta & { andar(a: Punto, b: Punto, v: number, comida?: boolean): void; parar(p: Punto, rumbo: number, dura: number, gesto: Gesto, comida?: boolean): void } {
  const pasos: PasoRuta[] = [];
  const poner = (p: Omit<PasoRuta, 'desde'>) => {
    if (p.dura <= 1e-6) return;
    pasos.push({ ...p, desde: r.dura });
    r.dura += p.dura;
  };
  const r = {
    pasos,
    dura: 0,
    andar: (a: Punto, b: Punto, v: number, comida = false) => poner({ dura: Math.hypot(b.x - a.x, b.z - a.z) / v, a, b, rumbo: rumboDe(a, b), gesto: null, comida }),
    parar: (p: Punto, rumbo: number, dura: number, gesto: Gesto, comida = false) => poner({ dura, a: p, b: p, rumbo, gesto, comida }),
  };
  return r;
}
const soloRuta = (r: Ruta): Ruta => ({ pasos: r.pasos, dura: r.dura });

/** Una visita: de mirador en mirador (y vuelta al primero), parándose en cada uno a hacer algo. */
function rutaDeVisita(s: SitioGente, libre: Libre, azar: Azar, radio: number, v: number, paradas: number, gestos: readonly Gesto[]): Ruta | null {
  // Los miradores, barajados.
  const m = [...s.miradores];
  for (let i = m.length - 1; i > 0; i--) {
    const k = Math.floor(azar() * (i + 1));
    [m[i], m[k]] = [m[k]!, m[i]!];
  }
  const sitios: { p: Punto; mira: Punto }[] = [];
  for (const q of m) {
    if (sitios.length === paradas) break;
    // Cada grupo, un poco a un lado: que no se pongan todos en el mismo punto.
    for (let k = 0; k < 12; k++) {
      const p = { x: q.x + entre(azar, -2.5, 2.5), z: q.z + entre(azar, -2.5, 2.5) };
      if (!libre(p.x, p.z, radio)) continue;
      const antes = sitios.at(-1);
      if (antes && !camino(libre, s.zona, antes.p, p, radio)) continue;
      sitios.push({ p, mira: q.mira });
      break;
    }
  }
  if (sitios.length < 2) return null;
  const r = crearRuta();
  let gesto = Math.floor(azar() * gestos.length);
  for (let i = 0; i < sitios.length; i++) {
    const { p, mira } = sitios[i]!;
    let rumbo = rumboDe(p, mira);
    let g = gestos[gesto++ % gestos.length]!;
    if (g === 'selfi') rumbo += Math.PI; // de espaldas al monumento, para que salga
    if (g === 'retrato') {
      // Quien hace la foto se aleja hacia atrás: tiene que haber sitio.
      const L = GENTE.retrato.lejos;
      const f = { x: p.x - Math.sin(rumbo) * L, z: p.z - Math.cos(rumbo) * L };
      if (!rectaLibre(libre, p, f, radio)) g = 'foto';
    }
    r.parar(p, rumbo, g === 'retrato' ? entre(azar, 11, 14) : entre(azar, 6, 11), g);
    const c = camino(libre, s.zona, p, sitios[(i + 1) % sitios.length]!.p, radio);
    if (!c) return null;
    for (let k = 1; k < c.length; k++) r.andar(c[k - 1]!, c[k]!, v);
  }
  return soloRuta(r);
}

/** Los sitios de la cola, del mostrador hacia atrás: en diagonal y por un lado, para dejar libre la otra mitad del mostrador. */
export function sitiosDeCola(p: PuestoGente): Punto[] {
  const s = Math.sin(p.orientacion);
  const c = Math.cos(p.orientacion);
  return Array.from({ length: GENTE.cola.puestos }, (_, i) => {
    const lado = 0.65 + i * 1.05;
    const frente = p.delante + i * 0.45;
    return { x: p.x + lado * c + frente * s, z: p.z - lado * s + frente * c };
  });
}

/** La vuelta de quien compra: hace cola, compra, se va comiendo a un rato de allí y vuelve. Todas duran igual: siempre hay uno en cada sitio. */
function rutaDeCola(libre: Libre, azar: Azar, p: PuestoGente): Ruta {
  const C = GENTE.cola;
  const v = 1.25;
  const sitios = sitiosDeCola(p);
  const hacia = p.orientacion + Math.PI;
  const r = crearRuta();
  for (let i = sitios.length - 1; i >= 0; i--) {
    const aqui = sitios[i]!;
    const sigue = sitios[i - 1];
    const anda = sigue ? Math.hypot(sigue.x - aqui.x, sigue.z - aqui.z) / v : 0;
    r.parar(aqui, hacia, C.turno - anda, i === 0 ? 'compra' : 'cola');
    if (sigue) r.andar(aqui, sigue, v);
  }
  const fuera = (C.personas - C.puestos) * C.turno;
  const sale = sitios[0]!;
  const entra = sitios.at(-1)!;
  // Adónde va a comérselo: lo bastante cerca para volver a tiempo, y a la vuelta entra por el final de la cola.
  let ida: Punto[] = [sale, entra];
  let destino = entra;
  for (let k = 0; k < 80; k++) {
    const a = entre(azar, -1.2, 1.2) + p.orientacion;
    const d = entre(azar, 5, (fuera - 6) * v * 0.45);
    const q = { x: sale.x + Math.sin(a) * d, z: sale.z + Math.cos(a) * d };
    if (libre(q.x, q.z, 0.5) && rectaLibre(libre, sale, q, 0) && rectaLibre(libre, q, entra, 0)) {
      [ida, destino] = [[sale, q], q];
      break;
    }
  }
  const largo = Math.hypot(ida[1]!.x - sale.x, ida[1]!.z - sale.z) + Math.hypot(destino.x - entra.x, destino.z - entra.z);
  r.andar(sale, ida[1]!, v, true);
  r.parar(destino, rumboDe(sale, destino) + entre(azar, -1.5, 1.5), fuera - largo / v, 'come', true);
  r.andar(destino, entra, v);
  return soloRuta(r);
}

/* ---------- Los grupos ---------- */

/** La gente de una ciudad para una semilla. El orden importa: en calidad baja solo salen los primeros grupos. */
export function generarGente(semilla: number, s: SitioGente, libre: Libre = crearLibre(s)): Grupo[] {
  const azar = crearAzar(derivarSemilla(semilla, 7000 + s.indice));
  const grupos: Grupo[] = [];
  let id = 0;
  const persona = (o: Partial<Persona> = {}): Persona => {
    const mujer = o.mujer ?? azar() < 0.5;
    return {
      id: id++,
      mujer,
      nino: false,
      escala: entre(azar, 0.96, 1.06) * (mujer ? 0.97 : 1.02),
      aire: Array.from({ length: 6 }, () => azar()),
      gorro: azar() < s.gorros,
      bolsa: false,
      lado: 0,
      frente: 0,
      giro: 0,
      ...o,
    };
  };
  const nino = (o: Partial<Persona>) => persona({ nino: true, escala: entre(azar, 0.6, 0.76), ...o });
  const poner = (tipo: TipoGrupo, personas: Persona[], ruta: Ruta | null, mas: Partial<Grupo> = {}) => {
    if (ruta) grupos.push({ tipo, personas, ruta, fase: azar() * ruta.dura, asiento: 0, ...mas });
  };
  // Los demás no cruzan por las colas ni por los corrillos.
  const ocupados: (Punto & { r: number })[] = [...s.puestos, ...(s.vendedor ? [s.vendedor] : [])].flatMap(sitiosDeCola).map((p) => ({ ...p, r: 0.7 }));
  for (const c of s.corrillos) ocupados.push({ ...c, r: 1.4 });
  const paso: Libre = (x, z, r = 0) => ocupados.every((o) => Math.hypot(x - o.x, z - o.z) > o.r + r) && libre(x, z, r);
  const visita = (personas: Persona[], tipo: TipoGrupo, radio: number, v: number, paradas: number, gestos: readonly Gesto[]) => {
    // Si no sale (algún trozo no tiene paso), otra; en la última, con dos paradas basta.
    let ruta: Ruta | null = null;
    for (let k = 0; !ruta && k < 6; k++) ruta = rutaDeVisita(s, paso, azar, radio, v, k < 5 ? paradas : 2, gestos);
    poner(tipo, personas, ruta);
  };
  const ritmo = () => entre(azar, GENTE.anda.min, GENTE.anda.max);

  const cola = (puesto: PuestoGente | undefined, vendedor?: PuestoGente) => {
    if (!puesto) return;
    for (let i = 0; i < GENTE.cola.personas; i++) {
      const ruta = rutaDeCola(libre, azar, puesto);
      const rutaPuesto = vendedor && rutaDeCola(libre, azar, vendedor);
      poner('cola', [persona()], ruta, { fase: i * GENTE.cola.turno, ...(rutaPuesto && { rutaPuesto }) });
    }
  };
  const familia = (hijos: number) => {
    const p = [persona({ mujer: false, lado: 0.65 }), persona({ mujer: true, lado: -0.65, bolsa: azar() < 0.5 }), nino({})];
    if (hijos > 1) p.push(nino({ frente: -0.75, lado: 0.2 }));
    visita(p, 'familia', 1, GENTE.anda.familia, 3, ['retrato', 'mira', 'senala']);
  };
  const pareja = () => visita([persona({ lado: 0.35 }), persona({ lado: -0.35 })], 'turistas', 0.75, ritmo(), 4, ['selfi', 'mapa', 'foto', 'senala']);
  const corrillo = (c: Punto | undefined, cuantos: number) => {
    if (!c || !libre(c.x, c.z, 1.1)) return;
    const vuelta = azar() * Math.PI * 2;
    const p = Array.from({ length: cuantos }, (_, i) => {
      const a = vuelta + (i * Math.PI * 2) / cuantos;
      return persona({ lado: Math.cos(a) * 0.72, frente: Math.sin(a) * 0.72, giro: Math.atan2(-Math.cos(a), -Math.sin(a)) });
    });
    const r = crearRuta();
    r.parar(c, 0, 60, 'charla');
    poner('charla', p, soloRuta(r));
  };
  const sentados = (b: Banco | undefined, cuantos: number) => {
    if (!b) return;
    const r = crearRuta();
    r.parar(b, b.rumbo, 60, 'sentado');
    const p = Array.from({ length: cuantos }, (_, i) => persona({ lado: cuantos === 1 ? b.medio * 0.4 : (i * 2 - 1) * b.medio * 0.47, frente: 0.05 }));
    poner('sentados', p, soloRuta(r), { asiento: b.alto });
  };
  const solo = (gestos: readonly Gesto[], bolsa = false) => visita([persona({ bolsa })], bolsa ? 'paseo' : 'turistas', 0.35, ritmo(), 4, gestos);

  // Sin caseta en la ciudad: los que compran pasean y, en La Expedición, hacen cola en el puesto del vendedor.
  const compradores = (vendedor: PuestoGente) => {
    for (let i = 0; i < GENTE.cola.personas; i++) {
      let ruta: Ruta | null = null;
      for (let k = 0; !ruta && k < 6; k++) ruta = rutaDeVisita(s, paso, azar, 0.35, ritmo(), k < 5 ? 4 : 2, ['mira', 'senala']);
      poner('cola', [persona()], ruta, { fase: i * GENTE.cola.turno, rutaPuesto: rutaDeCola(libre, azar, vendedor) });
    }
  };

  if (!s.puestos[0] && s.vendedor) compradores(s.vendedor);
  else cola(s.puestos[0], s.vendedor);
  for (const q of s.puesteros) {
    const r = crearRuta();
    r.parar(q, q.rumbo, 60, 'vende');
    poner('vendedor', [persona({ mujer: false, escala: 0.96 })], soloRuta(r), { asiento: q.alza });
  }
  familia(2);
  corrillo(s.corrillos[0], 3);
  pareja();
  sentados(s.bancos[0], 2);
  solo(['mapa', 'foto', 'mira']);
  familia(1);
  solo(['mira'], true);
  pareja();
  sentados(s.bancos[1], 1);
  corrillo(s.corrillos[1], 2);
  solo(['foto', 'senala', 'selfi']);
  sentados(s.bancos[2], 2);
  cola(s.puestos[1]);
  familia(2);
  solo(['mira', 'mapa'], true);
  pareja();
  corrillo(s.corrillos[2], 3);
  // Donde no hay segunda caseta, más visitantes: que no se quede vacío.
  if (!s.puestos[1]) {
    familia(1);
    pareja();
    solo(['mapa', 'foto', 'senala']);
  }
  return grupos;
}

/* ---------- Dónde está cada uno ---------- */

/** Dónde está alguien y qué hace (en el marco de la ciudad; el rumbo, 0 = +z). */
export interface PosePersona {
  x: number;
  z: number;
  rumbo: number;
  /** null: andando. */
  gesto: Gesto | null;
  /** Segundos que lleva en este paso (para los gestos) y lo que le queda. */
  lleva: number;
  queda: number;
  comida: boolean;
  /** El que hace la foto del retrato. */
  fotografo: boolean;
}

const suave = (q: number) => {
  const t = Math.min(Math.max(q, 0), 1);
  return t * t * (3 - 2 * t);
};
const vuelta = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** El paso de la ruta en el segundo `t` de la vuelta (búsqueda por mitades: los pasos van en orden). */
function pasoEn(r: Ruta, t: number): number {
  let a = 0;
  let b = r.pasos.length - 1;
  while (a < b) {
    const m = (a + b + 1) >> 1;
    if (r.pasos[m]!.desde <= t) a = m;
    else b = m - 1;
  }
  return a;
}

/** Dónde está la persona `i` del grupo en `tiempo` (s), sin contar lo que se aparte. */
export function posePersona(g: Grupo, i: number, tiempo: number, conPuesto = false): PosePersona {
  const r = (conPuesto && g.rutaPuesto) || g.ruta;
  const n = r.pasos.length;
  const t = (((tiempo + g.fase) % r.dura) + r.dura) % r.dura;
  const k = pasoEn(r, t);
  const p = r.pasos[k]!;
  const lleva = t - p.desde;
  const queda = p.dura - lleva;
  const q = Math.min(lleva / p.dura, 1);
  // El rumbo: cerca de los cambios de paso, girando poco a poco del de antes al de después.
  let rumbo = p.rumbo;
  if (n > 1) {
    const antes = r.pasos[(k + n - 1) % n]!;
    const despues = r.pasos[(k + 1) % n]!;
    const vA = Math.min(GENTE.gira, p.dura / 2, antes.dura / 2);
    const vD = Math.min(GENTE.gira, p.dura / 2, despues.dura / 2);
    if (lleva < vA) rumbo = antes.rumbo + vuelta(p.rumbo - antes.rumbo) * suave(0.5 + lleva / vA / 2);
    else if (queda < vD) rumbo = p.rumbo + vuelta(despues.rumbo - p.rumbo) * suave(0.5 - queda / vD / 2);
  }
  const yo = g.personas[i]!;
  let { lado, frente } = yo;
  let giro = yo.giro;
  // El retrato: el primero se aleja a hacer la foto; los demás se dan la vuelta, de espaldas al monumento.
  const retrato = p.gesto === 'retrato';
  if (retrato) {
    const R = GENTE.retrato;
    const w = suave(Math.min(lleva - GENTE.gira, queda - GENTE.gira) / R.va);
    if (i === 0) {
      lado *= 1 - w;
      frente -= R.lejos * w;
    } else giro += Math.PI * w;
  }
  const s = Math.sin(rumbo);
  const c = Math.cos(rumbo);
  return {
    x: p.a.x + (p.b.x - p.a.x) * q + lado * c + frente * s,
    z: p.a.z + (p.b.z - p.a.z) * q - lado * s + frente * c,
    rumbo: rumbo + giro,
    gesto: p.gesto,
    lleva,
    queda,
    comida: p.comida,
    fotografo: retrato && i === 0,
  };
}

/** ¿Salta el flash en este momento? (uno cada 3 s mientras hace la foto, ya colocado) */
export function hayFlash(p: PosePersona): boolean {
  if (p.gesto !== 'foto' && p.gesto !== 'selfi' && !p.fotografo) return false;
  const margen = p.fotografo ? GENTE.gira + GENTE.retrato.va : 1.2;
  return p.lleva > margen && p.queda > margen && (p.lleva - margen) % 3 < 0.12;
}

/* ---------- Apartarse ---------- */

/** Alguien de quien se apartan: tú, los demás escaladores, el lobo, los animales (en el marco de la ciudad). */
export interface Estorbo extends Punto {
  vx: number;
  vz: number;
  /** Lo que ocupa de más que una persona (m): de un camello hay que apartarse más. Sin él, 0. */
  gordo?: number;
}
export interface EnLaMultitud {
  grupo: Grupo;
  persona: Persona;
  /** Dónde está ahora, con lo que se ha apartado. */
  pose: PosePersona;
  dx: number;
  dz: number;
}

export function crearMultitud(grupos: readonly Grupo[]): EnLaMultitud[] {
  return grupos.flatMap((grupo) => grupo.personas.map((persona, i) => ({ grupo, persona, pose: posePersona(grupo, i, 0), dx: 0, dz: 0 })));
}

/** Un paso: cada uno a su sitio de la ruta y, si alguien viene o está encima, se aparta (por donde se puede andar); luego vuelve. */
export function pasoMultitud(m: readonly EnLaMultitud[], tiempo: number, dt: number, estorbos: readonly Estorbo[], libre: Libre, conPuesto = false): void {
  const A = GENTE.aparta;
  for (const e of m) {
    const base = posePersona(e.grupo, e.grupo.personas.indexOf(e.persona), tiempo, conPuesto);
    e.pose = base;
    if (e.grupo.asiento > 0) continue;
    const x = base.x + e.dx;
    const z = base.z + e.dz;
    let mx = 0;
    let mz = 0;
    for (const o of estorbos) {
      // Lo más cerca que va a pasar en un momento, si sigue por donde va.
      const v2 = o.vx * o.vx + o.vz * o.vz;
      const t = v2 > 0.25 ? Math.min(Math.max(((x - o.x) * o.vx + (z - o.z) * o.vz) / v2, 0), A.antes) : 0;
      let ax = x - (o.x + o.vx * t);
      let az = z - (o.z + o.vz * t);
      const d = Math.hypot(ax, az);
      const deTi = A.deTi + (o.gordo ?? 0);
      if (d >= deTi) continue;
      if (d < 0.1) {
        // De frente: a un lado (siempre el mismo para cada uno).
        const v = Math.sqrt(v2) || 1;
        const s = e.persona.id % 2 ? 1 : -1;
        [ax, az] = v2 > 0.25 ? [(-o.vz / v) * s, (o.vx / v) * s] : [s, 0];
      }
      const l = Math.hypot(ax, az) || 1;
      const f = A.rapidez * Math.min((deTi - d) / 0.3, 1);
      mx += (ax / l) * f;
      mz += (az / l) * f;
    }
    const tuyo = mx !== 0 || mz !== 0;
    for (const o of m) {
      if (o === e) continue;
      const ax = x - o.pose.x;
      const az = z - o.pose.z;
      const tope = o.grupo === e.grupo ? A.deLosSuyos : A.deOtro;
      if (Math.abs(ax) >= tope || Math.abs(az) >= tope) continue;
      const d = Math.hypot(ax, az);
      if (d >= tope) continue;
      const s = e.persona.id < o.persona.id ? 1 : -1;
      const [ux, uz] = d < 0.05 ? [s, 0] : [ax / d, az / d];
      const f = A.entreEllos * Math.min((tope - d) / 0.2, 1);
      // Un poco también de lado: dos que se cruzan de frente se rodean por el mismo lado.
      mx += (ux + uz * 0.6) * f;
      mz += (uz - ux * 0.6) * f;
    }
    const l = Math.hypot(mx, mz);
    if (l > A.rapidez) [mx, mz] = [(mx / l) * A.rapidez, (mz / l) * A.rapidez];
    const lejos = Math.hypot(e.dx, e.dz);
    if (!tuyo && lejos > 0) {
      // Ya no viene nadie: vuelve a su sitio (rodeando a los demás), si no se mete encima de quien le ha hecho apartarse.
      const v = Math.min(A.vuelve, lejos / Math.max(dt, 1e-3));
      const hx = (-e.dx / lejos) * v;
      const hz = (-e.dz / lejos) * v;
      if (estorbos.every((o) => Math.hypot(x + hx * dt - o.x, z + hz * dt - o.z) > A.deTi + (o.gordo ?? 0) + 0.1)) [mx, mz] = [mx + hx, mz + hz];
    }
    const mover = (qx: number, qz: number) => {
      const nx = x + qx * dt;
      const nz = z + qz * dt;
      const ndx = nx - base.x;
      const ndz = nz - base.z;
      if (Math.hypot(ndx, ndz) > A.tope && Math.hypot(ndx, ndz) > lejos) return false;
      if (!libre(nx, nz)) return false;
      e.dx = ndx;
      e.dz = ndz;
      return true;
    };
    if ((mx !== 0 || mz !== 0) && !mover(mx, mz) && !mover(mx, 0)) mover(0, mz);
    // Lo mínimo: nunca encima de ti (si vas muy deprisa, de golpe a un lado).
    if (tuyo) {
      for (const o of estorbos) {
        const ax = base.x + e.dx - o.x;
        const az = base.z + e.dz - o.z;
        const d = Math.hypot(ax, az);
        const minimo = A.minimo + (o.gordo ?? 0);
        if (d >= minimo) continue;
        const [ux, uz] = d < 0.02 ? [1, 0] : [ax / d, az / d];
        const nx = o.x + ux * minimo;
        const nz = o.z + uz * minimo;
        if (libre(nx, nz)) [e.dx, e.dz] = [nx - base.x, nz - base.z];
      }
    }
    // Apartado en medio de algo (su sitio de la ruta ha dado la vuelta a una esquina): a su sitio, que siempre está libre.
    if ((e.dx !== 0 || e.dz !== 0) && !libre(base.x + e.dx, base.z + e.dz)) {
      const k = Math.max(1 - 3 * dt, 0);
      e.dx *= k;
      e.dz *= k;
    }
    e.pose = { ...base, x: base.x + e.dx, z: base.z + e.dz };
  }
}
