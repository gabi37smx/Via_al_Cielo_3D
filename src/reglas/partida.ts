/*
 * Las reglas de la partida (modo solo). LÓGICA PURA: sin Three.js, sin DOM y
 * sin red. Reciben el estado, dónde está el escalador y el tiempo, y devuelven
 * las JUGADAS que han ocurrido. Lo que se ve y lo que suena reacciona a esas
 * jugadas; las reglas no saben nada de pantallas.
 *
 * Números del Vía al Cielo 2D (v73): vida 100, +25 al coger los 3 fragmentos
 * de un tramo, murciélago −10, caída de más de 90 m −30, invulnerable 1,5 s
 * (90 fotogramas) tras un golpe.
 */
import type { Desvios } from './acecho.ts';
import type { EspecieGrande } from './animalGrande.ts';
import { crearAzar, derivarSemilla, entre } from './azar.ts';
import { RADIO_PARED, puntoEnAngulo, type Tramo } from './torre.ts';
import { perfilEsquiva, zEsquiva, type Estorbo, type Perfil } from './esquivar.ts';
import { aMundo, dCara, type Ladera } from './ladera.ts';
import { AIRE, posicionAguila, type Aguila } from './aire.ts';
import { GALLOS, posicionGallo, type Gallo } from './gallos.ts';
import { CUERVOS, posicionCuervo, type Cuervo } from './cuervos.ts';
import { GRULLAS, posicionGrulla, type Grulla } from './grullas.ts';
import { TUCANES, posicionTucan, type Tucan } from './tucanes.ts';
import { LLAMAS, golpeaLlama, type Llama } from './llamas.ts';
import { ZORROS, golpeaZorro, type Zorro } from './zorros.ts';
import { PANDAS, golpeaPanda, type Panda } from './pandas.ts';
import { JAGUARES, golpeaJaguar, type Jaguar } from './jaguares.ts';
import { MONOS, golpeaMono, type Mono } from './monos.ts';
import { CANGUROS, golpeaCanguro, type Canguro } from './canguros.ts';
import { RATAS, muerdeRata, type Rata } from './ratas.ts';
import { GATOS, aranaGato, type Gato } from './gatos.ts';
import { CAMELLOS, golpeaCamello, type Camello } from './camellos.ts';
import { claveAve, huyendo, type Espantadas, type TipoAve } from './espanto.ts';

export const REGLAS = {
  vidaInicial: 100,
  vidaMaxima: 100,
  fragmentosPorTramo: 3,
  vidaPorFragmentos: 25,
  caidaPeligrosa: 90,
  danioCaida: 30,
  danioMurcielago: 10,
  invulnerabilidad: 1.5,
  /**
   * Murciélagos en el tramo de la cueva. El 2D tenía 25, pero la pared del
   * pozo (12 m de radio) da 2,4 veces más vuelta que la columna: con 25 el
   * escalador del ordenador (que no esquiva) recibía 0,7 golpes por subida.
   * Con 40 vuelve a ~2 (200 torres simuladas): un primer tramo suave.
   */
  murcielagosCueva: 40,
  /**
   * En la grieta, menos: el 2D tenía 15 en vez de 25 (la cueva clara da un
   * respiro). La misma proporción sobre los 40 de la cueva: 24.
   */
  murcielagosGrieta: 24,
  /** Distancia (m) al centro del cuerpo para coger un fragmento. */
  radioRecoger: 1.1,
  /** Distancia (m) entre el murciélago y el centro del cuerpo para que golpee. */
  radioGolpe: 0.8,
  /** Altura del centro del cuerpo sobre los pies (m). */
  centroCuerpo: 0.9,
} as const;

export interface Punto {
  x: number;
  y: number;
  z: number;
}

export interface Fragmento extends Punto {
  id: number;
}

export interface Murcielago {
  id: number;
  /** Altura media de vuelo (m). */
  y: number;
  /** Radio de su vuelta alrededor del pozo (m). */
  radio: number;
  fase: number;
  /** Velocidad angular (rad/s); el signo es el sentido. */
  velocidad: number;
  /** Cuánto sube y baja mientras vuela (m). */
  vaiven: number;
  /**
   * Si va en línea recta de lado a lado (los rat penats del Palau, decisión
   * 054): de x0 a x1 y vuelta, a esa z (mundo); `velocidad` son sus m/s y
   * `fase`, dónde empieza (rad). Sin ella, da vueltas al pozo (`radio`).
   */
  recta?: { x0: number; x1: number; z: number };
  /**
   * Dando vueltas al pozo: para rodear los salientes por dentro (decisión
   * 086; u, lo andado por la pared; z, el radio). Sin él, nada que esquivar.
   */
  esquiva?: Perfil;
}

/**
 * Un fragmento por cada tercio del tramo, flotando sobre un saliente al azar
 * de ese tercio. Misma semilla → mismos fragmentos (también en la carrera).
 */
export function generarFragmentos(semilla: number, tramo: Tramo): Fragmento[] {
  const azar = crearAzar(derivarSemilla(semilla, 1000 + tramo.indice));
  const n = REGLAS.fragmentosPorTramo;
  const alto = tramo.rellano - tramo.base;
  const fragmentos: Fragmento[] = [];
  for (let i = 0; i < n; i++) {
    const desde = tramo.base + (alto * i) / n;
    const hasta = tramo.base + (alto * (i + 1)) / n;
    const candidatos = tramo.salientes.filter((s) => s.y > desde + 5 && s.y < hasta);
    if (candidatos.length === 0) continue;
    const s = candidatos[Math.floor(azar() * candidatos.length)]!;
    fragmentos.push({
      id: tramo.indice * 10 + i,
      ...puntoEnAngulo(s.angulo, RADIO_PARED - 0.8),
      y: s.y + 1.2,
    });
  }
  return fragmentos;
}

/** Lo mismo en la ladera: uno por tercio, flotando sobre un saliente (ids 20, 21, 22). */
export function generarFragmentosLadera(semilla: number, l: Ladera): Fragmento[] {
  const azar = crearAzar(derivarSemilla(semilla, 1000 + l.indice));
  const n = REGLAS.fragmentosPorTramo;
  const alto = l.rellano - l.base;
  const fragmentos: Fragmento[] = [];
  for (let i = 0; i < n; i++) {
    const desde = l.base + (alto * i) / n;
    const hasta = l.base + (alto * (i + 1)) / n;
    const candidatos = l.salientes.filter((s) => s.y > desde + 5 && s.y < hasta && s.tipo !== 'descansillo');
    if (candidatos.length === 0) continue;
    const s = candidatos[Math.floor(azar() * candidatos.length)]!;
    fragmentos.push({ id: l.indice * 10 + i, ...aMundo(l, dCara(s.y) - 0.8, s.u), y: s.y + 1.2 });
  }
  return fragmentos;
}

/** Murciélagos dando vueltas al pozo pegados a la pared, repartidos por la altura del tramo. */
export function generarMurcielagos(semilla: number, tramo: Tramo, cantidad: number): Murcielago[] {
  const azar = crearAzar(derivarSemilla(semilla, 2000 + tramo.indice));
  const desde = tramo.base + 12; // el suelo de salida, tranquilo
  const hasta = tramo.rellano - 6;
  const estorbos = estorbosPozo(tramo);
  return Array.from({ length: cantidad }, (_, i) => {
    // Repartidos a lo alto (una franja cada uno) para que no se amontonen.
    const y = desde + ((hasta - desde) * (i + azar())) / cantidad;
    // Vuelan pegados a la pared, por donde pasa el escalador (que pisa el
    // saliente a ~1 m de la roca). Si pasan lejos casi nunca tocan.
    const radio = entre(azar, RADIO_PARED - 1.6, RADIO_PARED - 0.4);
    const fase = azar() * Math.PI * 2;
    // Se elige la rapidez en m/s y se pasa a vueltas: a 11 m del eje, los
    // rad/s de la columna (a 4 m) les hacían ir al triple.
    const rapidez = entre(azar, 2, 4);
    const sentido = azar() < 0.5 ? -1 : 1;
    const m: Murcielago = { id: tramo.indice * 100 + i, y, radio, fase, velocidad: (sentido * rapidez) / radio, vaiven: entre(azar, 0.3, 0.9) };
    const r = RADIO_MURCIELAGO;
    m.esquiva = perfilEsquiva(estorbos, 0, VUELTA_POZO, () => [m.y - m.vaiven - r, m.y + m.vaiven + r], r, VUELTA_POZO);
    return m;
  });
}

/** Lo que ocupa un murciélago con las alas (m): de ahí lo que se aparta de los salientes (decisión 086). */
const RADIO_MURCIELAGO = 0.35;
/** Una vuelta entera a la pared del pozo (m). */
const VUELTA_POZO = 2 * Math.PI * RADIO_PARED;

/** Lo que sale de la pared del pozo, en lo andado por ella (u) y el radio (z: hacia la pared, más grande). */
function estorbosPozo(tramo: Tramo): Estorbo[] {
  return tramo.salientes.map((s) => {
    const fuera = RADIO_PARED - s.fondo;
    // El ancho, visto desde el borde de dentro (ahí abarca más ángulo que en la pared).
    const medio = Math.atan2(s.ancho / 2, fuera) * RADIO_PARED;
    const u = ((((s.angulo % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) * RADIO_PARED);
    return { u0: u - medio, u1: u + medio, y0: s.y - s.grosor, y1: s.y, fuera };
  });
}

/** Murciélagos de cada tramo (0 = la cueva, 1 = la grieta; fuera, en la montaña, ninguno). */
export function murcielagosDelTramo(indice: number): number {
  return indice === 0 ? REGLAS.murcielagosCueva : indice === 1 ? REGLAS.murcielagosGrieta : 0;
}

/** Dónde va de su recta (m desde x0) y hacia qué lado (+1 hacia x1, −1 de vuelta). */
function enLaRecta(m: Murcielago, r: { x0: number; x1: number }, tiempo: number): { x: number; sentido: 1 | -1 } {
  const largo = Math.max(r.x1 - r.x0, 1e-6);
  const s = (((m.fase / (Math.PI * 2)) * 2 * largo + m.velocidad * tiempo) % (2 * largo) + 2 * largo) % (2 * largo);
  return s < largo ? { x: r.x0 + s, sentido: 1 } : { x: r.x1 - (s - largo), sentido: -1 };
}

/** Hacia dónde mira el murciélago al volar (rad alrededor de y, 0 = +z): hacia donde va. */
export function rumboMurcielago(m: Murcielago, tiempo: number): number {
  if (m.recta) return enLaRecta(m, m.recta, tiempo).sentido > 0 ? Math.PI / 2 : -Math.PI / 2;
  const a = m.fase + m.velocidad * tiempo;
  const s = Math.sign(m.velocidad) || 1;
  return Math.atan2(-Math.sin(a) * s, Math.cos(a) * s);
}

export function posicionMurcielago(m: Murcielago, tiempo: number): Punto {
  if (m.recta) {
    return { x: enLaRecta(m, m.recta, tiempo).x, y: m.y + Math.sin(tiempo * 2.1 + m.fase) * m.vaiven, z: m.recta.z };
  }
  const a = m.fase + m.velocidad * tiempo;
  // Pegado a la pared o, donde sale un saliente, rodeándolo por dentro (decisión 086).
  const radio = Math.min(m.radio, zEsquiva(m.esquiva, a * RADIO_PARED));
  return {
    x: Math.cos(a) * radio,
    y: m.y + Math.sin(tiempo * 2.1 + m.fase) * m.vaiven,
    z: Math.sin(a) * radio,
  };
}

/** ¿Pasa algún murciélago a menos de `radio` m de (x, y, z)? (para que se le oiga venir) */
export function murcielagoCerca(murcielagos: Murcielago[], tiempo: number, x: number, y: number, z: number, radio: number): boolean {
  for (const m of murcielagos) {
    if (Math.abs(m.y - y) > radio + 1) continue;
    const p = posicionMurcielago(m, tiempo);
    if (Math.hypot(p.x - x, p.y - y, p.z - z) < radio) return true;
  }
  return false;
}

export interface Partida {
  vida: number;
  /** Segundos de invulnerabilidad que quedan tras un golpe. */
  invulnerable: number;
  tiempo: number;
  alturaMaxima: number;
  recogidos: number[];
  /** Tramos en los que ya se dio la vida por los 3 fragmentos. */
  bonusDados: number[];
  golpes: number;
  terminada: boolean;
  /** Las caídas peligrosas que aún no quitan vida porque el lobo te rescata (La Expedición, decisión 113); sin ellas, ninguna. */
  rescatesCaida?: number;
}

export type Jugada =
  | { tipo: 'fragmento'; id: number; enTramo: number }
  | { tipo: 'vidaExtra'; cantidad: number }
  | { tipo: 'golpe'; danio: number; animal: 'murcielago' | 'aguila' | 'oso' | 'gallo' | 'cuervo' | 'rata' | 'gato' | 'camello' | 'canguro' | 'mono' | 'llama' | 'zorro' | 'buho' | 'panda' | 'pavo' | 'jaguar' | 'grulla' | 'tucan' | EspecieGrande }
  | { tipo: 'caida'; metros: number; danio: number }
  | { tipo: 'rescateCaida'; metros: number }
  | { tipo: 'fin' };

/** Dónde está el escalador en este paso y si acaba de aterrizar. */
export interface Situacion extends Punto {
  /** Metros que ha caído si acaba de aterrizar; 0 si no. */
  aterrizaje: number;
}

export interface Peligros {
  fragmentos: Fragmento[];
  murcielagos: Murcielago[];
  /** Las águilas de la montaña (reglas/aire.ts); sin ellas, ninguna. */
  aguilas?: Aguila[];
  /** Los gallos voladores de la Torre Eiffel (reglas/gallos.ts); sin ellos, ninguno. */
  gallos?: Gallo[];
  /** Los cuervos de The Shard (reglas/cuervos.ts); sin ellos, ninguno. */
  cuervos?: Cuervo[];
  /** Las ratas de Nueva York (reglas/ratas.ts); sin ellas, ninguna. */
  ratas?: Rata[];
  /** Los gatos de Roma (reglas/gatos.ts); sin ellos, ninguno. */
  gatos?: Gato[];
  /** Los camellos de El Cairo (reglas/camellos.ts); sin ellos, ninguno. */
  camellos?: Camello[];
  /** Las grullas de Tokio (reglas/grullas.ts); sin ellas, ninguna. */
  grullas?: Grulla[];
  /** Los tucanes de Río (reglas/tucanes.ts); sin ellos, ninguno. */
  tucanes?: Tucan[];
  /** Los canguros de Sídney (reglas/canguros.ts); sin ellos, ninguno. */
  canguros?: Canguro[];
  /** Los monos de Marrakech (reglas/monos.ts); sin ellos, ninguno. */
  monos?: Mono[];
  /** Las llamas de Machu Picchu (reglas/llamas.ts); sin ellas, ninguna. */
  llamas?: Llama[];
  /** Los zorros de Rusia (reglas/zorros.ts); sin ellos, ninguno. */
  zorros?: Zorro[];
  /** El zorro que está en el aire saltando sobre este jugador (su id): golpea con el salto, no de cerca (decisión 146). */
  zorroEnElAire?: number | null;
  /** Los pandas de China (decisión 151) y el que rueda hacia este jugador (su id): ese golpea rodando, no de cerca. */
  pandas?: Panda[];
  pandaRodando?: number | null;
  /** Los jaguares de México (decisión 153) y el que está clavado porque este jugador lo mira (su id): ese no golpea. */
  jaguares?: Jaguar[];
  jaguarQuieto?: number | null;
  /** Lo que se han desviado de su recta a por este jugador las ratas, los gatos, los camellos, los canguros, los monos, las llamas y los zorros (su acecho, decisión 112); sin él, ninguno. */
  desvios?: Desvios;
  /** Las aves que ha espantado el lobo de este jugador (decisión 118): mientras huyen, no golpean. Sin ellas, ninguna. */
  espantadas?: Espantadas;
}

/** Un ave que pasa cerca: cuál es y dónde está. */
export interface AveCerca {
  tipo: TipoAve;
  clave: string;
  x: number;
  y: number;
  z: number;
  distancia: number;
}

/**
 * Las aves (murciélagos, águilas, gallos, cuervos, grullas y tucanes) a menos de `radio` m de
 * `punto`, de la más cerca a la más lejos, sin las que ya huyen (decisión 118).
 */
export function avesCerca(mundo: Peligros, tiempo: number, punto: Punto, radio: number): AveCerca[] {
  const hay: AveCerca[] = [];
  const mirar = <T extends { y: number }>(tipo: TipoAve, lista: readonly T[] | undefined, posicion: (a: T, t: number) => Punto) => {
    (lista ?? []).forEach((a, i) => {
      if (Math.abs(a.y - punto.y) > radio + 3) return;
      const clave = claveAve(tipo, i);
      if (huyendo(mundo.espantadas, clave, tiempo)) return;
      const p = posicion(a, tiempo);
      const d = distancia(punto, p);
      if (d <= radio) hay.push({ tipo, clave, x: p.x, y: p.y, z: p.z, distancia: d });
    });
  };
  mirar('murcielago', mundo.murcielagos, posicionMurcielago);
  mirar('aguila', mundo.aguilas, posicionAguila);
  mirar('gallo', mundo.gallos, posicionGallo);
  mirar('cuervo', mundo.cuervos, posicionCuervo);
  mirar('grulla', mundo.grullas, posicionGrulla);
  mirar('tucan', mundo.tucanes, posicionTucan);
  return hay.sort((a, b) => a.distancia - b.distancia);
}

export function crearPartida(): Partida {
  return {
    vida: REGLAS.vidaInicial,
    invulnerable: 0,
    tiempo: 0,
    alturaMaxima: 0,
    recogidos: [],
    bonusDados: [],
    golpes: 0,
    terminada: false,
  };
}

const distancia = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

function danar(p: Partida, danio: number) {
  p.vida = Math.max(p.vida - danio, 0);
}

/**
 * Un golpe de un animal que no sale de los peligros de la semilla (los osos
 * de Madrid, que persiguen: reglas/osos.ts; el animal grande de cada pantalla
 * desde El Cairo: reglas/animalGrande.ts; el escupitajo de las llamas:
 * reglas/llamas.ts; el salto de los zorros: reglas/zorros.ts;
 * el picado de los búhos: reglas/buhos.ts; el de los pavos: reglas/pavos.ts; el rodar de los pandas: reglas/pandas.ts). Como los demás: quita vida, da
 * 1,5 s de invulnerabilidad y, si deja la vida a 0, se acaba. Con la
 * invulnerabilidad aún puesta, no hace nada.
 */
export function golpeDeAnimal(p: Partida, danio: number, animal: 'oso' | 'llama' | 'zorro' | 'buho' | 'panda' | 'pavo' | EspecieGrande): Jugada[] {
  if (p.terminada || p.invulnerable > 0) return [];
  danar(p, danio);
  p.invulnerable = REGLAS.invulnerabilidad;
  p.golpes++;
  const jugadas: Jugada[] = [{ tipo: 'golpe', danio, animal }];
  if (p.vida <= 0) {
    p.terminada = true;
    jugadas.push({ tipo: 'fin' });
  }
  return jugadas;
}

export function pasoPartida(p: Partida, s: Situacion, mundo: Peligros, paso: number): Jugada[] {
  if (p.terminada) return [];
  const jugadas: Jugada[] = [];
  p.tiempo += paso;
  // 1,5 − 90 × (1/60) no da 0 exacto en coma flotante: lo que sobre de
  // menos de una milésima de paso cuenta como 0 (si no, el golpe 91 no llega).
  p.invulnerable = p.invulnerable - paso < 1e-9 ? 0 : p.invulnerable - paso;
  p.alturaMaxima = Math.max(p.alturaMaxima, s.y);
  const cuerpo = { x: s.x, y: s.y + REGLAS.centroCuerpo, z: s.z };

  // Fragmentos: se cogen al pasar cerca (también saltando).
  for (const f of mundo.fragmentos) {
    if (p.recogidos.includes(f.id) || distancia(cuerpo, f) > REGLAS.radioRecoger) continue;
    p.recogidos.push(f.id);
    const tramo = Math.floor(f.id / 10);
    const enTramo = p.recogidos.filter((id) => Math.floor(id / 10) === tramo).length;
    jugadas.push({ tipo: 'fragmento', id: f.id, enTramo });
    if (enTramo === REGLAS.fragmentosPorTramo && !p.bonusDados.includes(tramo)) {
      p.bonusDados.push(tramo);
      const antes = p.vida;
      p.vida = Math.min(p.vida + REGLAS.vidaPorFragmentos, REGLAS.vidaMaxima);
      jugadas.push({ tipo: 'vidaExtra', cantidad: p.vida - antes });
    }
  }

  // Caída: no depende de la invulnerabilidad.
  if (s.aterrizaje > REGLAS.caidaPeligrosa && (p.rescatesCaida ?? 0) > 0) {
    p.rescatesCaida = (p.rescatesCaida ?? 0) - 1;
    jugadas.push({ tipo: 'rescateCaida', metros: s.aterrizaje });
  } else if (s.aterrizaje > REGLAS.caidaPeligrosa) {
    danar(p, REGLAS.danioCaida);
    jugadas.push({ tipo: 'caida', metros: s.aterrizaje, danio: REGLAS.danioCaida });
  }

  // Murciélagos: un golpe y 1,5 s de invulnerabilidad.
  if (p.invulnerable === 0) {
    for (const [i, m] of mundo.murcielagos.entries()) {
      if (Math.abs(m.y - cuerpo.y) > 3) continue; // lejos en altura: ni se calcula
      if (huyendo(mundo.espantadas, claveAve('murcielago', i), p.tiempo)) continue; // espantado por el lobo (decisión 118)
      if (distancia(cuerpo, posicionMurcielago(m, p.tiempo)) <= REGLAS.radioGolpe) {
        danar(p, REGLAS.danioMurcielago);
        p.invulnerable = REGLAS.invulnerabilidad;
        p.golpes++;
        jugadas.push({ tipo: 'golpe', danio: REGLAS.danioMurcielago, animal: 'murcielago' });
        break;
      }
    }
  }

  // Águilas: igual, pero quitan más (15, como en el 2D).
  if (p.invulnerable === 0) {
    for (const [i, a] of (mundo.aguilas ?? []).entries()) {
      if (Math.abs(a.y - cuerpo.y) > 3) continue;
      if (huyendo(mundo.espantadas, claveAve('aguila', i), p.tiempo)) continue;
      if (distancia(cuerpo, posicionAguila(a, p.tiempo)) <= AIRE.radioGolpeAguila) {
        danar(p, AIRE.danioAguila);
        p.invulnerable = REGLAS.invulnerabilidad;
        p.golpes++;
        jugadas.push({ tipo: 'golpe', danio: AIRE.danioAguila, animal: 'aguila' });
        break;
      }
    }
  }

  // Gallos: igual (10, como en el 2D).
  if (p.invulnerable === 0) {
    for (const [i, g] of (mundo.gallos ?? []).entries()) {
      if (Math.abs(g.y - cuerpo.y) > 3) continue;
      if (huyendo(mundo.espantadas, claveAve('gallo', i), p.tiempo)) continue;
      if (distancia(cuerpo, posicionGallo(g, p.tiempo)) <= GALLOS.radioGolpe) {
        danar(p, GALLOS.danio);
        p.invulnerable = REGLAS.invulnerabilidad;
        p.golpes++;
        jugadas.push({ tipo: 'golpe', danio: GALLOS.danio, animal: 'gallo' });
        break;
      }
    }
  }

  // Cuervos (decisión 065): igual, 10. Se lanzan en picado desde arriba: se miran también los que vuelan algo más alto.
  if (p.invulnerable === 0) {
    for (const [i, c] of (mundo.cuervos ?? []).entries()) {
      if (c.y - cuerpo.y > 5 || cuerpo.y - c.y > 3) continue;
      if (huyendo(mundo.espantadas, claveAve('cuervo', i), p.tiempo)) continue;
      if (distancia(cuerpo, posicionCuervo(c, p.tiempo)) <= CUERVOS.radioGolpe) {
        danar(p, CUERVOS.danio);
        p.invulnerable = REGLAS.invulnerabilidad;
        p.golpes++;
        jugadas.push({ tipo: 'golpe', danio: CUERVOS.danio, animal: 'cuervo' });
        break;
      }
    }
  }

  // Grullas (decisión 128): igual que los gallos, pero 15 (como en el 2D).
  if (p.invulnerable === 0) {
    for (const [i, g] of (mundo.grullas ?? []).entries()) {
      if (Math.abs(g.y - cuerpo.y) > 3) continue;
      if (huyendo(mundo.espantadas, claveAve('grulla', i), p.tiempo)) continue;
      if (distancia(cuerpo, posicionGrulla(g, p.tiempo)) <= GRULLAS.radioGolpe) {
        danar(p, GRULLAS.danio);
        p.invulnerable = REGLAS.invulnerabilidad;
        p.golpes++;
        jugadas.push({ tipo: 'golpe', danio: GRULLAS.danio, animal: 'grulla' });
        break;
      }
    }
  }

  // Tucanes (decisión 130): igual; van en grupitos, y con la protección de después de un golpe el grupo quita una vez.
  if (p.invulnerable === 0) {
    for (const [i, g] of (mundo.tucanes ?? []).entries()) {
      if (Math.abs(g.y - cuerpo.y) > 3) continue;
      if (huyendo(mundo.espantadas, claveAve('tucan', i), p.tiempo)) continue;
      if (distancia(cuerpo, posicionTucan(g, p.tiempo)) <= TUCANES.radioGolpe) {
        danar(p, TUCANES.danio);
        p.invulnerable = REGLAS.invulnerabilidad;
        p.golpes++;
        jugadas.push({ tipo: 'golpe', danio: TUCANES.danio, animal: 'tucan' });
        break;
      }
    }
  }

  // Ratas (decisión 073): 10, si te pilla en su suelo (saltando, se le pasa por encima).
  if (p.invulnerable === 0 && mundo.ratas && muerdeRata(mundo.ratas, p.tiempo, s.x, s.y, s.z, mundo.desvios)) {
    danar(p, RATAS.danio);
    p.invulnerable = REGLAS.invulnerabilidad;
    p.golpes++;
    jugadas.push({ tipo: 'golpe', danio: RATAS.danio, animal: 'rata' });
  }

  // Gatos (decisión 077): 10, igual que las ratas (saltando, se les pasa por encima).
  if (p.invulnerable === 0 && mundo.gatos && aranaGato(mundo.gatos, p.tiempo, s.x, s.y, s.z, mundo.desvios)) {
    danar(p, GATOS.danio);
    p.invulnerable = REGLAS.invulnerabilidad;
    p.golpes++;
    jugadas.push({ tipo: 'golpe', danio: GATOS.danio, animal: 'gato' });
  }

  // Camellos (decisión 079): 20, como en el 2D (son altos: solo se les pasa por encima con el doble salto).
  if (p.invulnerable === 0 && mundo.camellos && golpeaCamello(mundo.camellos, p.tiempo, s.x, s.y, s.z, mundo.desvios)) {
    danar(p, CAMELLOS.danio);
    p.invulnerable = REGLAS.invulnerabilidad;
    p.golpes++;
    jugadas.push({ tipo: 'golpe', danio: CAMELLOS.danio, animal: 'camello' });
  }

  // Canguros (decisión 140): 20, como en el 2D; en el aire no se pasa por encima ni por debajo: hay que pillarles el ritmo.
  if (p.invulnerable === 0 && mundo.canguros && golpeaCanguro(mundo.canguros, p.tiempo, s.x, s.y, s.z, mundo.desvios)) {
    danar(p, CANGUROS.danio);
    p.invulnerable = REGLAS.invulnerabilidad;
    p.golpes++;
    jugadas.push({ tipo: 'golpe', danio: CANGUROS.danio, animal: 'canguro' });
  }

  // Monos (decisión 144): 15, como en el 2D; bajitos: saltando se les pasa por encima.
  if (p.invulnerable === 0 && mundo.monos && golpeaMono(mundo.monos, p.tiempo, s.x, s.y, s.z, mundo.desvios)) {
    danar(p, MONOS.danio);
    p.invulnerable = REGLAS.invulnerabilidad;
    p.golpes++;
    jugadas.push({ tipo: 'golpe', danio: MONOS.danio, animal: 'mono' });
  }

  // Llamas (decisión 145): 20, como en el 2D; de cerca (el escupitajo, aparte: golpeDeAnimal).
  if (p.invulnerable === 0 && mundo.llamas && golpeaLlama(mundo.llamas, p.tiempo, s.x, s.y, s.z, mundo.desvios)) {
    danar(p, LLAMAS.danio);
    p.invulnerable = REGLAS.invulnerabilidad;
    p.golpes++;
    jugadas.push({ tipo: 'golpe', danio: LLAMAS.danio, animal: 'llama' });
  }

  // Zorros (decisión 146): 20, de cerca (el salto, aparte: golpeDeAnimal).
  if (p.invulnerable === 0 && mundo.zorros && golpeaZorro(mundo.zorros, p.tiempo, s.x, s.y, s.z, mundo.desvios, mundo.zorroEnElAire)) {
    danar(p, ZORROS.danio);
    p.invulnerable = REGLAS.invulnerabilidad;
    p.golpes++;
    jugadas.push({ tipo: 'golpe', danio: ZORROS.danio, animal: 'zorro' });
  }
  // Pandas (decisión 151): 20, de cerca (rodando, aparte: golpeDeAnimal).
  if (p.invulnerable === 0 && mundo.pandas && golpeaPanda(mundo.pandas, p.tiempo, s.x, s.y, s.z, mundo.desvios, mundo.pandaRodando)) {
    danar(p, PANDAS.danio);
    p.invulnerable = REGLAS.invulnerabilidad;
    p.golpes++;
    jugadas.push({ tipo: 'golpe', danio: PANDAS.danio, animal: 'panda' });
  }
  // Jaguares (decisión 153): 20; el que estás mirando, quieto, no.
  if (p.invulnerable === 0 && mundo.jaguares && golpeaJaguar(mundo.jaguares, p.tiempo, s.x, s.y, s.z, mundo.desvios, mundo.jaguarQuieto)) {
    danar(p, JAGUARES.danio);
    p.invulnerable = REGLAS.invulnerabilidad;
    p.golpes++;
    jugadas.push({ tipo: 'golpe', danio: JAGUARES.danio, animal: 'jaguar' });
  }

  if (p.vida <= 0) {
    p.terminada = true;
    jugadas.push({ tipo: 'fin' });
  }
  return jugadas;
}
